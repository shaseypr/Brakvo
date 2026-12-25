// Tienda Brakvo 85/15 — catálogo en servidor, órdenes PayPal, entrega
// protegida de packs ZIP y ledger de reparto a creadores.
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
//
// Modelo honesto: el comprador paga al PayPal Business de IRA Digital
// Services (isrrrawebsymuchomas@gmail.com), separado del receptor Cloud. El reparto es
// 85% creador / 15% Brakvo sobre el NETO tras la comisión de PayPal
// (mc_fee real del IPN; si no viene, estimación 3.49% + $0.49 marcada
// como estimada). NO hay mínimo para cobrar: el creador pide su pago
// cuando quiera, por la cantidad que desee hasta su balance acumulado
// disponible, y la solicitud reserva ese dinero para que no se pida dos
// veces. PayPal NO aprobó Payouts en este momento para IRA Digital
// Services (2026-12-25), así que hoy Israel paga manual a su email PayPal
// dentro de 3 días laborables y marca la solicitud pagada en admin.
// Cuando Payouts se apruebe y haya credenciales en secrets del Worker
// (PAYPAL_CLIENT_ID/PAYPAL_SECRET/PAYPAL_ENV, nunca en repo/página/chat),
// el cron procesará esas mismas solicitudes automático e idempotente.
// Nunca se marca pagado sin envío real.
//
// La entrega NO es un ZIP público: el Worker arma el ZIP en memoria
// desde el contenido empaquetado (tienda-contenido.mjs, generado desde
// archivos reales del repo) y solo lo sirve con orden pagada + token.

import { CONTENIDO_TIENDA } from './tienda-contenido.mjs';

const ORDENES_TIENDA_POR_HORA_IP = 20;
const SOLICITUDES_POR_HORA_IP = 5;
const SOLICITUDES_PAGO_POR_HORA_IP = 20;
const FALLOS_CODIGO_POR_HORA = 10;
const ITERACIONES_CODIGO = 100000;
const ERROR_CODIGO = 'Email o código incorrecto. Revisa tu email PayPal y tu código privado de creador; si lo olvidaste, pide reseteo por WhatsApp 787 914 8153.';

// Estimación de comisión PayPal cuando el IPN no trae mc_fee.
// La calculadora de la página usa la misma fórmula y dice "estimada".
export function estimarFeeCentavos(brutoCentavos) {
  return Math.round(brutoCentavos * 0.0349) + 49;
}

export function calcularReparto(brutoCentavos, feeCentavos) {
  const neto = Math.max(0, brutoCentavos - feeCentavos);
  const creador = Math.round(neto * 0.85);
  return {
    bruto_centavos: brutoCentavos,
    fee_centavos: feeCentavos,
    neto_centavos: neto,
    creador_centavos: creador,
    brakvo_centavos: neto - creador,
  };
}

// --- ZIP sin compresión (método store) con CRC32, sin librerías ---
const TABLA_CRC = (() => {
  const tabla = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tabla[n] = c;
  }
  return tabla;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLA_CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function armarZip(archivos) {
  // archivos: [{ nombre, datos: Uint8Array }]
  const codificador = new TextEncoder();
  const partes = [];
  const central = [];
  let desplazamiento = 0;
  // Fecha fija 2026-12-25 para ZIPs reproducibles.
  const horaDos = 0;
  const fechaDos = ((2026 - 1980) << 9) | (12 << 5) | 25;
  for (const archivo of archivos) {
    const nombre = codificador.encode(archivo.nombre);
    const datos = archivo.datos;
    const crc = crc32(datos);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true); // versión
    local.setUint16(6, 0x0800, true); // nombres UTF-8
    local.setUint16(8, 0, true); // store
    local.setUint16(10, horaDos, true);
    local.setUint16(12, fechaDos, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, datos.length, true);
    local.setUint32(22, datos.length, true);
    local.setUint16(26, nombre.length, true);
    local.setUint16(28, 0, true);
    partes.push(new Uint8Array(local.buffer), nombre, datos);

    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true);
    cen.setUint16(4, 20, true);
    cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true);
    cen.setUint16(12, horaDos, true);
    cen.setUint16(14, fechaDos, true);
    cen.setUint32(16, crc, true);
    cen.setUint32(20, datos.length, true);
    cen.setUint32(24, datos.length, true);
    cen.setUint16(28, nombre.length, true);
    cen.setUint32(42, desplazamiento, true);
    central.push(new Uint8Array(cen.buffer), nombre);
    desplazamiento += 30 + nombre.length + datos.length;
  }
  const tamCentral = central.reduce((n, p) => n + p.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true);
  fin.setUint16(8, archivos.length, true);
  fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tamCentral, true);
  fin.setUint32(16, desplazamiento, true);
  const todo = [...partes, ...central, new Uint8Array(fin.buffer)];
  const salida = new Uint8Array(todo.reduce((n, p) => n + p.length, 0));
  let pos = 0;
  for (const parte of todo) { salida.set(parte, pos); pos += parte.length; }
  return salida;
}

const ARCHIVOS_JUEGOS = [
  ['LEEME.md', 'juegos/LEEME.md'],
  ['GUIA-JUEGOS-3D.md', 'juegos/GUIA-JUEGOS-3D.md'],
  ['juego-3d.html', 'juegos/juego-3d.html'],
  ['motor-juegos.js', 'juegos/motor-juegos.js'],
  ['brakvo-engine.js', 'juegos/brakvo-engine.js'],
  ['LICENSE.txt', 'LICENSE.txt'],
];
const ARCHIVOS_EJEMPLOS = [
  ['LEEME.md', 'ejemplos-pack/LEEME.md'],
  ['GUIA-LIBRERIAS.md', 'ejemplos-pack/GUIA-LIBRERIAS.md'],
  ['LICENSE.txt', 'LICENSE.txt'],
  ...Object.keys(CONTENIDO_TIENDA)
    .filter((k) => k.startsWith('ejemplos-pack/ejemplos/'))
    .sort()
    .map((k) => [k.replace('ejemplos-pack/', ''), k]),
];

export function crearTienda(d) {
  const { json, sha256Hex, igualSeguro, aleatorioHex, limiteOk, leerJson, config, log, generarManualPdf } = d;
  const codificador = new TextEncoder();
  const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length <= 160;

  // --- Código privado de creador (PBKDF2-SHA256, sal por creador) ---
  const hexABytes = (hex) => new Uint8Array((hex.match(/.{2}/g) || []).map((h) => parseInt(h, 16)));
  async function hashCodigo(codigo, salHex, iteraciones = ITERACIONES_CODIGO) {
    const material = await crypto.subtle.importKey('raw', codificador.encode(String(codigo)), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: hexABytes(salHex), iterations: iteraciones },
      material, 256,
    );
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function guardarCodigo(db, email, codigo, debeCambiar = 0) {
    const sal = aleatorioHex(16);
    const hash = await hashCodigo(codigo, sal);
    const ahora = new Date().toISOString();
    await db.prepare(
      `INSERT INTO tienda_creadores (email_paypal, codigo_hash, sal, iteraciones, debe_cambiar, creado, actualizado)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(email_paypal) DO UPDATE SET codigo_hash = excluded.codigo_hash,
         sal = excluded.sal, iteraciones = excluded.iteraciones,
         debe_cambiar = excluded.debe_cambiar, actualizado = excluded.actualizado`,
    ).bind(email, hash, sal, ITERACIONES_CODIGO, debeCambiar, ahora, ahora).run();
  }
  async function verificarCodigo(db, email, codigo) {
    const fila = await db.prepare('SELECT * FROM tienda_creadores WHERE email_paypal = ?').bind(email).first();
    if (!fila) {
      // Trabajo equivalente para no revelar por tiempo si el email existe.
      await hashCodigo(String(codigo || ''), '00'.repeat(16));
      return { ok: false, existe: false, debeCambiar: false };
    }
    const hash = await hashCodigo(String(codigo || ''), fila.sal, Number(fila.iteraciones) || ITERACIONES_CODIGO);
    return { ok: igualSeguro(hash, fila.codigo_hash), existe: true, debeCambiar: !!fila.debe_cambiar };
  }
  async function llaveFallos(ip, email) {
    const ventana = Math.floor(Date.now() / 3600000);
    return `ritmo:tienda-codigo-fallo:${ip}:${await sha256Hex(email)}:3600:${ventana}`;
  }
  async function fallosCodigo(db, ip, email) {
    const fila = await db.prepare('SELECT conteo FROM ritmo WHERE llave = ?').bind(await llaveFallos(ip, email)).first();
    return fila ? Number(fila.conteo) || 0 : 0;
  }
  async function registrarFalloCodigo(db, ip, email) {
    await db.prepare('INSERT INTO ritmo (llave, conteo) VALUES (?, 1) ON CONFLICT(llave) DO UPDATE SET conteo = conteo + 1')
      .bind(await llaveFallos(ip, email)).run();
  }
  // Autentica email+código sin revelar balance ni si el email existe.
  // Devuelve { ok:true, debeCambiar } o { respuesta } lista para retornar.
  async function autenticarCreador(request, env, email, codigo) {
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    if ((await fallosCodigo(env.DB, ip, email)) >= FALLOS_CODIGO_POR_HORA) {
      return { respuesta: json({ ok: false, error: 'Demasiados intentos con código incorrecto. Espera una hora o pide ayuda por WhatsApp 787 914 8153.' }, 429) };
    }
    const v = await verificarCodigo(env.DB, email, codigo);
    if (!v.ok) {
      await registrarFalloCodigo(env.DB, ip, email);
      return { respuesta: json({ ok: false, error: ERROR_CODIGO }, 401) };
    }
    return { ok: true, debeCambiar: v.debeCambiar };
  }
  const codigoValido = (c) => typeof c === 'string' && c.length >= 6 && c.length <= 128;

  // Balance disponible de un creador, en centavos. Ganado = 85% de ventas
  // no revertidas (un reembolso tras pago resta como deuda futura).
  // Obligaciones = payouts PayPal en curso/completados + solicitudes de
  // pago pendientes/pagando/pagadas. Un payout cancelado_manual no cuenta
  // aparte: el pago manual que lo canceló ya quedó como solicitud pagada
  // (o migrada en esquema.sql para pagos anteriores a esta política). Una solicitud pendiente
  // reserva su cantidad; una pagada la consume; una rechazada la libera.
  // Los productos oficiales ('propio') no generan balance pagable.
  const SQL_BALANCE_CENTAVOS = `(
    COALESCE((SELECT SUM(CASE
        WHEN estado_pago_creador IN ('pendiente','en_cola','pagando','fallido','pagado')
          THEN creador_centavos
        WHEN estado_pago_creador = 'revertido_tras_pago'
          THEN -creador_centavos
        ELSE 0 END)
      FROM tienda_ventas
      WHERE lower(creador_email) = ? AND estado_pago_creador <> 'propio'), 0)
    - COALESCE((SELECT SUM(monto_centavos) FROM tienda_payouts
      WHERE lower(creador_email) = ?
        AND estado IN ('en_cola','reintentable','procesando','completado')), 0)
    - COALESCE((SELECT SUM(monto_centavos) FROM tienda_pagos_solicitudes
      WHERE lower(email_paypal) = ?
        AND estado IN ('pendiente','pagando','pagada')), 0)
  )`;
  async function balanceDisponibleCentavos(db, email) {
    const fila = await db
      .prepare(`SELECT ${SQL_BALANCE_CENTAVOS} AS centavos`)
      .bind(email, email, email)
      .first();
    return fila ? Number(fila.centavos) || 0 : 0;
  }
  const usd = (centavos) => Math.round(centavos) / 100;

  function archivosDeProducto(productoId, orden) {
    const de = (lista, prefijo = '') =>
      lista.map(([nombre, clave]) => ({
        nombre: prefijo + nombre,
        datos: codificador.encode(CONTENIDO_TIENDA[clave] || ''),
      }));
    if (productoId === 'pack-juegos-3d') {
      return { zip: 'brakvo-pack-plantillas-juegos-3d.zip', archivos: de(ARCHIVOS_JUEGOS) };
    }
    if (productoId === 'pack-ejemplos-librerias') {
      return { zip: 'brakvo-pack-ejemplos-librerias.zip', archivos: de(ARCHIVOS_EJEMPLOS) };
    }
    if (productoId === 'todo-creador-brakvo') {
      return {
        zip: 'brakvo-todo-creador.zip',
        archivos: [
          { nombre: 'LEEME.md', datos: codificador.encode(CONTENIDO_TIENDA['todo/LEEME.md'] || '') },
          ...de(ARCHIVOS_JUEGOS, 'juegos-3d/'),
          ...de(ARCHIVOS_EJEMPLOS, 'ejemplos-librerias/'),
          {
            nombre: 'manual-brakvo.pdf',
            datos: generarManualPdf({ id: orden.id, paquete: 'Todo Creador Brakvo' }),
          },
        ],
      };
    }
    return null;
  }

  async function catalogo(request, env) {
    const filas = await env.DB
      .prepare('SELECT id, nombre, descripcion, precio_centavos, creador_nombre FROM tienda_productos WHERE activo = 1 ORDER BY precio_centavos ASC')
      .all();
    return json({
      ok: true,
      productos: (filas.results || []).map((p) => ({
        id: p.id,
        nombre: p.nombre,
        descripcion: p.descripcion,
        precio: p.precio_centavos / 100,
        moneda: 'USD',
        creador: p.creador_nombre,
      })),
      reparto: 'Creador 85% / Brakvo 15% del neto tras comisión PayPal. Sin mínimo para cobrar: pide tu pago cuando quieras, por la cantidad que desees hasta tu balance acumulado disponible, en el formulario Pedir mi pago de la tienda con tu email PayPal y tu código privado de creador (sin código no se muestra balance ni se procesa la solicitud). Se paga a tu email PayPal dentro de 3 días laborables. Hoy es manual porque PayPal no aprobó Payouts en este momento para la cuenta Business IRA Digital Services; cuando se apruebe, tu solicitud podrá procesarse automática. WhatsApp 787 914 8153 solo como ayuda.',
    });
  }

  async function crearOrden(request, env) {
    const { datos, error } = await leerJson(request);
    if (error) return json({ ok: false, error }, 400);
    const productoId = String(datos.producto || '').trim();
    const email = String(datos.email || '').trim().toLowerCase();
    if (email && !emailValido(email)) {
      return json({ ok: false, error: 'Email inválido. Corrígelo o déjalo vacío: es opcional, tu descarga y recibo salen en la página al pagar.' }, 400);
    }
    const db = env.DB;
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    if (!(await limiteOk(db, `tienda-ordenes:${ip}`, ORDENES_TIENDA_POR_HORA_IP, 3600))) {
      return json({ ok: false, error: 'Demasiadas órdenes desde tu conexión. Espera una hora o escríbenos por WhatsApp 787 914 8153.' }, 429);
    }
    // Precio SIEMPRE del catálogo en servidor, nunca del cliente.
    const producto = await db
      .prepare('SELECT * FROM tienda_productos WHERE id = ? AND activo = 1')
      .bind(productoId)
      .first();
    if (!producto) return json({ ok: false, error: 'Producto no encontrado en la Tienda Brakvo.' }, 404);
    const cfg = config(env);
    const id = 'tie_' + aleatorioHex(12);
    const token = aleatorioHex(24);
    await db
      .prepare('INSERT INTO tienda_ordenes (id, token_hash, producto_id, email, monto_centavos, moneda, estado, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, await sha256Hex(token), producto.id, email, producto.precio_centavos, 'USD', 'pendiente', new Date().toISOString())
      .run();
    const estadoUrl = `${cfg.sitio}/gracias.html?tienda=1&orden=${id}&token=${token}`;
    const pago = new URLSearchParams({
      cmd: '_xclick',
      business: cfg.receptorTienda,
      item_name: 'Tienda Brakvo: ' + producto.nombre,
      item_number: producto.id,
      amount: (producto.precio_centavos / 100).toFixed(2),
      currency_code: 'USD',
      custom: id,
      invoice: id,
      notify_url: `${cfg.api}/paypal/ipn`,
      return: estadoUrl,
      cancel_return: `${cfg.sitio}/tienda.html?cancelada=${id}`,
      no_shipping: '1',
      no_note: '1',
      charset: 'utf-8',
    });
    log('tienda_orden_creada', { orden: id, producto: producto.id, monto_centavos: producto.precio_centavos });
    return json({
      ok: true,
      orden: id,
      producto: producto.id,
      producto_nombre: producto.nombre,
      monto: producto.precio_centavos / 100,
      moneda: 'USD',
      estado: 'pendiente',
      pago_url: `${cfg.paypal}?${pago.toString()}`,
      estado_url: estadoUrl,
      aviso: 'Paga en PayPal y vuelve a estado_url: ahí descargas tu producto y tu recibo PDF cuando PayPal confirme.',
    });
  }

  async function buscarOrdenConToken(request, env, id) {
    const url = new URL(request.url);
    const token = url.searchParams.get('token') || request.headers.get('x-brakvo-token') || '';
    if (!/^tie_[0-9a-f]{24}$/.test(id) || !token) return { error: json({ ok: false, error: 'Orden o token inválido' }, 400) };
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    if (!(await limiteOk(env.DB, `tienda-estado:${ip}`, 120, 60))) {
      return { error: json({ ok: false, error: 'Demasiadas consultas: espera un minuto' }, 429) };
    }
    const orden = await env.DB.prepare('SELECT * FROM tienda_ordenes WHERE id = ?').bind(id).first();
    if (!orden || !igualSeguro(await sha256Hex(token), orden.token_hash)) {
      return { error: json({ ok: false, error: 'Orden no encontrada o token incorrecto' }, 404) };
    }
    return { orden, token };
  }

  async function estadoOrden(request, env, id) {
    const { orden, token, error } = await buscarOrdenConToken(request, env, id);
    if (error) return error;
    const producto = await env.DB.prepare('SELECT * FROM tienda_productos WHERE id = ?').bind(orden.producto_id).first();
    const venta = await env.DB.prepare('SELECT * FROM tienda_ventas WHERE orden_id = ?').bind(id).first();
    const cfg = config(env);
    const base = {
      ok: true,
      tienda: true,
      orden: orden.id,
      producto: orden.producto_id,
      producto_nombre: producto ? producto.nombre : orden.producto_id,
      creador: producto ? producto.creador_nombre : '',
      monto: orden.monto_centavos / 100,
      moneda: orden.moneda,
      estado: orden.estado,
      creado: orden.creado,
      pagado_en: orden.pagado_en || null,
      email: orden.email || null,
      txn_id: orden.txn_id || null,
      metodo_pago: 'PayPal · IRA Digital Services (' + cfg.receptorTienda + ')',
      receptor_tienda: cfg.receptorTienda,
    };
    if (orden.estado !== 'pagada') {
      return json({
        ...base,
        aviso: orden.estado === 'pendiente'
          ? 'Esperando confirmación de PayPal. Tu descarga y tu recibo PDF aparecerán aquí cuando PayPal confirme el pago.'
          : 'Esta orden no está pagada. Soporte WhatsApp 787 914 8153.',
      });
    }
    return json({
      ...base,
      descarga_url: `${cfg.api}/tienda/ordenes/${id}/descargar?token=${token}`,
      descargas: orden.descargas,
      reparto: venta
        ? {
            bruto: venta.bruto_centavos / 100,
            comision_paypal: venta.fee_centavos / 100,
            comision_estimada: !!venta.fee_estimado,
            neto: venta.neto_centavos / 100,
            creador_85: venta.creador_centavos / 100,
            brakvo_15: venta.brakvo_centavos / 100,
            producto_oficial: venta.estado_pago_creador === 'propio',
          }
        : null,
      aviso: 'Pago confirmado. Descarga tu producto y guarda tu recibo PDF. Este enlace con tu token es tu llave: no lo compartas.',
    });
  }

  async function descargar(request, env, id) {
    const { orden, error } = await buscarOrdenConToken(request, env, id);
    if (error) return error;
    if (orden.estado !== 'pagada') {
      return json({ ok: false, error: 'Tu descarga aparecerá aquí cuando PayPal confirme el pago.' }, 403);
    }
    const pack = archivosDeProducto(orden.producto_id, orden);
    if (!pack) return json({ ok: false, error: 'Producto sin entrega digital. Soporte WhatsApp 787 914 8153.' }, 404);
    await env.DB.prepare('UPDATE tienda_ordenes SET descargas = descargas + 1 WHERE id = ?').bind(id).run();
    log('tienda_descarga', { orden: id, producto: orden.producto_id });
    return new Response(armarZip(pack.archivos), {
      status: 200,
      headers: {
        'content-type': 'application/zip',
        'content-disposition': `attachment; filename="${pack.zip}"`,
        'cache-control': 'private, no-store',
        'access-control-allow-origin': '*',
        'x-content-type-options': 'nosniff',
      },
    });
  }

  async function crearSolicitud(request, env) {
    const { datos, error } = await leerJson(request);
    if (error) return json({ ok: false, error }, 400);
    // Honeypot anti-spam: campo invisible que una persona no rellena.
    if (String(datos.sitio_web || '').trim() !== '') {
      return json({ ok: true, aviso: 'Solicitud recibida. La revisamos antes de publicar.' });
    }
    const productoNombre = String(datos.producto_nombre || '').trim().slice(0, 120);
    const creadorNombre = String(datos.creador_nombre || '').trim().slice(0, 120);
    const emailPaypal = String(datos.email_paypal || '').trim().toLowerCase();
    const descripcion = String(datos.descripcion || '').trim().slice(0, 2000);
    const enlace = String(datos.enlace || '').trim().slice(0, 500);
    const codigoPrivado = typeof datos.codigo_privado === 'string' ? datos.codigo_privado : '';
    const precio = Number(datos.precio);
    if (productoNombre.length < 3) return json({ ok: false, error: 'Ponle nombre a tu producto (mínimo 3 letras).' }, 400);
    if (creadorNombre.length < 2) return json({ ok: false, error: 'Pon tu nombre de creador.' }, 400);
    if (!emailValido(emailPaypal)) return json({ ok: false, error: 'Tu email de PayPal no se ve válido: ahí te pagamos tu 85%.' }, 400);
    if (!Number.isFinite(precio) || precio < 1 || precio > 500) {
      return json({ ok: false, error: 'Precio entre $1 y $500 USD.' }, 400);
    }
    if (descripcion.length < 20) return json({ ok: false, error: 'Describe tu creación en al menos 20 letras: qué es, qué trae y cómo se entrega.' }, 400);
    if (enlace && !/^https?:\/\/[^\s]+$/i.test(enlace)) {
      return json({ ok: false, error: 'El enlace debe empezar con http:// o https://, o déjalo vacío y cuéntanos la entrega en la descripción.' }, 400);
    }
    if (!codigoValido(codigoPrivado)) {
      return json({ ok: false, error: 'Crea tu código privado de creador (mínimo 6 caracteres) o pon el que ya tienes. Guárdalo y no lo compartas: protege tu balance y tus pagos.' }, 400);
    }
    if (datos.acepta_terminos !== true) {
      return json({ ok: false, error: 'Acepta los términos: revisión antes de publicar, 85/15 del neto, cobro sin mínimo pidiendo la cantidad que desees de tu balance, y producto tuyo hecho con Brakvo.' }, 400);
    }
    const db = env.DB;
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    if (!(await limiteOk(db, `tienda-solicitudes:${ip}`, SOLICITUDES_POR_HORA_IP, 3600))) {
      return json({ ok: false, error: 'Demasiadas solicitudes desde tu conexión. Espera una hora o escríbenos por WhatsApp 787 914 8153.' }, 429);
    }
    // Código privado: si el email ya tiene uno, esta solicitud solo se
    // asocia con el código correcto (error genérico, sin revelar si el
    // email existe). Si es nuevo, el código enviado queda creado.
    const creadorPrevio = await db.prepare('SELECT email_paypal FROM tienda_creadores WHERE email_paypal = ?').bind(emailPaypal).first();
    if (creadorPrevio) {
      const auth = await autenticarCreador(request, env, emailPaypal, codigoPrivado);
      if (!auth.ok) return auth.respuesta;
      if (auth.debeCambiar) {
        return json({ ok: false, error: 'Tu código es temporal. Cámbialo primero en la sección «Cambiar mi código» de la tienda y luego envía tu solicitud.' }, 403);
      }
    } else {
      await guardarCodigo(db, emailPaypal, codigoPrivado, 0);
      // Carrera: si otro envío creó el código a la vez, verifica el nuestro.
      const auth = await autenticarCreador(request, env, emailPaypal, codigoPrivado);
      if (!auth.ok) return auth.respuesta;
    }
    const id = 'sol_' + aleatorioHex(12);
    await db
      .prepare('INSERT INTO tienda_solicitudes (id, producto_nombre, creador_nombre, email_paypal, precio_centavos, descripcion, enlace, estado, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, productoNombre, creadorNombre, emailPaypal, Math.round(precio * 100), descripcion, enlace, 'pendiente', new Date().toISOString())
      .run();
    log('tienda_solicitud', { solicitud: id, precio_centavos: Math.round(precio * 100) });
    return json({
      ok: true,
      solicitud: id,
      estado: 'pendiente_revision',
      aviso: 'Solicitud recibida. La revisamos antes de publicar: si se aprueba, tu producto sale en la Tienda Brakvo y te quedas con el 85% del neto de cada venta. Para cobrar no hay mínimo: pide tu pago cuando quieras, por la cantidad que desees hasta tu balance acumulado disponible, en el formulario Pedir mi pago de la tienda con tu email PayPal y tu código privado (guárdalo, no lo compartas); se paga a tu email PayPal dentro de 3 días laborables. Hoy es manual porque PayPal no aprobó Payouts en este momento para IRA Digital Services; cuando se apruebe, tu solicitud podrá procesarse automática.',
    });
  }

  // Pedir mi pago: sin mínimo. El creador pide la cantidad que desee hasta
  // su balance acumulado disponible; la fila pendiente reserva el dinero.
  async function crearSolicitudPago(request, env) {
    const { datos, error } = await leerJson(request);
    if (error) return json({ ok: false, error }, 400);
    if (String(datos.sitio_web || '').trim() !== '') {
      return json({ ok: true, aviso: 'Solicitud de pago recibida.' });
    }
    const email = String(datos.email_paypal || datos.email || '').trim().toLowerCase();
    const nota = String(datos.nota || '').trim().slice(0, 300);
    const codigoPrivado = typeof datos.codigo_privado === 'string' ? datos.codigo_privado : '';
    const cantidad = Number(datos.cantidad);
    if (!emailValido(email)) {
      return json({ ok: false, error: 'Pon tu email de PayPal válido: ahí te enviamos tu pago.' }, 400);
    }
    if (!Number.isFinite(cantidad) || cantidad <= 0 || cantidad > 100000) {
      return json({ ok: false, error: 'Pon la cantidad en USD que deseas cobrar de tu balance acumulado. No hay mínimo: puede ser cualquier cantidad mayor que $0.' }, 400);
    }
    const montoCentavos = Math.round(cantidad * 100);
    if (montoCentavos < 1) {
      return json({ ok: false, error: 'La cantidad debe ser al menos $0.01.' }, 400);
    }
    const db = env.DB;
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    // Código privado ANTES de calcular o mostrar cualquier balance.
    const auth = await autenticarCreador(request, env, email, codigoPrivado);
    if (!auth.ok) return auth.respuesta;
    if (auth.debeCambiar) {
      return json({ ok: false, error: 'Tu código es temporal. Cámbialo primero en la sección «Cambiar mi código» de la tienda y luego pide tu pago con tu código nuevo.' }, 403);
    }
    if (!(await limiteOk(db, `tienda-pedir-pago:${ip}`, SOLICITUDES_PAGO_POR_HORA_IP, 3600))) {
      return json({ ok: false, error: 'Demasiadas solicitudes de pago desde tu conexión. Espera una hora o escríbenos por WhatsApp 787 914 8153.' }, 429);
    }
    const id = 'pag_' + aleatorioHex(12);
    const ahora = new Date().toISOString();
    // Inserción atómica condicionada al balance: dos solicitudes a la vez
    // no pueden reservar el mismo dinero.
    const creada = await db
      .prepare(
        `INSERT INTO tienda_pagos_solicitudes
           (id, email_paypal, monto_centavos, nota, estado, origen, creado, actualizado)
         SELECT ?, ?, ?, ?, 'pendiente', 'creador', ?, ?
         WHERE ${SQL_BALANCE_CENTAVOS} >= ?
         RETURNING id`,
      )
      .bind(id, email, montoCentavos, nota, ahora, ahora, email, email, email, montoCentavos)
      .first();
    if (!creada) {
      const disponible = await balanceDisponibleCentavos(db, email);
      return json({
        ok: false,
        error: disponible > 0
          ? `Tu balance disponible es $${usd(disponible).toFixed(2)}. Puedes pedir esa cantidad o menos, sin mínimo.`
          : 'Ese email todavía no tiene balance disponible en la Tienda Brakvo. Revisa que sea el mismo email PayPal de tu producto; si necesitas ayuda, WhatsApp 787 914 8153.',
        balance_disponible_usd: usd(Math.max(0, disponible)),
        maximo_disponible_usd: usd(Math.max(0, disponible)),
      }, 409);
    }
    const restante = await balanceDisponibleCentavos(db, email);
    log('tienda_solicitud_pago', { solicitud: id, monto_centavos: montoCentavos });
    return json({
      ok: true,
      solicitud: id,
      estado: 'pendiente',
      cantidad_usd: usd(montoCentavos),
      balance_restante_disponible_usd: usd(Math.max(0, restante)),
      aviso: `Solicitud recibida por $${usd(montoCentavos).toFixed(2)}. Esa cantidad quedó reservada de tu balance y se pagará a tu email PayPal dentro de 3 días laborables. Hoy el pago es manual porque PayPal no aprobó Payouts en este momento para IRA Digital Services; cuando se apruebe, las solicitudes podrán procesarse automáticas.`,
    });
  }

  // Cambiar código privado: email + código actual (o temporal) + nuevo.
  async function cambiarCodigo(request, env) {
    const { datos, error } = await leerJson(request);
    if (error) return json({ ok: false, error }, 400);
    if (String(datos.sitio_web || '').trim() !== '') {
      return json({ ok: true, aviso: 'Código actualizado.' });
    }
    const email = String(datos.email_paypal || datos.email || '').trim().toLowerCase();
    const actual = typeof datos.codigo_actual === 'string' ? datos.codigo_actual : '';
    const nuevo = typeof datos.codigo_nuevo === 'string' ? datos.codigo_nuevo : '';
    if (!emailValido(email)) return json({ ok: false, error: ERROR_CODIGO }, 401);
    if (!codigoValido(nuevo)) {
      return json({ ok: false, error: 'Tu código nuevo debe tener mínimo 6 caracteres. Guárdalo y no lo compartas.' }, 400);
    }
    if (nuevo === actual) {
      return json({ ok: false, error: 'Tu código nuevo debe ser distinto al actual.' }, 400);
    }
    const auth = await autenticarCreador(request, env, email, actual);
    if (!auth.ok) return auth.respuesta;
    await guardarCodigo(env.DB, email, nuevo, 0);
    log('tienda_codigo_cambiado', {});
    return json({
      ok: true,
      aviso: 'Código privado actualizado. Desde ahora pide tu pago con tu código nuevo; el anterior ya no funciona.',
    });
  }

  // IPN de tienda: el Worker ya verificó el postback con PayPal.
  async function ipn(p, env, cfg) {
    const db = env.DB;
    const ordenId = p.get('custom') || p.get('invoice') || '';
    const txnId = p.get('txn_id') || '';
    const estadoPago = p.get('payment_status') || '';
    const receptor = (p.get('receiver_email') || p.get('business') || '').toLowerCase();
    const moneda = p.get('mc_currency') || '';
    const brutoCentavos = Math.round(parseFloat(p.get('mc_gross') || 'NaN') * 100);
    const orden = /^tie_[0-9a-f]{24}$/.test(ordenId)
      ? await db.prepare('SELECT * FROM tienda_ordenes WHERE id = ?').bind(ordenId).first()
      : null;
    const registrar = async (resultado) => {
      if (!txnId) return;
      await db
        .prepare('INSERT INTO pagos (txn_id, orden_id, estado_pago, monto_centavos, moneda, resultado, recibido) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(txn_id) DO NOTHING')
        .bind(txnId, ordenId || null, estadoPago, Number.isFinite(brutoCentavos) ? brutoCentavos : null, moneda, resultado, new Date().toISOString())
        .run();
    };
    if (!orden) {
      await registrar('tienda_orden_no_encontrada');
      log('tienda_ipn_rechazado', { motivo: 'orden no encontrada' });
      return new Response('orden no encontrada', { status: 200 });
    }
    const esReembolso = estadoPago === 'Refunded' || estadoPago === 'Reversed';
    const montoOk = esReembolso
      ? Math.abs(brutoCentavos) === orden.monto_centavos
      : brutoCentavos === orden.monto_centavos;
    if (receptor !== cfg.receptorTienda || moneda !== 'USD' || !montoOk) {
      await registrar('tienda_datos_no_coinciden');
      log('tienda_ipn_rechazado', { motivo: 'receptor/moneda/monto', orden: ordenId });
      return new Response('datos no coinciden', { status: 200 });
    }
    if (esReembolso) {
      const padre = p.get('parent_txn_id') || '';
      if (orden.estado === 'pagada' && orden.txn_id === padre) {
        const ventaPrevia = await db.prepare('SELECT * FROM tienda_ventas WHERE orden_id = ?').bind(ordenId).first();
        await db.prepare('UPDATE tienda_ordenes SET estado = ? WHERE id = ?').bind('reembolsada', ordenId).run();
        // La entrega se revoca sola (descargar exige estado pagada) y el
        // ledger marca el reparto revertido; si ya se pagó al creador,
        // queda señalado para descontarlo del próximo lote.
        await db
          .prepare("UPDATE tienda_ventas SET estado_pago_creador = CASE WHEN estado_pago_creador = 'pagado' THEN 'revertido_tras_pago' ELSE 'revertido' END, nota = 'Reembolso PayPal: reparto revertido' WHERE orden_id = ?")
          .bind(ordenId)
          .run();
        // Si esa venta respaldaba una solicitud de pago aún pendiente, la
        // reserva se reduce (de la más nueva a la más vieja) para que el
        // balance no quede prometido dos veces. Si ya se pagó, el estado
        // revertido_tras_pago resta como deuda del balance futuro.
        if (ventaPrevia && ['pendiente', 'fallido', 'en_cola', 'pagando'].includes(ventaPrevia.estado_pago_creador)) {
          let porAjustar = ventaPrevia.creador_centavos;
          const reservas = await db
            .prepare("SELECT * FROM tienda_pagos_solicitudes WHERE lower(email_paypal) = ? AND estado = 'pendiente' ORDER BY creado DESC")
            .bind(String(ventaPrevia.creador_email || '').toLowerCase())
            .all();
          for (const reserva of reservas.results || []) {
            if (porAjustar <= 0) break;
            const rebaja = Math.min(porAjustar, reserva.monto_centavos);
            const nuevoMonto = reserva.monto_centavos - rebaja;
            await db
              .prepare('UPDATE tienda_pagos_solicitudes SET monto_centavos = ?, estado = ?, nota_admin = ?, actualizado = ? WHERE id = ?')
              .bind(
                nuevoMonto,
                nuevoMonto > 0 ? 'pendiente' : 'ajustada_reembolso',
                `Ajustada por reembolso de la orden ${ordenId}: -$${(rebaja / 100).toFixed(2)}`,
                new Date().toISOString(),
                reserva.id,
              )
              .run();
            porAjustar -= rebaja;
          }
          // Payout legacy en cola que incluía esta venta: se cancela y las
          // demás ventas vuelven a pendiente (su dinero sigue disponible).
          if (ventaPrevia.payout_id) {
            const payoutPrevio = await db.prepare('SELECT * FROM tienda_payouts WHERE id = ?').bind(ventaPrevia.payout_id).first();
            if (payoutPrevio && ['en_cola', 'reintentable'].includes(payoutPrevio.estado)) {
              await db.prepare("UPDATE tienda_payouts SET estado = 'cancelado_reembolso', ultimo_error = 'venta_reembolsada', actualizado = ? WHERE id = ?")
                .bind(new Date().toISOString(), payoutPrevio.id).run();
              await db.prepare("UPDATE tienda_ventas SET estado_pago_creador = 'pendiente', payout_id = NULL WHERE payout_id = ? AND estado_pago_creador IN ('en_cola','pagando')")
                .bind(payoutPrevio.id).run();
            }
          }
        }
        log('tienda_reembolso', { orden: ordenId });
      }
      await registrar('tienda_reembolso');
      return new Response('OK', { status: 200 });
    }
    if (estadoPago !== 'Completed') {
      await registrar('tienda_no_completado:' + estadoPago);
      return new Response('OK', { status: 200 });
    }
    if (!txnId) {
      await registrar('tienda_sin_txn');
      return new Response('sin txn_id', { status: 200 });
    }
    const txnPrevio = await db.prepare('SELECT orden_id FROM pagos WHERE txn_id = ?').bind(txnId).first();
    if (txnPrevio && txnPrevio.orden_id && txnPrevio.orden_id !== ordenId) {
      log('tienda_ipn_rechazado', { motivo: 'txn de otra orden', orden: ordenId });
      return new Response('txn de otra orden', { status: 200 });
    }
    if (orden.estado === 'pagada') {
      await registrar(orden.txn_id === txnId ? 'tienda_duplicado_ok' : 'tienda_segundo_pago_ignorado');
      log('tienda_ipn_duplicado', { orden: ordenId });
      return new Response('OK', { status: 200 });
    }
    if (orden.estado !== 'pendiente') {
      await registrar('tienda_orden_no_pendiente:' + orden.estado);
      return new Response('OK', { status: 200 });
    }
    const reclamo = await db
      .prepare('UPDATE tienda_ordenes SET estado = ?, txn_id = ?, pagado_en = ?, pagador_email = ? WHERE id = ? AND estado = ? RETURNING *')
      .bind('pagada', txnId, new Date().toISOString(), (p.get('payer_email') || '').slice(0, 160), ordenId, 'pendiente')
      .first();
    await registrar(reclamo ? 'tienda_pagada' : 'tienda_duplicado_ok');
    if (!reclamo) return new Response('OK', { status: 200 });

    // Ledger 85/15 del neto. Fee real de mc_fee si PayPal lo trae.
    const feeCrudo = parseFloat(p.get('mc_fee') || 'NaN');
    const feeEstimado = !Number.isFinite(feeCrudo) || feeCrudo < 0;
    const feeCentavos = feeEstimado ? estimarFeeCentavos(orden.monto_centavos) : Math.round(feeCrudo * 100);
    const reparto = calcularReparto(orden.monto_centavos, feeCentavos);
    const producto = await db.prepare('SELECT * FROM tienda_productos WHERE id = ?').bind(orden.producto_id).first();
    const creadorEmail = producto ? producto.creador_email : cfg.receptorTienda;
    const esPropio = creadorEmail.toLowerCase() === cfg.receptorTienda;
    await db
      .prepare(
        'INSERT INTO tienda_ventas (id, orden_id, producto_id, bruto_centavos, fee_centavos, fee_estimado, neto_centavos, creador_centavos, brakvo_centavos, creador_nombre, creador_email, estado_pago_creador, creado, nota) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(orden_id) DO NOTHING',
      )
      .bind(
        'ven_' + aleatorioHex(12), ordenId, orden.producto_id,
        reparto.bruto_centavos, reparto.fee_centavos, feeEstimado ? 1 : 0,
        reparto.neto_centavos, reparto.creador_centavos, reparto.brakvo_centavos,
        producto ? producto.creador_nombre : '', creadorEmail,
        esPropio ? 'propio' : 'pendiente', new Date().toISOString(),
        esPropio ? 'Producto oficial Brakvo: el 85% y el 15% quedan en casa' : '',
      )
      .run();
    log('tienda_orden_pagada', {
      orden: ordenId, producto: orden.producto_id,
      bruto_centavos: reparto.bruto_centavos, neto_centavos: reparto.neto_centavos,
      creador_centavos: reparto.creador_centavos, brakvo_centavos: reparto.brakvo_centavos,
      fee_estimado: feeEstimado,
    });
    return new Response('OK', { status: 200 });
  }


  // --- PayPal Payouts para solicitudes «Pedir mi pago» (sin mínimo) ---
  // Credenciales SOLO por secrets del Worker: PAYPAL_CLIENT_ID,
  // PAYPAL_SECRET y PAYPAL_ENV ('sandbox'|'live'). Nunca en repo/página.
  // Sin credenciales o sin aprobación de Payouts, el pago queda en cola
  // automática (estado en_cola + alerta en admin), jamás marcado pagado.
  let tokenPaypal = { valor: '', expira: 0, base: '' };
  const paypalBase = (env) =>
    (env.PAYPAL_API_URL || (String(env.PAYPAL_ENV || 'live').toLowerCase() === 'sandbox'
      ? 'https://api-m.sandbox.paypal.com'
      : 'https://api-m.paypal.com')).replace(/\/+$/, '');
  const credencialesPayouts = (env) => !!(env.PAYPAL_CLIENT_ID && env.PAYPAL_SECRET);

  async function obtenerTokenPaypal(env) {
    const base = paypalBase(env);
    if (tokenPaypal.valor && tokenPaypal.base === base && Date.now() < tokenPaypal.expira) {
      return tokenPaypal.valor;
    }
    const r = await fetch(base + '/v1/oauth2/token', {
      method: 'POST',
      headers: {
        authorization: 'Basic ' + btoa(env.PAYPAL_CLIENT_ID + ':' + env.PAYPAL_SECRET),
        'content-type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    const datos = await r.json().catch(() => ({}));
    if (!r.ok || !datos.access_token) {
      const e = new Error('oauth_' + r.status + ':' + String(datos.error || datos.name || 'sin_token').slice(0, 80));
      e.estadoHttp = r.status;
      throw e;
    }
    tokenPaypal = {
      valor: datos.access_token,
      base,
      expira: Date.now() + Math.max(60, (Number(datos.expires_in) || 3600) - 120) * 1000,
    };
    return tokenPaypal.valor;
  }

  async function marcarPayout(env, payout, estado, extra = {}) {
    const ahora = new Date().toISOString();
    await env.DB
      .prepare('UPDATE tienda_payouts SET estado = ?, paypal_batch_id = COALESCE(?, paypal_batch_id), ultimo_error = ?, actualizado = ?, completado_en = CASE WHEN ? = \'completado\' THEN ? ELSE completado_en END WHERE id = ?')
      .bind(estado, extra.paypal_batch_id || null, String(extra.ultimo_error || '').slice(0, 300), ahora, estado, ahora, payout.id)
      .run();
    // Si el payout nació de una solicitud «Pedir mi pago», esa solicitud es
    // la que cambia de estado; las ventas no se marcan pagadas en bloque
    // porque el pago pudo ser parcial.
    const solicitud = await env.DB
      .prepare('SELECT * FROM tienda_pagos_solicitudes WHERE payout_id = ?')
      .bind(payout.id)
      .first();
    if (solicitud) {
      const estadoSolicitud = estado === 'completado' ? 'pagada'
        : estado === 'procesando' ? 'pagando'
        : 'pendiente'; // en_cola/reintentable/fallido: reserva sigue, pago manual posible
      await env.DB
        .prepare('UPDATE tienda_pagos_solicitudes SET estado = ?, actualizado = ?, pagado_en = CASE WHEN ? = \'pagada\' THEN ? ELSE pagado_en END, nota_admin = ? WHERE id = ?')
        .bind(estadoSolicitud, ahora, estadoSolicitud, ahora, String(extra.ultimo_error || '').slice(0, 300), solicitud.id)
        .run();
      log('tienda_payout_estado', { payout: payout.id, estado, solicitud: solicitud.id, monto_centavos: payout.monto_centavos });
      return estado;
    }
    const estadoVenta = { completado: 'pagado', procesando: 'pagando', fallido: 'fallido' }[estado] || 'en_cola';
    if (estadoVenta === 'pagado') {
      await env.DB
        .prepare("UPDATE tienda_ventas SET estado_pago_creador = 'pagado', pagado_creador_en = ? WHERE payout_id = ? AND estado_pago_creador IN ('en_cola','pagando')")
        .bind(ahora, payout.id)
        .run();
    } else {
      await env.DB
        .prepare('UPDATE tienda_ventas SET estado_pago_creador = ? WHERE payout_id = ? AND estado_pago_creador IN (\'en_cola\',\'pagando\')')
        .bind(estadoVenta, payout.id)
        .run();
    }
    log('tienda_payout_estado', { payout: payout.id, estado, monto_centavos: payout.monto_centavos });
    return estado;
  }

  async function enviarPayout(env, payout) {
    if (!credencialesPayouts(env)) {
      return marcarPayout(env, payout, 'en_cola', {
        ultimo_error: 'sin_credenciales: faltan PAYPAL_CLIENT_ID/PAYPAL_SECRET en secrets del Worker; pago en cola automática',
      });
    }
    await env.DB
      .prepare('UPDATE tienda_payouts SET intentos = intentos + 1, actualizado = ? WHERE id = ?')
      .bind(new Date().toISOString(), payout.id)
      .run();
    try {
      const token = await obtenerTokenPaypal(env);
      const r = await fetch(paypalBase(env) + '/v1/payments/payouts', {
        method: 'POST',
        headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' },
        body: JSON.stringify({
          sender_batch_header: {
            // Idempotente: mismo payout = mismo sender_batch_id siempre.
            sender_batch_id: payout.id,
            email_subject: 'Tu pago de la Tienda Brakvo (85%)',
            email_message: 'Este es el pago que pediste de tu balance de creador en la Tienda Brakvo (85% del neto de tus ventas). Gracias por crear con Brakvo, desde Juncos, Puerto Rico.',
          },
          items: [{
            recipient_type: 'EMAIL',
            amount: { value: (payout.monto_centavos / 100).toFixed(2), currency: 'USD' },
            receiver: payout.creador_email,
            note: 'Tienda Brakvo 85% del neto. Payout ' + payout.id,
            sender_item_id: payout.id,
          }],
        }),
      });
      const datos = await r.json().catch(() => ({}));
      if (r.ok && datos.batch_header) {
        const item = (datos.items || [])[0] || {};
        const estadoItem = String(item.transaction_status || '').toUpperCase();
        const estado = estadoItem === 'SUCCESS' ? 'completado'
          : ['FAILED', 'RETURNED', 'BLOCKED', 'DENIED'].includes(estadoItem) ? 'fallido'
          : 'procesando';
        return marcarPayout(env, payout, estado, {
          paypal_batch_id: datos.batch_header.payout_batch_id || null,
          ultimo_error: estado === 'fallido' ? 'item_' + estadoItem.toLowerCase() : '',
        });
      }
      const nombreError = String(datos.name || datos.error || 'error_paypal').slice(0, 120);
      const detalle = JSON.stringify(datos.details || datos.message || '').slice(0, 200);
      if (/duplicate/i.test(nombreError + detalle)) {
        // PayPal ya tenía este sender_batch_id: NO se envió un segundo pago.
        return marcarPayout(env, payout, 'procesando', {
          ultimo_error: 'duplicado_detectado_por_paypal: mismo sender_batch_id, sin doble pago; verificar el batch en PayPal',
        });
      }
      if (r.status === 401 || r.status === 403 || /PERMISSION|AUTHORIZATION|NOT_ENABLED|PAYOUTS/i.test(nombreError)) {
        return marcarPayout(env, payout, 'en_cola', {
          ultimo_error: 'payouts_no_aprobado_o_sin_permiso: ' + nombreError + ' (HTTP ' + r.status + '); pago en cola automática',
        });
      }
      return marcarPayout(env, payout, 'reintentable', {
        ultimo_error: 'paypal_http_' + r.status + ': ' + nombreError,
      });
    } catch (e) {
      if (e && (e.estadoHttp === 401 || e.estadoHttp === 403)) {
        return marcarPayout(env, payout, 'en_cola', {
          ultimo_error: 'credenciales_rechazadas_o_payouts_no_aprobado: ' + String(e.message).slice(0, 120) + '; pago en cola automática',
        });
      }
      return marcarPayout(env, payout, 'reintentable', {
        ultimo_error: 'red_o_paypal: ' + String(e && e.message || e).slice(0, 160),
      });
    }
  }

  async function revisarPayout(env, payout) {
    if (!credencialesPayouts(env) || !payout.paypal_batch_id) return payout.estado;
    try {
      const token = await obtenerTokenPaypal(env);
      const r = await fetch(
        paypalBase(env) + '/v1/payments/payouts/' + encodeURIComponent(payout.paypal_batch_id) + '?page_size=10',
        { headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' } },
      );
      const datos = await r.json().catch(() => ({}));
      if (!r.ok) return payout.estado;
      const item = (datos.items || [])[0] || {};
      const estadoItem = String(item.transaction_status || '').toUpperCase();
      if (estadoItem === 'SUCCESS') return marcarPayout(env, payout, 'completado', {});
      if (['FAILED', 'RETURNED', 'BLOCKED', 'DENIED'].includes(estadoItem)) {
        return marcarPayout(env, payout, 'fallido', { ultimo_error: 'item_' + estadoItem.toLowerCase() });
      }
      if (estadoItem === 'UNCLAIMED') {
        await env.DB.prepare('UPDATE tienda_payouts SET ultimo_error = ?, actualizado = ? WHERE id = ?')
          .bind('unclaimed: el email del creador aún no reclama el pago en PayPal', new Date().toISOString(), payout.id).run();
      }
      return 'procesando';
    } catch {
      return payout.estado;
    }
  }

  // Cron horario + botón admin: revisa procesando, reintenta cola y, si
  // Payouts está aprobado con credenciales, procesa las solicitudes
  // «Pedir mi pago» pendientes por la cantidad exacta que pidió cada
  // creador (sin mínimo). Sin credenciales/aprobación quedan pendientes
  // para pago manual. Seguro de correr repetido.
  async function procesarPayouts(env) {
    const db = env.DB;
    const resumen = {
      credenciales_configuradas: credencialesPayouts(env),
      entorno: String(env.PAYPAL_ENV || 'live').toLowerCase(),
      revisados: 0, reintentados: 0, creados: 0, completados: 0, en_cola: 0, fallidos: 0, solicitudes_pendientes: 0, sin_minimo: true,
      alerta: null,
    };
    const contar = (estado) => {
      if (estado === 'completado') resumen.completados++;
      else if (estado === 'en_cola' || estado === 'reintentable' || estado === 'procesando') resumen.en_cola++;
      else if (estado === 'fallido') resumen.fallidos++;
    };
    const procesando = await db
      .prepare("SELECT * FROM tienda_payouts WHERE estado = 'procesando' ORDER BY creado ASC LIMIT 20")
      .all();
    for (const payout of procesando.results || []) {
      resumen.revisados++;
      contar(await revisarPayout(env, payout));
    }
    const enCola = await db
      .prepare("SELECT * FROM tienda_payouts WHERE estado IN ('en_cola','reintentable') ORDER BY creado ASC LIMIT 20")
      .all();
    for (const payout of enCola.results || []) {
      resumen.reintentados++;
      contar(await enviarPayout(env, payout));
    }
    const solicitudes = await db
      .prepare("SELECT * FROM tienda_pagos_solicitudes WHERE estado = 'pendiente' AND origen = 'creador' ORDER BY creado ASC LIMIT 20")
      .all();
    resumen.solicitudes_pendientes = (solicitudes.results || []).length;
    if (credencialesPayouts(env)) {
      for (const solicitud of solicitudes.results || []) {
        // sender_batch_id determinista por solicitud: reintentar no duplica.
        const huella = await sha256Hex('solicitud-pago|' + solicitud.id + '|' + solicitud.email_paypal + '|' + solicitud.monto_centavos);
        const payoutId = 'brakvo-payout-' + huella.slice(0, 24);
        const ahora = new Date().toISOString();
        await db
          .prepare('INSERT INTO tienda_payouts (id, creador_email, creador_nombre, monto_centavos, ventas_ids, estado, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
          .bind(payoutId, solicitud.email_paypal, '', solicitud.monto_centavos, '[]', 'en_cola', ahora, ahora)
          .run();
        const reclamo = await db
          .prepare("UPDATE tienda_pagos_solicitudes SET estado = 'pagando', payout_id = ?, actualizado = ? WHERE id = ? AND estado = 'pendiente' RETURNING id")
          .bind(payoutId, ahora, solicitud.id)
          .first();
        if (!reclamo) continue;
        resumen.creados++;
        const payout = await db.prepare('SELECT * FROM tienda_payouts WHERE id = ?').bind(payoutId).first();
        contar(await enviarPayout(env, payout));
      }
      const restantes = await db
        .prepare("SELECT COUNT(*) AS n FROM tienda_pagos_solicitudes WHERE estado IN ('pendiente','pagando') AND origen = 'creador'")
        .first();
      resumen.solicitudes_pendientes = restantes ? Number(restantes.n) || 0 : 0;
    }
    if (!resumen.credenciales_configuradas && resumen.solicitudes_pendientes > 0) {
      resumen.alerta = 'ALERTA: hay solicitudes de pago de creadores pendientes y PayPal Payouts no está activado (faltan secrets PAYPAL_CLIENT_ID/PAYPAL_SECRET o aprobación). Págalas manual desde IRA Digital Services dentro de 3 días laborables y márcalas pagadas en admin.';
    } else if (resumen.en_cola > 0) {
      resumen.alerta = 'Hay payouts en cola/reintentables: revisa ultimo_error (puede faltar aprobación de Payouts). Las solicitudes siguen reservadas y también se pueden pagar manual marcándolas en admin.';
    }
    log('tienda_payouts_procesados', {
      credenciales: resumen.credenciales_configuradas,
      creados: resumen.creados, completados: resumen.completados,
      en_cola: resumen.en_cola, fallidos: resumen.fallidos,
    });
    return resumen;
  }

  // Admin de tienda (el Worker ya verificó el secreto admin).
  async function admin(request, env, ruta) {
    const db = env.DB;
    if (ruta === '/admin/tienda/creadores' && request.method === 'GET') {
      const filas = await db.prepare('SELECT email_paypal, debe_cambiar, creado, actualizado FROM tienda_creadores ORDER BY creado DESC LIMIT 200').all();
      return json({
        ok: true,
        creadores: (filas.results || []).map((c) => ({ ...c, debe_cambiar: !!c.debe_cambiar })),
        nota: 'Nunca se muestran códigos ni hashes. Reseteo: POST /admin/tienda/creadores/resetear-codigo { "email_paypal": "..." } devuelve UN código temporal una sola vez para entregarlo al creador tras verificar su identidad; debe cambiarlo antes de pedir pago.',
      });
    }
    if (ruta === '/admin/tienda/ventas' && request.method === 'GET') {
      const ventas = await db.prepare('SELECT * FROM tienda_ventas ORDER BY creado DESC LIMIT 200').all();
      const creadores = await db
        .prepare(
          `SELECT lower(creador_email) AS creador_email, MAX(creador_nombre) AS creador_nombre,
                  COUNT(*) AS ventas
             FROM tienda_ventas WHERE estado_pago_creador <> 'propio'
            GROUP BY lower(creador_email)
           UNION
           SELECT lower(email_paypal), '', 0 FROM tienda_pagos_solicitudes
            GROUP BY lower(email_paypal)`,
        )
        .all();
      const balances = [];
      let porPagarCentavos = 0;
      for (const c of creadores.results || []) {
        const disponible = await balanceDisponibleCentavos(db, c.creador_email);
        const reservado = await db
          .prepare("SELECT COALESCE(SUM(monto_centavos),0) AS centavos FROM tienda_pagos_solicitudes WHERE lower(email_paypal) = ? AND estado IN ('pendiente','pagando')")
          .bind(c.creador_email)
          .first();
        porPagarCentavos += Math.max(0, disponible) + Number(reservado?.centavos || 0);
        balances.push({
          creador_email: c.creador_email,
          creador_nombre: c.creador_nombre || '',
          ventas: c.ventas,
          balance_disponible_centavos: disponible,
          balance_disponible_usd: usd(disponible),
          reservado_en_solicitudes_usd: usd(Number(reservado?.centavos || 0)),
          puede_pedir_pago: disponible > 0,
        });
      }
      balances.sort((a, b) => b.balance_disponible_centavos - a.balance_disponible_centavos);
      const totales = await db
        .prepare(
          "SELECT COALESCE(SUM(bruto_centavos),0) AS bruto, COALESCE(SUM(neto_centavos),0) AS neto, COALESCE(SUM(brakvo_centavos),0) AS brakvo FROM tienda_ventas WHERE estado_pago_creador NOT IN ('revertido','revertido_tras_pago')",
        )
        .first();
      const solicitudesPago = await db
        .prepare('SELECT * FROM tienda_pagos_solicitudes ORDER BY creado DESC LIMIT 100')
        .all();
      return json({
        ok: true,
        ventas: ventas.results || [],
        balances,
        balances_pendientes: balances,
        solicitudes_pago: (solicitudesPago.results || []).map((x) => ({ ...x, cantidad_usd: usd(x.monto_centavos) })),
        totales_usd: {
          bruto: totales.bruto / 100,
          neto: totales.neto / 100,
          parte_brakvo_15: totales.brakvo / 100,
          por_pagar_a_creadores: usd(porPagarCentavos),
        },
        nota: 'Sin mínimo: cada creador pide su pago cuando quiera, por la cantidad que desee hasta su balance disponible, en POST /tienda/solicitudes-pago. Hoy Israel paga manual desde IRA Digital Services dentro de 3 días laborables y marca la solicitud con POST /admin/tienda/solicitudes-pago/estado { "id": "pag_...", "estado": "pagada" } (o "rechazada" para liberar la reserva). PayPal no aprobó Payouts en este momento; cuando se apruebe, el cron procesará las solicitudes pendientes automático.',
      });
    }
    if (ruta === '/admin/tienda/solicitudes-pago' && request.method === 'GET') {
      const filas = await db.prepare('SELECT * FROM tienda_pagos_solicitudes ORDER BY creado DESC LIMIT 200').all();
      const solicitudes = [];
      for (const x of filas.results || []) {
        solicitudes.push({
          ...x,
          cantidad_usd: usd(x.monto_centavos),
          balance_disponible_usd: usd(await balanceDisponibleCentavos(db, String(x.email_paypal).toLowerCase())),
        });
      }
      return json({
        ok: true,
        solicitudes_pago: solicitudes,
        pendientes: solicitudes.filter((x) => x.estado === 'pendiente').length,
        nota: 'Paga manual desde PayPal IRA Digital Services al email_paypal por cantidad_usd y marca POST /admin/tienda/solicitudes-pago/estado { "id": "pag_...", "estado": "pagada" }. Rechazar libera la reserva. Sin mínimo: el creador pidió la cantidad que deseó de su balance.',
      });
    }
    if (ruta === '/admin/tienda/payouts' && request.method === 'GET') {
      const payouts = await db.prepare('SELECT * FROM tienda_payouts ORDER BY creado DESC LIMIT 100').all();
      const solicitudes = await db
        .prepare("SELECT * FROM tienda_pagos_solicitudes WHERE estado IN ('pendiente','pagando') ORDER BY creado ASC LIMIT 100")
        .all();
      const conCredenciales = credencialesPayouts(env);
      const enCola = (payouts.results || []).filter((x) => x.estado === 'en_cola' || x.estado === 'reintentable').length;
      return json({
        ok: true,
        payouts_automaticos: {
          credenciales_configuradas: conCredenciales,
          entorno: String(env.PAYPAL_ENV || 'live').toLowerCase(),
          activado: conCredenciales,
          minimo_usd: null,
          politica: 'Sin mínimo: el creador pide la cantidad que desee hasta su balance disponible. Payouts, cuando PayPal lo apruebe, procesa esa solicitud; hoy se paga manual dentro de 3 días laborables.',
          alerta: !conCredenciales && (solicitudes.results || []).length
            ? 'ALERTA: hay solicitudes de pago pendientes y PayPal Payouts NO está activado (faltan secrets o aprobación). Págalas manual desde IRA Digital Services y márcalas pagadas en /admin/tienda/solicitudes-pago.'
            : enCola > 0
              ? 'Hay payouts en cola/reintentables: revisa ultimo_error (puede faltar aprobación de Payouts en la cuenta).'
              : null,
        },
        payouts: payouts.results || [],
        solicitudes_pago_pendientes: (solicitudes.results || []).map((x) => ({ ...x, cantidad_usd: usd(x.monto_centavos) })),
        nota: 'POST /admin/tienda/payouts/procesar corre el mismo proceso del cron horario ahora mismo. Solo procesa solicitudes pedidas por creadores, sin mínimo, con sender_batch_id idempotente.',
      });
    }
    if (ruta === '/admin/tienda/payouts/procesar' && request.method === 'POST') {
      return json({ ok: true, resumen: await procesarPayouts(env) });
    }
    if (ruta === '/admin/tienda/solicitudes' && request.method === 'GET') {
      const filas = await db.prepare('SELECT * FROM tienda_solicitudes ORDER BY creado DESC LIMIT 100').all();
      return json({ ok: true, solicitudes: filas.results || [] });
    }
    const { datos, error } = await leerJson(request);
    if (error) return json({ ok: false, error }, 400);
    if (ruta === '/admin/tienda/creadores/resetear-codigo' && request.method === 'POST') {
      const email = String(datos.email_paypal || datos.email || '').trim().toLowerCase();
      if (!emailValido(email)) return json({ ok: false, error: 'Envía { "email_paypal": "creador@ejemplo.com" } válido.' }, 400);
      const temporal = 'Brakvo-' + aleatorioHex(3).toUpperCase() + '-' + aleatorioHex(3).toUpperCase();
      await guardarCodigo(db, email, temporal, 1);
      log('tienda_codigo_reseteado_admin', {});
      return json({
        ok: true,
        email_paypal: email,
        codigo_temporal: temporal,
        aviso: 'Entrégale este código temporal al creador SOLO tras verificar su identidad (ej. WhatsApp). Se muestra una sola vez, invalida su código anterior y solo sirve para cambiarlo en «Cambiar mi código»; no puede pedir pago hasta poner uno nuevo. No queda guardado en claro.',
      });
    }
    if (ruta === '/admin/tienda/solicitudes-pago/estado' && request.method === 'POST') {
      const id = String(datos.id || '').trim();
      const estado = String(datos.estado || '').trim();
      const notaAdmin = String(datos.nota || '').trim().slice(0, 300);
      if (!/^pag_[0-9a-f]{24}$/.test(id) || !['pagada', 'rechazada'].includes(estado)) {
        return json({ ok: false, error: 'Envía { "id": "pag_...", "estado": "pagada"|"rechazada" }' }, 400);
      }
      const ahora = new Date().toISOString();
      const fila = await db
        .prepare(
          `UPDATE tienda_pagos_solicitudes
              SET estado = ?, actualizado = ?,
                  pagado_en = CASE WHEN ? = 'pagada' THEN ? ELSE pagado_en END,
                  nota_admin = CASE WHEN ? <> '' THEN ? ELSE nota_admin END
            WHERE id = ? AND estado = 'pendiente'
            RETURNING *`,
        )
        .bind(estado, ahora, estado, ahora, notaAdmin, notaAdmin, id)
        .first();
      if (!fila) {
        const existe = await db.prepare('SELECT estado FROM tienda_pagos_solicitudes WHERE id = ?').bind(id).first();
        return json({
          ok: false,
          error: existe
            ? `Esa solicitud ya está «${existe.estado}» y no se puede cambiar desde pendiente.`
            : 'Solicitud de pago no encontrada',
        }, existe ? 409 : 404);
      }
      if (fila.payout_id) {
        await db.prepare("UPDATE tienda_payouts SET estado = 'cancelado_manual', ultimo_error = ?, actualizado = ? WHERE id = ? AND estado IN ('en_cola','reintentable')")
          .bind(estado === 'pagada' ? 'pagado_manual_por_admin' : 'solicitud_rechazada_por_admin', ahora, fila.payout_id)
          .run();
      }
      const restante = await balanceDisponibleCentavos(db, String(fila.email_paypal).toLowerCase());
      log('tienda_solicitud_pago_estado', { solicitud: id, estado, monto_centavos: fila.monto_centavos });
      return json({
        ok: true,
        solicitud: { ...fila, cantidad_usd: usd(fila.monto_centavos) },
        balance_restante_disponible_usd: usd(restante),
        aviso: estado === 'pagada'
          ? 'Marcada pagada: esa cantidad quedó consumida del balance. Recuerda que el dinero se envía manual por PayPal desde IRA Digital Services al email del creador.'
          : 'Rechazada: la reserva se liberó y esa cantidad volvió al balance disponible del creador.',
      });
    }
    if (ruta === '/admin/tienda/pagar-creador' && request.method === 'POST') {
      // Atajo legacy: pagar TODO el balance no pagado de un creador. El flujo
      // normal nuevo es que el creador pida su cantidad y admin marque esa
      // solicitud pagada. Si ya hubo pagos parciales por solicitud, este
      // atajo se detiene para no descuadrar el ledger.
      const email = String(datos.creador_email || '').trim().toLowerCase();
      const ventaId = String(datos.venta_id || '').trim();
      if (!email && !ventaId) {
        return json({ ok: false, error: 'Envía { "creador_email": "..." } para pagar todo su balance no pagado, o { "venta_id": "..." } para una venta. Para pagos parciales usa las solicitudes de pago.' }, 400);
      }
      const ahora = new Date().toISOString();
      let emailCreador = email;
      let ventaObjetivo = null;
      if (ventaId) {
        ventaObjetivo = await db.prepare('SELECT * FROM tienda_ventas WHERE id = ?').bind(ventaId).first();
        if (!ventaObjetivo || !['pendiente', 'en_cola', 'fallido'].includes(ventaObjetivo.estado_pago_creador)) {
          return json({ ok: true, ventas_marcadas: 0, total_pagado_usd: 0, aviso: 'No había una venta pendiente con ese id para marcar.' });
        }
        emailCreador = String(ventaObjetivo.creador_email || '').toLowerCase();
      }
      const parciales = await db
        .prepare("SELECT COUNT(*) AS n FROM tienda_pagos_solicitudes WHERE lower(email_paypal) = ? AND estado IN ('pagada','pagando') AND origen = 'creador'")
        .bind(emailCreador)
        .first();
      if (Number(parciales?.n || 0) > 0) {
        return json({
          ok: false,
          error: 'Este creador ya tiene pagos parciales por solicitud. Usa GET /admin/tienda/solicitudes-pago y marca cada solicitud pagada/rechazada para no descuadrar su balance.',
        }, 409);
      }
      // Cantidad real a enviar: todo lo ganado no revertido menos lo ya
      // pagado por payout completado/manual. Las reservas pendientes se
      // cancelan porque este atajo paga el balance completo de una vez.
      const ganado = await db
        .prepare(
          `SELECT COALESCE(SUM(CASE
              WHEN estado_pago_creador IN ('pendiente','en_cola','pagando','fallido','pagado') THEN creador_centavos
              WHEN estado_pago_creador = 'revertido_tras_pago' THEN -creador_centavos
              ELSE 0 END), 0) AS centavos
             FROM tienda_ventas
            WHERE lower(creador_email) = ? AND estado_pago_creador <> 'propio'`,
        )
        .bind(emailCreador)
        .first();
      const yaPagado = await db
        .prepare(
          `SELECT
             COALESCE((SELECT SUM(monto_centavos) FROM tienda_payouts
                        WHERE lower(creador_email) = ? AND estado = 'completado'), 0)
           + COALESCE((SELECT SUM(monto_centavos) FROM tienda_pagos_solicitudes
                        WHERE lower(email_paypal) = ? AND estado = 'pagada'), 0) AS centavos`,
        )
        .bind(emailCreador, emailCreador)
        .first();
      const totalCentavos = ventaObjetivo
        ? ventaObjetivo.creador_centavos
        : Math.max(0, Number(ganado?.centavos || 0) - Number(yaPagado?.centavos || 0));
      const filas = ventaObjetivo
        ? await db.prepare("UPDATE tienda_ventas SET estado_pago_creador = 'pagado', pagado_creador_en = ? WHERE id = ? AND estado_pago_creador IN ('pendiente','en_cola','fallido') RETURNING id, creador_centavos, creador_email, payout_id").bind(ahora, ventaId).all()
        : await db.prepare("UPDATE tienda_ventas SET estado_pago_creador = 'pagado', pagado_creador_en = ? WHERE lower(creador_email) = ? AND estado_pago_creador IN ('pendiente','en_cola','fallido') RETURNING id, creador_centavos, creador_email, payout_id").bind(ahora, emailCreador).all();
      const marcadas = filas.results || [];
      if (!marcadas.length || totalCentavos <= 0) {
        return json({ ok: true, ventas_marcadas: 0, total_pagado_usd: 0, aviso: 'No había balance pendiente para pagar.' });
      }
      await db.prepare("UPDATE tienda_pagos_solicitudes SET estado = 'cancelada_manual', nota_admin = 'Cancelada: admin pagó el balance completo con pagar-creador', actualizado = ? WHERE lower(email_paypal) = ? AND estado = 'pendiente'")
        .bind(ahora, emailCreador).run();
      const payoutIds = [...new Set(marcadas.map((v) => v.payout_id).filter(Boolean))];
      for (const pid of payoutIds) {
        await db.prepare("UPDATE tienda_payouts SET estado = 'cancelado_manual', ultimo_error = 'pagado_manual_por_admin', actualizado = ? WHERE id = ? AND estado IN ('en_cola','reintentable')")
          .bind(ahora, pid).run();
      }
      // Registro de obligación pagada: sin esto, las ventas marcadas
      // volverían a contar como balance disponible.
      await db
        .prepare('INSERT INTO tienda_pagos_solicitudes (id, email_paypal, monto_centavos, nota, estado, origen, nota_admin, creado, actualizado, pagado_en) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind('pag_' + aleatorioHex(12), emailCreador, totalCentavos, '', 'pagada', 'manual_admin',
          ventaObjetivo ? 'Pago manual admin de una venta' : 'Pago manual admin del balance completo', ahora, ahora, ahora)
        .run();
      log('tienda_pago_creador_marcado', { ventas: marcadas.length, total_centavos: totalCentavos });
      return json({
        ok: true,
        ventas_marcadas: marcadas.length,
        total_pagado_usd: usd(totalCentavos),
        balance_restante_disponible_usd: usd(await balanceDisponibleCentavos(db, emailCreador)),
        aviso: 'Marcado como pagado en el ledger y balance consumido. Recuerda enviar esa cantidad por PayPal desde IRA Digital Services al email del creador si aún no la enviaste.',
      });
    }
    if (ruta === '/admin/tienda/solicitud-estado' && request.method === 'POST') {
      const id = String(datos.id || '').trim();
      const estado = String(datos.estado || '').trim();
      if (!/^sol_[0-9a-f]{24}$/.test(id) || !['pendiente', 'aprobada', 'rechazada'].includes(estado)) {
        return json({ ok: false, error: 'Envía { "id": "sol_...", "estado": "aprobada"|"rechazada"|"pendiente" }' }, 400);
      }
      const fila = await db
        .prepare('UPDATE tienda_solicitudes SET estado = ? WHERE id = ? RETURNING id, estado, producto_nombre')
        .bind(estado, id)
        .first();
      if (!fila) return json({ ok: false, error: 'Solicitud no encontrada' }, 404);
      return json({
        ok: true,
        solicitud: fila,
        aviso: estado === 'aprobada'
          ? 'Aprobada. Para publicarla: inserta el producto en tienda_productos con el email PayPal del creador y añade su tarjeta en tienda.html.'
          : 'Estado guardado.',
      });
    }
    return json({ ok: false, error: 'Ruta admin de tienda no encontrada' }, 404);
  }

  return { catalogo, crearOrden, estadoOrden, descargar, crearSolicitud, crearSolicitudPago, cambiarCodigo, ipn, admin, procesarPayouts };
}
