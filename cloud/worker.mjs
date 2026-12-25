// Brakvo Cloud — API segura para ejecutar Brakvo en sandbox.
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.
//
// Sin archivos, sin red saliente, sin shell, sin entorno y sin eval para el
// código Brakvo: corre en el engine JS compartido (docs/brakvo-engine.js)
// con límites de tamaño, pasos, profundidad y salida.
//
// Endpoints:
//   GET  /salud            estado del servicio
//   POST /ejecutar         { "codigo": "..." } + header X-Brakvo-Clave
//   POST /admin/claves     crea clave (header X-Brakvo-Admin = secreto)
//   POST /admin/recargar   suma ejecuciones a una clave existente
//
// Las claves se guardan SOLO como hash SHA-256 en D1 (binding DB),
// con descuento atómico de ejecuciones (metering exacto).
// El secreto admin vive en el entorno del Worker (BRAKVO_ADMIN_SECRETO),
// nunca en este repo.

import '../docs/brakvo-engine.js';

const VERSION = '0.4.0-dev.1';
const FRASE =
  'Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.';
const CLAVE_DEMO = 'brakvo-demo';
const DEMO_POR_DIA_IP = 20;
const DEMO_GLOBAL_DIA = 2000; // tope total demo/día aunque roten IPs
const MAX_CUERPO = 65536; // bytes del JSON recibido
const MAX_CODIGO = 20000; // caracteres de código Brakvo por ejecución
const MAX_SALIDA = 20000; // caracteres de salida devuelta
const RITMO_POR_MINUTO = 60; // ejecuciones por clave/IP por minuto

function json(datos, estado = 200) {
  return new Response(JSON.stringify(datos), {
    status: estado,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, x-brakvo-clave',
      'x-content-type-options': 'nosniff',
      'cache-control': 'no-store',
    },
  });
}

async function sha256Hex(texto) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function igualSeguro(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

function claveNueva() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return 'brk_live_' + [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function leerJson(request) {
  const texto = await request.text();
  if (texto.length > MAX_CUERPO) return { error: 'Cuerpo demasiado grande (límite 64 KB)' };
  try {
    return { datos: JSON.parse(texto || '{}') };
  } catch {
    return { error: 'JSON inválido' };
  }
}

// Límite de ritmo por minuto con contador atómico en D1.
async function ritmoOk(db, id) {
  const minuto = Math.floor(Date.now() / 60000);
  const fila = await db
    .prepare(
      'INSERT INTO ritmo (llave, conteo) VALUES (?, 1) ON CONFLICT(llave) DO UPDATE SET conteo = conteo + 1 RETURNING conteo',
    )
    .bind(`ritmo:${id}:${minuto}`)
    .first();
  return fila && fila.conteo <= RITMO_POR_MINUTO;
}

async function ejecutar(request, env) {
  const clave = request.headers.get('x-brakvo-clave') || '';
  if (!clave) {
    return json(
      {
        ok: false,
        error:
          'Falta el header X-Brakvo-Clave. Prueba con la clave demo pública "brakvo-demo" o compra un paquete por WhatsApp 787 914 8153.',
      },
      401,
    );
  }
  const { datos, error } = await leerJson(request);
  if (error) return json({ ok: false, error }, 400);
  const codigo = datos.codigo ?? datos.code;
  if (typeof codigo !== 'string' || codigo.trim() === '') {
    return json({ ok: false, error: 'Envía { "codigo": "..." } con código Brakvo' }, 400);
  }
  if (codigo.length > MAX_CODIGO) {
    return json(
      { ok: false, error: `Código demasiado largo (límite ${MAX_CODIGO} caracteres en Cloud)` },
      413,
    );
  }

  const db = env.DB;
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  let restantes = null;

  if (clave === CLAVE_DEMO) {
    if (!(await ritmoOk(db, `demo:${ip}`))) {
      return json({ ok: false, error: 'Límite de ritmo: espera un minuto' }, 429);
    }
    const dia = new Date().toISOString().slice(0, 10);
    const fila = await db
      .prepare(
        'INSERT INTO demo (llave, usadas) VALUES (?, 1) ON CONFLICT(llave) DO UPDATE SET usadas = usadas + 1 RETURNING usadas',
      )
      .bind(`demo:${ip}:${dia}`)
      .first();
    if (!fila || fila.usadas > DEMO_POR_DIA_IP) {
      return json(
        {
          ok: false,
          error: `Clave demo agotada por hoy (${DEMO_POR_DIA_IP}/día por IP). Compra un paquete: 10,000 ejecuciones $10 o 100,000 por $50, WhatsApp 787 914 8153.`,
          ejecuciones_restantes: 0,
          demo: true,
        },
        429,
      );
    }
    const global = await db
      .prepare(
        'INSERT INTO demo (llave, usadas) VALUES (?, 1) ON CONFLICT(llave) DO UPDATE SET usadas = usadas + 1 RETURNING usadas',
      )
      .bind(`demo:global:${dia}`)
      .first();
    if (!global || global.usadas > DEMO_GLOBAL_DIA) {
      return json(
        {
          ok: false,
          error:
            'Demo global agotada por hoy. Compra un paquete: 10,000 ejecuciones $10 o 100,000 por $50, WhatsApp 787 914 8153.',
          ejecuciones_restantes: 0,
          demo: true,
        },
        429,
      );
    }
    restantes = DEMO_POR_DIA_IP - fila.usadas;
  } else {
    const hash = await sha256Hex(clave);
    if (!(await ritmoOk(db, `clave:${hash.slice(0, 16)}`))) {
      return json({ ok: false, error: 'Límite de ritmo: espera un minuto' }, 429);
    }
    // Descuento atómico: solo cobra si quedan ejecuciones.
    const fila = await db
      .prepare(
        'UPDATE claves SET restantes = restantes - 1, ultimo_uso = ? WHERE hash = ? AND restantes > 0 RETURNING restantes',
      )
      .bind(new Date().toISOString(), hash)
      .first();
    if (!fila) {
      const existe = await db.prepare('SELECT restantes FROM claves WHERE hash = ?').bind(hash).first();
      if (!existe) return json({ ok: false, error: 'Clave inválida' }, 401);
      return json(
        {
          ok: false,
          error:
            'Paquete agotado. Recarga: 10,000 ejecuciones $10 o 100,000 por $50, WhatsApp 787 914 8153.',
          ejecuciones_restantes: 0,
        },
        402,
      );
    }
    restantes = fila.restantes;
  }

  // La ejecución ya se cobró atómicamente al aceptarse, aunque el
  // código dé error: consumió sandbox igual. Validaciones previas no cobran.

  let resultado;
  try {
    resultado = globalThis.BrakvoPlayground.runBrakvo(codigo);
  } catch (e) {
    resultado = { output: '', error: 'Error interno del sandbox' };
  }
  const salida = String(resultado.output || '').slice(0, MAX_SALIDA);
  return json({
    ok: !resultado.error,
    salida,
    error: resultado.error || null,
    ejecuciones_restantes: restantes,
    ...(clave === CLAVE_DEMO ? { demo: true } : {}),
  });
}

async function admin(request, env, ruta) {
  const secreto = env.BRAKVO_ADMIN_SECRETO;
  if (!secreto) {
    return json({ ok: false, error: 'Admin no configurado en este despliegue' }, 503);
  }
  if (!igualSeguro(request.headers.get('x-brakvo-admin') || '', secreto)) {
    return json({ ok: false, error: 'No autorizado' }, 401);
  }
  const { datos, error } = await leerJson(request);
  if (error) return json({ ok: false, error }, 400);
  const db = env.DB;

  if (ruta === '/admin/claves') {
    const ejecuciones = Number(datos.ejecuciones ?? datos.paquete);
    if (!Number.isInteger(ejecuciones) || ejecuciones <= 0 || ejecuciones > 10000000) {
      return json({ ok: false, error: 'ejecuciones debe ser un entero entre 1 y 10,000,000' }, 400);
    }
    const clave = claveNueva();
    const hash = await sha256Hex(clave);
    await db
      .prepare('INSERT INTO claves (hash, restantes, etiqueta, creado) VALUES (?, ?, ?, ?)')
      .bind(hash, ejecuciones, String(datos.etiqueta || '').slice(0, 120), new Date().toISOString())
      .run();
    return json({
      ok: true,
      clave,
      ejecuciones,
      aviso: 'Guarda esta clave ahora: solo se muestra una vez, en la base queda su hash.',
    });
  }

  if (ruta === '/admin/recargar') {
    const ejecuciones = Number(datos.ejecuciones);
    if (typeof datos.clave !== 'string' || !Number.isInteger(ejecuciones) || ejecuciones <= 0) {
      return json({ ok: false, error: 'Envía { "clave": "...", "ejecuciones": N }' }, 400);
    }
    const hash = await sha256Hex(datos.clave);
    const fila = await db
      .prepare('UPDATE claves SET restantes = restantes + ? WHERE hash = ? RETURNING restantes')
      .bind(ejecuciones, hash)
      .first();
    if (!fila) return json({ ok: false, error: 'Clave no encontrada' }, 404);
    return json({ ok: true, ejecuciones_restantes: fila.restantes });
  }

  return json({ ok: false, error: 'Ruta admin no encontrada' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const ruta = url.pathname.replace(/\/+$/, '') || '/';
    try {
      if (request.method === 'OPTIONS') return json({ ok: true });
      if (request.method === 'GET' && (ruta === '/' || ruta === '/salud')) {
        return json({
          ok: true,
          servicio: 'Brakvo Cloud',
          version: VERSION,
          frase: FRASE,
          endpoints: {
            salud: 'GET /salud',
            ejecutar: 'POST /ejecutar con header X-Brakvo-Clave y { "codigo": "..." }',
          },
          demo: `Clave demo pública "${CLAVE_DEMO}": ${DEMO_POR_DIA_IP} ejecuciones/día por IP.`,
          paquetes: '10,000 ejecuciones $10 · 100,000 ejecuciones $50 · WhatsApp 787 914 8153',
          sandbox: 'Sin archivos, sin red, sin shell, sin entorno. Límites de pasos/salida activos.',
        });
      }
      if (request.method === 'POST' && ruta === '/ejecutar') return await ejecutar(request, env);
      if (request.method === 'POST' && ruta.startsWith('/admin/')) {
        return await admin(request, env, ruta);
      }
      return json({ ok: false, error: 'Ruta no encontrada. Usa GET /salud o POST /ejecutar' }, 404);
    } catch (e) {
      return json({ ok: false, error: 'Error interno de Brakvo Cloud' }, 500);
    }
  },
};
