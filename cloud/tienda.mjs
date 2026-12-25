// Tienda Brakvo 85/15 — catálogo en servidor, órdenes PayPal, entrega
// protegida de packs ZIP y ledger de reparto a creadores.
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// © 2026 Israel Requena Arzuaga. Todos los derechos reservados.
//
// Modelo honesto: el comprador paga al PayPal Business de IRA Digital
// Services (isrrrawebsymuchomas@gmail.com), separado del receptor Cloud. El reparto es
// 85% creador / 15% Brakvo sobre el NETO tras la comisión de PayPal
// (mc_fee real del IPN; si no viene, estimación 3.49% + $0.49 marcada
// como estimada). El pago a creadores es manual por lotes cuando su
// balance llega a $20, a su email PayPal, usando el ledger tienda_ventas.
// Pago a creadores al llegar a $20: PayPal NO aprobó Payouts en este
// momento para IRA Digital Services (2026-12-25), así que hoy sale en
// rondas 1 y 15 o por solicitud WhatsApp. El cron/batch idempotente de
// Payouts queda listo y pasará a automático cuando PayPal lo apruebe y
// se activen las credenciales en la cuenta de la tienda
// con credenciales en secrets del Worker (PAYPAL_CLIENT_ID/PAYPAL_SECRET/
// PAYPAL_ENV, nunca en repo/página/chat). Sin credenciales o sin
// aprobación, el pago queda EN COLA automática con alerta en admin y
// nunca se marca pagado sin envío real; mientras tanto Israel paga en
// rondas el día 1 y 15 de cada mes, o antes por solicitud WhatsApp con
// $20+, dentro de 3 días laborables. Ledger: pendiente/en_cola/pagando/
// pagado/fallido con fecha.
//
// La entrega NO es un ZIP público: el Worker arma el ZIP en memoria
// desde el contenido empaquetado (tienda-contenido.mjs, generado desde
// archivos reales del repo) y solo lo sirve con orden pagada + token.

import { CONTENIDO_TIENDA } from './tienda-contenido.mjs';

const ORDENES_TIENDA_POR_HORA_IP = 20;
const SOLICITUDES_POR_HORA_IP = 5;
const PAGO_MINIMO_CREADOR_CENTAVOS = 2000; // $20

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
      reparto: 'Creador 85% / Brakvo 15% del neto tras comisión PayPal. Al llegar tu balance a $20 cobras en rondas de pago el día 1 y 15 de cada mes, o antes por solicitud WhatsApp 787 914 8153, dentro de 3 días laborables. PayPal no aprobó Payouts en este momento para la cuenta Business IRA Digital Services, así que hoy el pago no es automático; cuando Payouts se apruebe pasará a automático al llegar a $20.',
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
    if (datos.acepta_terminos !== true) {
      return json({ ok: false, error: 'Acepta los términos: revisión antes de publicar, 85/15 del neto, pago desde $20 y producto tuyo hecho con Brakvo.' }, 400);
    }
    const db = env.DB;
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    if (!(await limiteOk(db, `tienda-solicitudes:${ip}`, SOLICITUDES_POR_HORA_IP, 3600))) {
      return json({ ok: false, error: 'Demasiadas solicitudes desde tu conexión. Espera una hora o escríbenos por WhatsApp 787 914 8153.' }, 429);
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
      aviso: 'Solicitud recibida. La revisamos antes de publicar: si se aprueba, tu producto sale en la Tienda Brakvo y te quedas con el 85% del neto de cada venta. Al llegar tu balance a $20 cobras en rondas el día 1 y 15 de cada mes, o antes si lo solicitas por WhatsApp 787 914 8153, dentro de 3 días laborables. PayPal no aprobó Payouts en este momento para IRA Digital Services, así que hoy no es automático; cuando se apruebe pasará a automático. El ledger marca tu balance pendiente/en cola/pagado con fecha.',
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
        await db.prepare('UPDATE tienda_ordenes SET estado = ? WHERE id = ?').bind('reembolsada', ordenId).run();
        // La entrega se revoca sola (descargar exige estado pagada) y el
        // ledger marca el reparto revertido; si ya se pagó al creador,
        // queda señalado para descontarlo del próximo lote.
        await db
          .prepare("UPDATE tienda_ventas SET estado_pago_creador = CASE WHEN estado_pago_creador = 'pagado' THEN 'revertido_tras_pago' ELSE 'revertido' END, nota = 'Reembolso PayPal: reparto revertido' WHERE orden_id = ?")
          .bind(ordenId)
          .run();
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


  // --- PayPal Payouts automático al llegar a $20 ---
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
            email_message: 'Tu balance de creador en la Tienda Brakvo llegó a $20 y este es tu pago automático del 85% del neto. Gracias por crear con Brakvo, desde Juncos, Puerto Rico.',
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

  // Cron horario + botón admin: revisa procesando, reintenta cola y crea
  // payouts nuevos para balances >= $20. Seguro de correr repetido.
  async function procesarPayouts(env) {
    const db = env.DB;
    const resumen = {
      credenciales_configuradas: credencialesPayouts(env),
      entorno: String(env.PAYPAL_ENV || 'live').toLowerCase(),
      revisados: 0, reintentados: 0, creados: 0, completados: 0, en_cola: 0, fallidos: 0,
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
    const balances = await db
      .prepare(
        "SELECT creador_email, MAX(creador_nombre) AS creador_nombre, SUM(creador_centavos) AS total FROM tienda_ventas WHERE estado_pago_creador = 'pendiente' GROUP BY creador_email HAVING total >= ? ORDER BY total DESC",
      )
      .bind(PAGO_MINIMO_CREADOR_CENTAVOS)
      .all();
    for (const balance of balances.results || []) {
      const ventas = await db
        .prepare("SELECT id, creador_centavos FROM tienda_ventas WHERE creador_email = ? AND estado_pago_creador = 'pendiente' ORDER BY creado ASC")
        .bind(balance.creador_email)
        .all();
      const filas = ventas.results || [];
      const total = filas.reduce((n, v) => n + v.creador_centavos, 0);
      if (total < PAGO_MINIMO_CREADOR_CENTAVOS || !filas.length) continue;
      const ids = filas.map((v) => v.id);
      // sender_batch_id determinista por creador + conjunto exacto de ventas.
      const huella = await sha256Hex(balance.creador_email + '|' + ids.slice().sort().join(',') + '|' + total);
      const payoutId = 'brakvo-payout-' + huella.slice(0, 24);
      const ahora = new Date().toISOString();
      const creado = await db
        .prepare('INSERT INTO tienda_payouts (id, creador_email, creador_nombre, monto_centavos, ventas_ids, estado, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING RETURNING id')
        .bind(payoutId, balance.creador_email, balance.creador_nombre || '', total, JSON.stringify(ids), 'en_cola', ahora, ahora)
        .first();
      if (!creado) continue; // ya existía: idempotente, no duplicar
      const reclamo = await db
        .prepare("UPDATE tienda_ventas SET estado_pago_creador = 'en_cola', payout_id = ? WHERE id IN (" + ids.map(() => '?').join(',') + ") AND estado_pago_creador = 'pendiente' RETURNING id")
        .bind(payoutId, ...ids)
        .all();
      if ((reclamo.results || []).length !== ids.length) {
        await db.prepare("UPDATE tienda_payouts SET estado = 'fallido', ultimo_error = 'reclamo_incompleto_de_ventas', actualizado = ? WHERE id = ?")
          .bind(new Date().toISOString(), payoutId).run();
        resumen.fallidos++;
        continue;
      }
      resumen.creados++;
      const payout = await db.prepare('SELECT * FROM tienda_payouts WHERE id = ?').bind(payoutId).first();
      contar(await enviarPayout(env, payout));
    }
    if (!resumen.credenciales_configuradas && resumen.en_cola > 0) {
      resumen.alerta = 'ALERTA: hay pagos de creadores en cola automática y faltan credenciales de PayPal Payouts (secrets PAYPAL_CLIENT_ID/PAYPAL_SECRET). Mientras se activa, paga en rondas día 1 y 15.';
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
    if (ruta === '/admin/tienda/ventas' && request.method === 'GET') {
      const ventas = await db.prepare('SELECT * FROM tienda_ventas ORDER BY creado DESC LIMIT 200').all();
      const balances = await db
        .prepare(
          "SELECT creador_email, creador_nombre, COUNT(*) AS ventas, SUM(creador_centavos) AS pendiente_centavos FROM tienda_ventas WHERE estado_pago_creador = 'pendiente' GROUP BY creador_email, creador_nombre ORDER BY pendiente_centavos DESC",
        )
        .all();
      const totales = await db
        .prepare(
          "SELECT COALESCE(SUM(bruto_centavos),0) AS bruto, COALESCE(SUM(neto_centavos),0) AS neto, COALESCE(SUM(brakvo_centavos),0) AS brakvo, COALESCE(SUM(CASE WHEN estado_pago_creador='pendiente' THEN creador_centavos ELSE 0 END),0) AS por_pagar_creadores FROM tienda_ventas WHERE estado_pago_creador NOT IN ('revertido','revertido_tras_pago')",
        )
        .first();
      return json({
        ok: true,
        ventas: ventas.results || [],
        balances_pendientes: (balances.results || []).map((b) => ({
          ...b,
          pendiente_usd: b.pendiente_centavos / 100,
          listo_para_pagar: b.pendiente_centavos >= PAGO_MINIMO_CREADOR_CENTAVOS,
        })),
        totales_usd: {
          bruto: totales.bruto / 100,
          neto: totales.neto / 100,
          parte_brakvo_15: totales.brakvo / 100,
          por_pagar_a_creadores: totales.por_pagar_creadores / 100,
        },
        nota: 'PayPal no aprobó Payouts en este momento para IRA Digital Services (2026-12-25): hoy el pago a creadores al llegar a $20 sale en rondas día 1 y 15 o antes por solicitud WhatsApp, dentro de 3 días laborables; marca con POST /admin/tienda/pagar-creador { "creador_email": "..." }. El cron/Payouts idempotente queda listo y pasará a automático cuando PayPal lo apruebe y haya secrets PAYPAL_CLIENT_ID/PAYPAL_SECRET; sin eso queda en cola con alerta en GET /admin/tienda/payouts, nunca pagado sin envío real.',
      });
    }
    if (ruta === '/admin/tienda/payouts' && request.method === 'GET') {
      const payouts = await db.prepare('SELECT * FROM tienda_payouts ORDER BY creado DESC LIMIT 100').all();
      const balances = await db
        .prepare(
          "SELECT creador_email, estado_pago_creador, COUNT(*) AS ventas, SUM(creador_centavos) AS centavos FROM tienda_ventas WHERE estado_pago_creador IN ('pendiente','en_cola','pagando','fallido') GROUP BY creador_email, estado_pago_creador ORDER BY creador_email",
        )
        .all();
      const conCredenciales = credencialesPayouts(env);
      const enCola = (payouts.results || []).filter((x) => x.estado === 'en_cola' || x.estado === 'reintentable').length;
      return json({
        ok: true,
        payouts_automaticos: {
          credenciales_configuradas: conCredenciales,
          entorno: String(env.PAYPAL_ENV || 'live').toLowerCase(),
          activado: conCredenciales,
          minimo_usd: PAGO_MINIMO_CREADOR_CENTAVOS / 100,
          alerta: !conCredenciales
            ? 'ALERTA: PayPal Payouts NO está activado (faltan secrets PAYPAL_CLIENT_ID/PAYPAL_SECRET). Los balances de $20+ quedan en cola automática; mientras tanto paga en rondas día 1 y 15. Para activar: PayPal Business + app en developer.paypal.com + solicitar/activar Payouts + guardar Client ID/Secret como secrets del Worker.'
            : enCola > 0
              ? 'Hay payouts en cola/reintentables: revisa ultimo_error (puede faltar aprobación de Payouts en la cuenta).'
              : null,
        },
        payouts: payouts.results || [],
        balances: (balances.results || []).map((b) => ({ ...b, usd: b.centavos / 100 })),
        nota: 'POST /admin/tienda/payouts/procesar corre el mismo proceso del cron horario ahora mismo. Cada payout usa sender_batch_id idempotente: reintentar no duplica el pago.',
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
    if (ruta === '/admin/tienda/pagar-creador' && request.method === 'POST') {
      const email = String(datos.creador_email || '').trim().toLowerCase();
      const ventaId = String(datos.venta_id || '').trim();
      if (!email && !ventaId) {
        return json({ ok: false, error: 'Envía { "creador_email": "..." } para marcar todo su balance pendiente, o { "venta_id": "..." } para una venta.' }, 400);
      }
      const ahora = new Date().toISOString();
      const filas = ventaId
        ? await db.prepare("UPDATE tienda_ventas SET estado_pago_creador = 'pagado', pagado_creador_en = ? WHERE id = ? AND estado_pago_creador IN ('pendiente','en_cola','fallido') RETURNING id, creador_centavos, creador_email, payout_id").bind(ahora, ventaId).all()
        : await db.prepare("UPDATE tienda_ventas SET estado_pago_creador = 'pagado', pagado_creador_en = ? WHERE creador_email = ? AND estado_pago_creador IN ('pendiente','en_cola','fallido') RETURNING id, creador_centavos, creador_email, payout_id").bind(ahora, email).all();
      // Si se pagó manual en ronda, cancela el payout en cola de esas ventas
      // para que el automático no pague doble después.
      const payoutIds = [...new Set((filas.results || []).map((v) => v.payout_id).filter(Boolean))];
      for (const pid of payoutIds) {
        await db.prepare("UPDATE tienda_payouts SET estado = 'cancelado_manual', ultimo_error = 'pagado_manual_en_ronda', actualizado = ? WHERE id = ? AND estado IN ('en_cola','reintentable')")
          .bind(ahora, pid).run();
      }
      const marcadas = filas.results || [];
      const totalCentavos = marcadas.reduce((n, v) => n + v.creador_centavos, 0);
      log('tienda_pago_creador_marcado', { ventas: marcadas.length, total_centavos: totalCentavos });
      return json({
        ok: true,
        ventas_marcadas: marcadas.length,
        total_pagado_usd: totalCentavos / 100,
        aviso: marcadas.length
          ? 'Marcado como pagado en el ledger. Recuerda enviar el dinero por PayPal al email del creador si aún no lo enviaste.'
          : 'No había ventas pendientes para marcar.',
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

  return { catalogo, crearOrden, estadoOrden, descargar, crearSolicitud, ipn, admin, procesarPayouts };
}
