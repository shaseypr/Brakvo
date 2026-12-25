// Tests Tienda Brakvo 85/15 + PayPal Payouts automático: node cloud/test-tienda.mjs
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// SQLite real con el mismo esquema que D1; PayPal IPN y Payouts con mock.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';
import { calcularReparto, estimarFeeCentavos } from './tienda.mjs';

function dbReal() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('./esquema.sql', import.meta.url), 'utf8'));
  return {
    sqlite,
    prepare(sql) {
      const sinBind = {
        async first() { return sqlite.prepare(sql).get() || null; },
        async all() { return { results: sqlite.prepare(sql).all() }; },
        async run() { sqlite.prepare(sql).run(); return { success: true }; },
      };
      return {
        ...sinBind,
        bind(...args) {
          return {
            async first() { return sqlite.prepare(sql).get(...args) || null; },
            async all() { return { results: sqlite.prepare(sql).all(...args) }; },
            async run() { sqlite.prepare(sql).run(...args); return { success: true }; },
          };
        },
      };
    },
  };
}

// Mock PayPal: IPN verify + OAuth + Payouts (configurable por prueba).
let ipnVerificado = true;
let payoutModo = 'success'; // success | processing | http500 | permiso
let llamadasPayouts = [];
let llamadasOauth = 0;
globalThis.fetch = async (url, opciones = {}) => {
  const u = String(url);
  if (u.includes('ipnpb.paypal.com')) {
    return new Response(ipnVerificado ? 'VERIFIED' : 'INVALID', { status: 200 });
  }
  if (u.endsWith('/v1/oauth2/token')) {
    llamadasOauth++;
    assert.match(String(opciones.headers.authorization), /^Basic /);
    return Response.json({ access_token: 'token-mock', expires_in: 3600 });
  }
  if (u.endsWith('/v1/payments/payouts') && opciones.method === 'POST') {
    const cuerpo = JSON.parse(opciones.body);
    llamadasPayouts.push(cuerpo);
    if (payoutModo === 'http500') {
      return Response.json({ name: 'INTERNAL_SERVICE_ERROR', message: 'boom' }, { status: 500 });
    }
    if (payoutModo === 'permiso') {
      return Response.json({ name: 'AUTHORIZATION_ERROR', message: 'Payouts not enabled' }, { status: 403 });
    }
    return Response.json({
      batch_header: {
        payout_batch_id: 'BATCH-' + cuerpo.sender_batch_header.sender_batch_id,
        batch_status: payoutModo === 'processing' ? 'PROCESSING' : 'SUCCESS',
      },
      items: [{
        transaction_status: payoutModo === 'processing' ? 'PENDING' : 'SUCCESS',
        sender_item_id: cuerpo.items[0].sender_item_id,
      }],
    }, { status: 201 });
  }
  if (u.includes('/v1/payments/payouts/')) {
    return Response.json({
      batch_header: { payout_batch_id: u.split('/').pop(), batch_status: 'SUCCESS' },
      items: [{ transaction_status: 'SUCCESS' }],
    });
  }
  throw new Error('fetch no mockeado: ' + u);
};

const DB = dbReal();
const envBase = {
  DB,
  BRAKVO_ADMIN_SECRETO: 'secreto-de-prueba',
  PAYPAL_RECEPTOR: 'shaseytheproducer@gmail.com', // Cloud, no se toca
  PAYPAL_RECEPTOR_TIENDA: 'isrrrawebsymuchomas@gmail.com', // Tienda: Business IRA Digital Services
  SITIO_URL: 'https://brakvo.pages.dev',
  API_URL: 'https://brakvo-cloud.shaseytheproducer.workers.dev',
};
const envSinCredenciales = { ...envBase };
const envConCredenciales = {
  ...envBase,
  PAYPAL_CLIENT_ID: 'client-id-mock',
  PAYPAL_SECRET: 'secret-mock',
  PAYPAL_ENV: 'sandbox',
};
const req = (ruta, opciones = {}) =>
  new Request('http://localhost' + ruta, {
    method: opciones.metodo || 'GET',
    headers: opciones.headers || {},
    body: opciones.cuerpoCrudo ?? (opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined),
  });
const admin = (ruta, opciones = {}, env = envConCredenciales) =>
  worker.fetch(req(ruta, { ...opciones, headers: { 'x-brakvo-admin': 'secreto-de-prueba', ...(opciones.headers || {}) } }), env);
const ipn = (campos) =>
  worker.fetch(req('/paypal/ipn', {
    metodo: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    cuerpoCrudo: new URLSearchParams(campos).toString(),
  }), envConCredenciales);

let pasaron = 0;
const ok = (nombre) => console.log('✓', nombre) || pasaron++;

// Reparto neto: ejemplo $10 -> fee est $0.84, neto $9.16, $7.79 / $1.37
assert.equal(estimarFeeCentavos(1000), 84);
assert.deepEqual(calcularReparto(1000, 84), {
  bruto_centavos: 1000, fee_centavos: 84, neto_centavos: 916,
  creador_centavos: 779, brakvo_centavos: 137,
});
ok('reparto 85/15 del neto: $10 -> fee $0.84, neto $9.16, creador $7.79, Brakvo $1.37');

// Catálogo servidor: 3 productos $10/$15/$25 ordenados
let r = await worker.fetch(req('/tienda/productos'), envConCredenciales);
let j = await r.json();
assert.equal(r.status, 200);
assert.deepEqual(j.productos.map((p) => [p.id, p.precio]), [
  ['pack-ejemplos-librerias', 10],
  ['pack-juegos-3d', 15],
  ['todo-creador-brakvo', 25],
]);
assert.match(j.reparto, /no aprobó Payouts en este momento/);
assert.match(j.reparto, /hoy el pago no es automático/);
assert.match(j.reparto, /día 1 y 15/);
ok('catálogo tienda: 3 packs oficiales con precio de servidor y términos Payouts/rondas');

// Orden: producto inválido 404; precio del cliente ignorado
r = await worker.fetch(req('/tienda/ordenes', { metodo: 'POST', cuerpo: { producto: 'inventado' } }), envConCredenciales);
assert.equal(r.status, 404);
r = await worker.fetch(req('/tienda/ordenes', {
  metodo: 'POST',
  cuerpo: { producto: 'pack-ejemplos-librerias', precio: 0.01, monto: 1, email: 'Cliente@Ejemplo.com' },
}), envConCredenciales);
j = await r.json();
assert.equal(r.status, 200);
assert.equal(j.monto, 10, 'el precio lo pone el servidor');
assert.match(j.orden, /^tie_[0-9a-f]{24}$/);
const pagoUrl = new URL(j.pago_url);
assert.equal(pagoUrl.searchParams.get('amount'), '10.00');
assert.equal(pagoUrl.searchParams.get('business'), 'isrrrawebsymuchomas@gmail.com', 'tienda cobra en IRA Digital Services, no en el receptor Cloud');
assert.equal(pagoUrl.searchParams.get('custom'), j.orden);
assert.match(j.estado_url, /gracias\.html\?tienda=1&orden=tie_/);
const orden = j.orden;
const token = new URL(j.estado_url).searchParams.get('token');
ok('orden tienda creada con precio servidor; custom tie_ para el IPN');

// Pendiente: estado sin descarga, descargar 403, token malo 404
r = await worker.fetch(req(`/tienda/ordenes/${orden}?token=${token}`), envConCredenciales);
j = await r.json();
assert.equal(j.estado, 'pendiente');
assert.equal(j.descarga_url, undefined);
r = await worker.fetch(req(`/tienda/ordenes/${orden}/descargar?token=${token}`), envConCredenciales);
assert.equal(r.status, 403);
r = await worker.fetch(req(`/tienda/ordenes/${orden}/descargar?token=${'0'.repeat(48)}`), envConCredenciales);
assert.equal(r.status, 404);
r = await worker.fetch(req(`/tienda/ordenes/${orden}/descargar`), envConCredenciales);
assert.equal(r.status, 400);
ok('entrega protegida: pendiente 403, sin token 400, token malo 404');

const ipnBase = {
  receiver_email: 'isrrrawebsymuchomas@gmail.com',
  mc_gross: '10.00',
  mc_fee: '0.84',
  mc_currency: 'USD',
  payment_status: 'Completed',
  custom: orden,
  txn_id: 'TXN-TIENDA-1',
  payer_email: 'cliente@ejemplo.com',
};

// IPN falso y monto malo no pagan
ipnVerificado = false;
r = await ipn(ipnBase);
assert.equal(r.status, 400);
ipnVerificado = true;
r = await ipn({ ...ipnBase, mc_gross: '0.01', txn_id: 'TXN-TIENDA-MAL' });
assert.equal(r.status, 200);
r = await worker.fetch(req(`/tienda/ordenes/${orden}?token=${token}`), envConCredenciales);
j = await r.json();
assert.equal(j.estado, 'pendiente');
ok('IPN tienda falso/monto malo rechazado, sigue pendiente');

// IPN con el receptor viejo (Cloud/Shasey) se rechaza en tienda
r = await ipn({ ...ipnBase, receiver_email: 'shaseytheproducer@gmail.com', txn_id: 'TXN-TIENDA-RECEPTOR-VIEJO' });
assert.equal(r.status, 200);
r = await worker.fetch(req(`/tienda/ordenes/${orden}?token=${token}`), envConCredenciales);
j = await r.json();
assert.equal(j.estado, 'pendiente', 'receptor viejo no paga la orden de tienda');
ok('IPN tienda con receptor viejo de Cloud rechazado; solo IRA Digital Services paga');

// IPN válido con mc_fee real: paga, ledger propio 779/137, descarga ZIP real
r = await ipn(ipnBase);
assert.equal(r.status, 200);
r = await worker.fetch(req(`/tienda/ordenes/${orden}?token=${token}`), envConCredenciales);
j = await r.json();
assert.equal(j.estado, 'pagada');
assert.equal(j.producto_nombre, 'Pack Ejemplos y Librerías');
assert.deepEqual(
  [j.reparto.bruto, j.reparto.comision_paypal, j.reparto.neto, j.reparto.creador_85, j.reparto.brakvo_15],
  [10, 0.84, 9.16, 7.79, 1.37],
);
assert.equal(j.reparto.comision_estimada, false);
assert.equal(j.reparto.producto_oficial, true);
assert.equal(j.receptor_tienda, 'isrrrawebsymuchomas@gmail.com');
assert.match(j.metodo_pago, /IRA Digital Services/);
const venta = DB.sqlite.prepare('SELECT * FROM tienda_ventas WHERE orden_id = ?').get(orden);
assert.equal(venta.estado_pago_creador, 'propio');
assert.equal(venta.creador_centavos, 779);
assert.equal(venta.brakvo_centavos, 137);
r = await worker.fetch(req(`/tienda/ordenes/${orden}/descargar?token=${token}`), envConCredenciales);
assert.equal(r.status, 200);
assert.match(r.headers.get('content-type'), /application\/zip/);
assert.match(r.headers.get('content-disposition'), /brakvo-pack-ejemplos-librerias\.zip/);
const zipTexto = Buffer.from(await r.arrayBuffer()).toString('latin1');
assert.ok(zipTexto.startsWith('PK'), 'no es ZIP');
for (const nombre of ['LEEME.md', 'GUIA-LIBRERIAS.md', 'LICENSE.txt', 'ejemplos/09-tienda-dinero.brakvo', 'ejemplos/10-estadistica.brakvo', 'ejemplos/11-colores-mini-juego.brakvo']) {
  assert.ok(zipTexto.includes(nombre), 'falta en ZIP: ' + nombre);
}
assert.match(zipTexto, /usar "dinero"/);
assert.match(zipTexto, /Israel Requena Arzuaga/);
ok('IPN válido paga; ledger 85/15 neto; ZIP ejemplos real descargable solo pagada+token');

// Duplicado no duplica venta; segundo pago ignorado
r = await ipn(ipnBase);
assert.equal(r.status, 200);
r = await ipn({ ...ipnBase, txn_id: 'TXN-TIENDA-SEGUNDO' });
assert.equal(r.status, 200);
assert.equal(DB.sqlite.prepare('SELECT COUNT(*) AS n FROM tienda_ventas WHERE orden_id = ?').get(orden).n, 1);
ok('IPN tienda duplicado idempotente: una venta por orden');

// Todo Creador: ZIP con ambos packs + manual PDF; fee estimado sin mc_fee
r = await worker.fetch(req('/tienda/ordenes', { metodo: 'POST', cuerpo: { producto: 'todo-creador-brakvo' } }), envConCredenciales);
j = await r.json();
const ordenTodo = j.orden;
const tokenTodo = new URL(j.estado_url).searchParams.get('token');
assert.equal(j.monto, 25);
r = await ipn({ ...ipnBase, custom: ordenTodo, mc_gross: '25.00', mc_fee: '', txn_id: 'TXN-TIENDA-TODO' });
assert.equal(r.status, 200);
const ventaTodo = DB.sqlite.prepare('SELECT * FROM tienda_ventas WHERE orden_id = ?').get(ordenTodo);
assert.equal(ventaTodo.fee_estimado, 1);
assert.equal(ventaTodo.fee_centavos, estimarFeeCentavos(2500));
r = await worker.fetch(req(`/tienda/ordenes/${ordenTodo}/descargar?token=${tokenTodo}`), envConCredenciales);
const zipTodo = Buffer.from(await r.arrayBuffer()).toString('latin1');
for (const nombre of ['juegos-3d/juego-3d.html', 'juegos-3d/motor-juegos.js', 'ejemplos-librerias/ejemplos/09-tienda-dinero.brakvo', 'manual-brakvo.pdf']) {
  assert.ok(zipTodo.includes(nombre), 'falta en ZIP todo: ' + nombre);
}
assert.ok(zipTodo.includes('%PDF-1.4'), 'manual PDF dentro del ZIP');
ok('Todo Creador $25: ambos packs + manual PDF; fee estimado marcado si IPN no trae mc_fee');

// Solicitud de creador: inválida, sin términos, honeypot, válida
const solBase = {
  producto_nombre: 'Carreras del Malecón 3D',
  creador_nombre: 'María de Ponce',
  email_paypal: 'maria@ejemplo.com',
  precio: 10,
  descripcion: 'Juego 3D de carreras hecho en Brakvo, se entrega como ZIP con guía.',
  enlace: 'https://brakvo.pages.dev/juegos.html',
  acepta_terminos: true,
};
r = await worker.fetch(req('/tienda/solicitudes', { metodo: 'POST', cuerpo: { ...solBase, email_paypal: 'mal' } }), envConCredenciales);
assert.equal(r.status, 400);
r = await worker.fetch(req('/tienda/solicitudes', { metodo: 'POST', cuerpo: { ...solBase, acepta_terminos: false } }), envConCredenciales);
assert.equal(r.status, 400);
r = await worker.fetch(req('/tienda/solicitudes', { metodo: 'POST', cuerpo: { ...solBase, precio: 9999 } }), envConCredenciales);
assert.equal(r.status, 400);
const antesSol = DB.sqlite.prepare('SELECT COUNT(*) AS n FROM tienda_solicitudes').get().n;
r = await worker.fetch(req('/tienda/solicitudes', { metodo: 'POST', cuerpo: { ...solBase, sitio_web: 'spam' } }), envConCredenciales);
assert.equal(r.status, 200);
assert.equal(DB.sqlite.prepare('SELECT COUNT(*) AS n FROM tienda_solicitudes').get().n, antesSol, 'honeypot no guarda');
r = await worker.fetch(req('/tienda/solicitudes', { metodo: 'POST', cuerpo: solBase }), envConCredenciales);
j = await r.json();
assert.equal(r.status, 200);
assert.equal(j.estado, 'pendiente_revision');
assert.match(j.aviso, /no aprobó Payouts en este momento/);
assert.match(j.aviso, /hoy no es automático/);
assert.match(j.aviso, /día 1 y 15/);
const solId = j.solicitud;
ok('solicitud creador: validación, términos, honeypot anti-spam y aviso Payouts/rondas');

// Admin protegido; ventas/solicitudes; aprobar solicitud
r = await worker.fetch(req('/admin/tienda/ventas'), envConCredenciales);
assert.equal(r.status, 401);
r = await admin('/admin/tienda/ventas');
j = await r.json();
assert.equal(j.ok, true);
assert.ok(j.ventas.length >= 2);
assert.ok(j.totales_usd.bruto >= 35);
r = await admin('/admin/tienda/solicitudes');
j = await r.json();
assert.equal(j.solicitudes[0].id, solId);
assert.equal(j.solicitudes[0].estado, 'pendiente');
r = await admin('/admin/tienda/solicitud-estado', { metodo: 'POST', cuerpo: { id: solId, estado: 'aprobada' } });
j = await r.json();
assert.equal(j.solicitud.estado, 'aprobada');
ok('admin tienda protegido: ventas, ledger, solicitudes y aprobación');

// --- Payouts automático al llegar a $20 ---
function ventaPendiente(email, centavos, sufijo) {
  const id = 'ven_test_' + sufijo;
  DB.sqlite.prepare(
    `INSERT INTO tienda_ventas (id, orden_id, producto_id, bruto_centavos, fee_centavos, fee_estimado, neto_centavos, creador_centavos, brakvo_centavos, creador_nombre, creador_email, estado_pago_creador, creado)
     VALUES (?, ?, 'producto-creador', ?, 0, 0, ?, ?, 0, 'Creadora Prueba', ?, 'pendiente', '2026-12-25T00:00:00.000Z')`,
  ).run(id, 'tie_test_' + sufijo, centavos, centavos, centavos, email);
  return id;
}

// Balance $19.99 no paga
ventaPendiente('creadora@ejemplo.com', 1999, 'a1');
llamadasPayouts = [];
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
j = await r.json();
assert.equal(j.resumen.creados, 0);
assert.equal(llamadasPayouts.length, 0);
assert.equal(DB.sqlite.prepare("SELECT COUNT(*) AS n FROM tienda_payouts WHERE creador_email='creadora@ejemplo.com'").get().n, 0);
ok('Payouts: balance $19.99 no paga nada');

// Balance $20.00 exacto crea UN solo payout y marca pagado
ventaPendiente('creadora@ejemplo.com', 1, 'a2');
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
j = await r.json();
assert.equal(j.resumen.creados, 1);
assert.equal(j.resumen.completados, 1);
assert.equal(llamadasPayouts.length, 1);
const batch = llamadasPayouts[0];
assert.match(batch.sender_batch_header.sender_batch_id, /^brakvo-payout-[0-9a-f]{24}$/);
assert.equal(batch.items[0].receiver, 'creadora@ejemplo.com');
assert.equal(batch.items[0].amount.value, '20.00');
assert.equal(batch.items[0].amount.currency, 'USD');
assert.equal(batch.items[0].sender_item_id, batch.sender_batch_header.sender_batch_id);
const payout1 = DB.sqlite.prepare("SELECT * FROM tienda_payouts WHERE creador_email='creadora@ejemplo.com'").get();
assert.equal(payout1.estado, 'completado');
assert.ok(payout1.completado_en);
assert.equal(DB.sqlite.prepare("SELECT COUNT(*) AS n FROM tienda_ventas WHERE creador_email='creadora@ejemplo.com' AND estado_pago_creador='pagado' AND pagado_creador_en IS NOT NULL").get().n, 2);
ok('Payouts: $20.00 exacto crea un payout idempotente y ledger queda pagado con fecha');

// Reintento no duplica
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
j = await r.json();
assert.equal(j.resumen.creados, 0);
assert.equal(llamadasPayouts.length, 1, 'segunda corrida no envía otro payout');
assert.equal(DB.sqlite.prepare("SELECT COUNT(*) AS n FROM tienda_payouts WHERE creador_email='creadora@ejemplo.com'").get().n, 1);
ok('Payouts: reintento/cron repetido no duplica el pago');

// Fallo transitorio queda reintentable y el reintento reusa sender_batch_id
ventaPendiente('otro@ejemplo.com', 2500, 'b1');
payoutModo = 'http500';
llamadasPayouts = [];
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
j = await r.json();
assert.equal(j.resumen.creados, 1);
let payout2 = DB.sqlite.prepare("SELECT * FROM tienda_payouts WHERE creador_email='otro@ejemplo.com'").get();
assert.equal(payout2.estado, 'reintentable');
assert.equal(DB.sqlite.prepare("SELECT estado_pago_creador FROM tienda_ventas WHERE id='ven_test_b1'").get().estado_pago_creador, 'en_cola');
const batchIdFallo = llamadasPayouts[0].sender_batch_header.sender_batch_id;
payoutModo = 'success';
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
j = await r.json();
payout2 = DB.sqlite.prepare("SELECT * FROM tienda_payouts WHERE creador_email='otro@ejemplo.com'").get();
assert.equal(payout2.estado, 'completado');
assert.equal(llamadasPayouts.length, 2);
assert.equal(llamadasPayouts[1].sender_batch_header.sender_batch_id, batchIdFallo, 'mismo sender_batch_id al reintentar');
assert.equal(DB.sqlite.prepare("SELECT COUNT(*) AS n FROM tienda_payouts WHERE creador_email='otro@ejemplo.com'").get().n, 1);
ok('Payouts: fallo 500 queda reintentable; reintento con mismo sender_batch_id paga una vez');

// Sin credenciales queda en cola automática con alerta, nunca pagado
ventaPendiente('sincred@ejemplo.com', 3000, 'c1');
llamadasPayouts = [];
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} }, envSinCredenciales);
j = await r.json();
assert.equal(j.resumen.credenciales_configuradas, false);
assert.equal(j.resumen.creados, 1);
assert.match(j.resumen.alerta, /en cola automática/);
assert.equal(llamadasPayouts.length, 0, 'sin credenciales no se llama a PayPal');
let payout3 = DB.sqlite.prepare("SELECT * FROM tienda_payouts WHERE creador_email='sincred@ejemplo.com'").get();
assert.equal(payout3.estado, 'en_cola');
assert.match(payout3.ultimo_error, /sin_credenciales/);
assert.equal(DB.sqlite.prepare("SELECT estado_pago_creador FROM tienda_ventas WHERE id='ven_test_c1'").get().estado_pago_creador, 'en_cola');
r = await admin('/admin/tienda/payouts', {}, envSinCredenciales);
j = await r.json();
assert.equal(j.payouts_automaticos.credenciales_configuradas, false);
assert.match(j.payouts_automaticos.alerta, /NO está activado/);
assert.match(j.payouts_automaticos.alerta, /developer\.paypal\.com/);
ok('Payouts sin credenciales: en cola automática + alerta admin, sin fingir pago');

// Al poner credenciales, la cola sale sola con el mismo payout
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} }, envConCredenciales);
j = await r.json();
payout3 = DB.sqlite.prepare("SELECT * FROM tienda_payouts WHERE creador_email='sincred@ejemplo.com'").get();
assert.equal(payout3.estado, 'completado');
assert.equal(llamadasPayouts.length, 1);
assert.equal(llamadasPayouts[0].items[0].amount.value, '30.00');
ok('Payouts: al activar credenciales la cola se paga sola, un solo batch');

// Permiso denegado (Payouts no aprobado) también queda en cola, no pagado
ventaPendiente('permiso@ejemplo.com', 2100, 'd1');
payoutModo = 'permiso';
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
payoutModo = 'success';
const payout4 = DB.sqlite.prepare("SELECT * FROM tienda_payouts WHERE creador_email='permiso@ejemplo.com'").get();
assert.equal(payout4.estado, 'en_cola');
assert.match(payout4.ultimo_error, /payouts_no_aprobado_o_sin_permiso/);
assert.equal(DB.sqlite.prepare("SELECT estado_pago_creador FROM tienda_ventas WHERE id='ven_test_d1'").get().estado_pago_creador, 'en_cola');
// Pago manual en ronda cancela el payout en cola: no hay doble pago después
llamadasPayouts = [];
r = await admin('/admin/tienda/pagar-creador', { metodo: 'POST', cuerpo: { creador_email: 'permiso@ejemplo.com' } });
j = await r.json();
assert.equal(j.ventas_marcadas, 1);
assert.equal(j.total_pagado_usd, 21);
assert.equal(DB.sqlite.prepare("SELECT estado FROM tienda_payouts WHERE creador_email='permiso@ejemplo.com'").get().estado, 'cancelado_manual');
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
assert.equal(llamadasPayouts.length, 0, 'tras pago manual el automático no paga doble');
ok('Payouts no aprobado: en cola; pago manual en ronda cancela la cola sin doble pago');

// Reembolso revoca entrega y revierte ledger
r = await ipn({
  ...ipnBase,
  payment_status: 'Refunded',
  txn_id: 'TXN-TIENDA-REEMBOLSO',
  parent_txn_id: 'TXN-TIENDA-1',
  mc_gross: '-10.00',
  mc_fee: '-0.84',
});
assert.equal(r.status, 200);
r = await worker.fetch(req(`/tienda/ordenes/${orden}/descargar?token=${token}`), envConCredenciales);
assert.equal(r.status, 403, 'reembolso revoca la descarga');
assert.equal(DB.sqlite.prepare('SELECT estado_pago_creador FROM tienda_ventas WHERE orden_id = ?').get(orden).estado_pago_creador, 'revertido');
ok('reembolso tienda: descarga revocada y reparto revertido en ledger');

console.log(`\nTienda Brakvo + Payouts: ${pasaron} grupos de tests pasaron.`);
