// Brakvo — conteo anónimo agregado (transparente, sin rastreo oculto).
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
//
// Qué se cuenta: contadores agregados por día/evento/página/origen
// (utm_source/ref de comunidad) en stats_contadores, y visitas ÚNICAS
// por día en stats_unicos: la misma persona/navegador cuenta 1 vez cada
// 24 horas (día UTC) aunque entre muchas veces y a varias páginas; al
// día siguiente vuelve a contar como visita única nueva. El navegador
// manda un ID anónimo aleatorio (localStorage) solo para deduplicar y el
// servidor guarda únicamente su hash SHA-256 junto a la fecha.
// Qué NO se guarda nunca: el ID en claro, IP, fingerprint, ubicación,
// cookies de rastreo, código de usuarios ni ningún dato personal. La IP
// solo se usa en memoria para el límite de ritmo (hash truncado temporal).
// Nada de esto vive en el lenguaje ni en las librerías: los programas
// offline no se cuentan y no se pueden saber sin rastreo oculto. No se hace.

export const STATS_EVENTOS = new Set([
  'visita',
  'clic_probar',
  'clic_descargar',
  'clic_apk',
  'clic_whatsapp',
  'clic_tienda',
  'ejecucion',
]);

export const STATS_PAGINAS = new Set([
  'landing', 'home', 'juegos', 'tienda', 'precios', 'descargar',
  'consola', 'lucha', 'plataformas', 'facil', 'aprende', 'cloud',
  'comunidad', 'juego-3d', 'juego-pelota', 'librerias', 'gracias', 'en-vivo',
]);

const ORIGENES_SITIO = new Set([
  'https://brakvo.pages.dev',
  'https://shaseypr.github.io',
]);

export const STATS_POR_MINUTO = 60; // eventos por conexión por minuto

// Serie de visitas únicas: cuenta desde este día. Las visitas anteriores
// se contaban totales (cada entrada sumaba) y NO se mezclan con la serie
// única, pa' no engañar: el panel lo dice claro.
export const STATS_UNICAS_DESDE = '2026-12-26';

// ID anónimo del navegador: aleatorio, sin datos personales. Formato
// estricto; cualquier otra cosa se ignora y esa visita no deduplica.
export function idAnonimoValido(valor) {
  return typeof valor === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(valor);
}

// Origen de comunidad: slug corto y seguro (utm_source/ref). Sin datos
// personales: cualquier cosa rara se reduce a [a-z0-9_-] o 'directo'.
export function normalizarOrigen(valor) {
  const slug = String(valor || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return slug || 'directo';
}

export function crearStats({ json, limiteOk, sha256Hex }) {
  // CORS solo para los sitios oficiales de Brakvo (panel + beacon).
  function cors(request) {
    const origen = request.headers.get('origin') || '';
    return ORIGENES_SITIO.has(origen) ? origen : null;
  }
  const responder = (request, datos, estado = 200, cabeceras) =>
    json(datos, estado, cors(request), cabeceras);
  let cachePublico = { hasta: 0, datos: null };

  async function evento(request, env) {
    const texto = await request.text();
    if (texto.length > 1024) return responder(request, { ok: false, error: 'Evento demasiado grande' }, 413);
    let datos;
    try {
      datos = JSON.parse(texto || '{}');
    } catch {
      return responder(request, { ok: false, error: 'JSON inválido' }, 400);
    }
    const nombre = String(datos.evento || '');
    const pagina = String(datos.pagina || '');
    if (!STATS_EVENTOS.has(nombre) || !STATS_PAGINAS.has(pagina)) {
      return responder(request, { ok: false, error: 'Evento o página no permitidos' }, 400);
    }
    const origen = normalizarOrigen(datos.origen);
    // Límite de ritmo sin guardar la IP: solo un hash truncado temporal.
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    const huella = (await sha256Hex('stats-ritmo:' + ip)).slice(0, 16);
    if (!(await limiteOk(env.DB, `stats:${huella}`, STATS_POR_MINUTO, 60))) {
      return responder(request, { ok: false, error: 'Límite de ritmo: espera un minuto' }, 429);
    }
    const dia = new Date().toISOString().slice(0, 10);
    if (nombre === 'visita') {
      // Visita única diaria: solo el hash del ID anónimo + fecha. Misma
      // persona el mismo día = misma huella = no duplica el total aunque
      // entre a varias páginas; mañana la huella cambia y cuenta otra vez.
      if (!idAnonimoValido(datos.id)) return responder(request, { ok: true, unica: false });
      const huellaUnica = await sha256Hex(`stats-unica:${dia}:${datos.id}`);
      await env.DB
        .prepare(
          'INSERT OR IGNORE INTO stats_unicos (dia, huella, pagina, origen) VALUES (?, ?, ?, ?)',
        )
        .bind(dia, huellaUnica, pagina, origen)
        .run();
      return responder(request, { ok: true, unica: true });
    }
    await env.DB
      .prepare(
        'INSERT INTO stats_contadores (dia, evento, pagina, origen, conteo) VALUES (?, ?, ?, ?, 1) ' +
          'ON CONFLICT(dia, evento, pagina, origen) DO UPDATE SET conteo = conteo + 1',
      )
      .bind(dia, nombre, pagina, origen)
      .run();
    return responder(request, { ok: true });
  }

  // Datos agregados del panel: hoy / últimos 7 días / total.
  // Solo totales: nunca emails, órdenes individuales, claves ni IP.
  async function datosResumen(env) {
    const db = env.DB;
    const hoy = new Date().toISOString().slice(0, 10);
    const hace7 = new Date(Date.now() - 6 * 86400000).toISOString().slice(0, 10);

    const filas = await db
      .prepare(
        'SELECT evento, pagina, origen, ' +
          'SUM(CASE WHEN dia = ? THEN conteo ELSE 0 END) AS hoy, ' +
          'SUM(CASE WHEN dia >= ? THEN conteo ELSE 0 END) AS siete, ' +
          'SUM(conteo) AS total ' +
          'FROM stats_contadores GROUP BY evento, pagina, origen',
      )
      .bind(hoy, hace7)
      .all();

    const porEvento = {};
    const ejecucionesPorPagina = {};
    const ejecucionesPorOrigen = {};
    const sumar = (mapa, clave, f) => {
      const a = (mapa[clave] ||= { hoy: 0, siete: 0, total: 0 });
      a.hoy += f.hoy; a.siete += f.siete; a.total += f.total;
    };
    for (const f of filas.results || []) {
      // Las filas 'visita' viejas de stats_contadores eran visitas totales
      // (histórico previo a la serie única): no se mezclan, se ignoran.
      if (f.evento === 'visita') continue;
      sumar(porEvento, f.evento, f);
      if (f.evento === 'ejecucion') { sumar(ejecucionesPorPagina, f.pagina, f); sumar(ejecucionesPorOrigen, f.origen, f); }
    }

    // Visitas ÚNICAS por día: hoy = personas distintas de hoy; 7 días =
    // suma de únicos de cada día; total = suma histórica de únicos diarios
    // (la misma persona en días distintos cuenta una vez por día, normal).
    // Desglose por página/origen también único diario: una persona que ve
    // 3 páginas suma 1 en cada página pero 1 en el total del día.
    const unicosConsulta = (grupo) =>
      db
        .prepare(
          `SELECT ${grupo ? grupo + ', ' : ''}` +
            'SUM(CASE WHEN dia = ? THEN n ELSE 0 END) AS hoy, ' +
            'SUM(CASE WHEN dia >= ? THEN n ELSE 0 END) AS siete, ' +
            'SUM(n) AS total FROM (' +
            `SELECT dia${grupo ? ', ' + grupo : ''}, COUNT(DISTINCT huella) AS n ` +
            `FROM stats_unicos GROUP BY dia${grupo ? ', ' + grupo : ''})` +
            (grupo ? ` GROUP BY ${grupo}` : ''),
        )
        .bind(hoy, hace7);
    const unicosTotal = await unicosConsulta(null).first();
    const visitasUnicas = {
      hoy: unicosTotal?.hoy || 0,
      siete: unicosTotal?.siete || 0,
      total: unicosTotal?.total || 0,
    };
    porEvento.visita = visitasUnicas;
    const visitasPorPagina = {};
    for (const f of (await unicosConsulta('pagina').all()).results || []) {
      visitasPorPagina[f.pagina] = { hoy: f.hoy || 0, siete: f.siete || 0, total: f.total || 0 };
    }
    const visitasPorOrigen = {};
    for (const f of (await unicosConsulta('origen').all()).results || []) {
      visitasPorOrigen[f.origen] = { hoy: f.hoy || 0, siete: f.siete || 0, total: f.total || 0 };
    }

    // Por sitio/canal: visitas únicas + ejecuciones atribuidas por origen
    // de sesión (utm_source/ref o sitio que refiere). Ventas NO se atribuyen
    // por canal: el pago PayPal no trae el canal y no se inventa.
    const porCanal = {};
    const canal = (nombre) => (porCanal[nombre] ||= {
      visitas: { hoy: 0, siete: 0, total: 0 },
      ejecuciones: { hoy: 0, siete: 0, total: 0 },
    });
    for (const [nombre, v] of Object.entries(visitasPorOrigen)) canal(nombre).visitas = v;
    for (const [nombre, v] of Object.entries(ejecucionesPorOrigen)) canal(nombre).ejecuciones = v;

    // Cloud: demo de hoy + órdenes pagadas + ejecuciones pagadas consumidas
    // (emitidas en órdenes pagadas menos restantes de esas claves).
    const demo = await db
      .prepare('SELECT usadas FROM demo WHERE llave = ?')
      .bind(`demo:global:${hoy}`)
      .first();
    const cloudOrdenes = await db
      .prepare(
        "SELECT COUNT(*) AS n, COALESCE(SUM(monto_centavos),0) AS centavos, " +
          "COALESCE(SUM(ejecuciones),0) AS emitidas FROM ordenes WHERE estado = 'pagada'",
      )
      .first();
    const cloudRestantes = await db
      .prepare(
        "SELECT COALESCE(SUM(restantes),0) AS restantes FROM claves WHERE etiqueta LIKE 'orden %'",
      )
      .first();
    const claves = await db
      .prepare(
        'SELECT COUNT(*) AS total, SUM(CASE WHEN restantes > 0 THEN 1 ELSE 0 END) AS activas FROM claves',
      )
      .first();

    // Tienda: ventas del ledger (hoy/7d/total por fecha de la venta).
    const ventas = await db
      .prepare(
        'SELECT ' +
          'SUM(CASE WHEN substr(creado,1,10) = ? THEN 1 ELSE 0 END) AS hoy_n, ' +
          'SUM(CASE WHEN substr(creado,1,10) >= ? THEN 1 ELSE 0 END) AS siete_n, ' +
          'COUNT(*) AS total_n, ' +
          'COALESCE(SUM(CASE WHEN substr(creado,1,10) = ? THEN bruto_centavos ELSE 0 END),0) AS hoy_bruto, ' +
          'COALESCE(SUM(CASE WHEN substr(creado,1,10) >= ? THEN bruto_centavos ELSE 0 END),0) AS siete_bruto, ' +
          'COALESCE(SUM(bruto_centavos),0) AS total_bruto ' +
          'FROM tienda_ventas',
      )
      .bind(hoy, hace7, hoy, hace7)
      .first();

    // GitHub público, sin token. Si falla, null (el panel lo dice honesto).
    let github = null;
    try {
      const r = await fetch('https://api.github.com/repos/shaseypr/Brakvo', {
        headers: { 'user-agent': 'Brakvo-Stats', accept: 'application/vnd.github+json' },
      });
      if (r.ok) {
        const g = await r.json();
        github = { stars: g.stargazers_count ?? null, forks: g.forks_count ?? null };
      }
    } catch { /* sin GitHub esta vez */ }

    return {
      ok: true,
      dia: hoy,
      desde_7d: hace7,
      por_evento: porEvento,
      visitas_unicas: visitasUnicas,
      visitas_unicas_desde: STATS_UNICAS_DESDE,
      visitas_por_pagina: visitasPorPagina,
      visitas_por_origen: visitasPorOrigen,
      ejecuciones_por_pagina: ejecucionesPorPagina,
      ejecuciones_por_origen: ejecucionesPorOrigen,
      por_canal: porCanal,
      cloud: {
        demo_hoy: demo ? demo.usadas : 0,
        ordenes_pagadas: cloudOrdenes.n,
        ingresos_usd: cloudOrdenes.centavos / 100,
        ejecuciones_emitidas: cloudOrdenes.emitidas,
        ejecuciones_consumidas_aprox: Math.max(
          0, cloudOrdenes.emitidas - cloudRestantes.restantes,
        ),
        claves_total: claves.total,
        claves_activas: claves.activas || 0,
      },
      tienda: {
        ventas_hoy: ventas.hoy_n || 0,
        ventas_7d: ventas.siete_n || 0,
        ventas_total: ventas.total_n || 0,
        bruto_hoy_usd: (ventas.hoy_bruto || 0) / 100,
        bruto_7d_usd: (ventas.siete_bruto || 0) / 100,
        bruto_total_usd: (ventas.total_bruto || 0) / 100,
      },
      github,
      nota: `Visitas únicas por día: la misma persona cuenta una vez cada 24 horas (serie única desde ${STATS_UNICAS_DESDE}; antes se contaban visitas totales y no se mezclan). Conteo anónimo agregado: sin IP guardada, sin fingerprint, sin ubicación, sin código de usuarios. Programas offline no se cuentan (no se pueden saber sin rastreo oculto y no se hace).`,
    };
  }

  // Resumen admin (protegido por token en worker.mjs): mismos agregados.
  async function resumen(request, env) {
    return responder(request, await datosResumen(env));
  }

  // Resumen público de solo lectura pa' que el panel abra sin token.
  // Solo los agregados de arriba; caché breve + límite de ritmo.
  async function resumenPublico(request, env) {
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    const huella = (await sha256Hex('stats-resumen:' + ip)).slice(0, 16);
    if (!(await limiteOk(env.DB, `stats-resumen:${huella}`, STATS_POR_MINUTO, 60))) {
      return responder(request, { ok: false, error: 'Límite de ritmo: espera un minuto' }, 429);
    }
    if (!cachePublico.datos || Date.now() > cachePublico.hasta) {
      cachePublico = { hasta: Date.now() + 30000, datos: await datosResumen(env) };
    }
    return responder(request, cachePublico.datos, 200, {
      'cache-control': 'public, max-age=30',
    });
  }

  return { evento, resumen, resumenPublico, cors };
}
