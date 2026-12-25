// Tests Tienda Brakvo 85/15 + solicitudes de pago sin mínimo + Payouts: node cloud/test-tienda.mjs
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
assert.match(j.reparto, /Sin mínimo para cobrar/);
assert.match(j.reparto, /cantidad que desees hasta tu balance acumulado disponible/);
assert.match(j.reparto, /no aprobó Payouts en este momento/);
assert.doesNotMatch(j.reparto, /llegar a \$20|rondas/);
ok('catálogo tienda: 3 packs oficiales con precio de servidor y cobro sin mínimo');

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
  codigo_privado: 'maria-codigo-123',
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
assert.match(j.aviso, /no hay mínimo/);
assert.match(j.aviso, /cantidad que desees hasta tu balance acumulado disponible/);
assert.match(j.aviso, /no aprobó Payouts en este momento/);
const solId = j.solicitud;
const filaMaria = DB.sqlite.prepare('SELECT * FROM tienda_creadores WHERE email_paypal = ?').get('maria@ejemplo.com');
assert.ok(filaMaria, 'se creó la fila de creadora con código');
assert.notEqual(filaMaria.codigo_hash, 'maria-codigo-123', 'hash no es texto plano');
assert.ok(!JSON.stringify(filaMaria).includes('maria-codigo-123'), 'código en claro no queda en D1');
assert.ok(filaMaria.sal.length >= 32 && filaMaria.iteraciones >= 100000, 'sal aleatoria + PBKDF2');
assert.equal(filaMaria.debe_cambiar, 0);
// Segunda solicitud mismo email: código malo = genérico y no guarda; correcto asocia
const antesSol2 = DB.sqlite.prepare('SELECT COUNT(*) AS n FROM tienda_solicitudes').get().n;
r = await worker.fetch(req('/tienda/solicitudes', { metodo: 'POST', headers: { 'cf-connecting-ip': '10.0.0.51' }, cuerpo: { ...solBase, codigo_privado: 'codigo-malo-999' } }), envConCredenciales);
j = await r.json();
assert.equal(r.status, 401);
assert.match(j.error, /Email o código incorrecto/);
assert.equal(DB.sqlite.prepare('SELECT COUNT(*) AS n FROM tienda_solicitudes').get().n, antesSol2, 'código malo no guarda solicitud');
r = await worker.fetch(req('/tienda/solicitudes', { metodo: 'POST', headers: { 'cf-connecting-ip': '10.0.0.52' }, cuerpo: { ...solBase, producto_nombre: 'Otro juego de María' } }), envConCredenciales);
assert.equal(r.status, 200, 'mismo email con código correcto sí asocia');
r = await worker.fetch(req('/tienda/solicitudes', { metodo: 'POST', headers: { 'cf-connecting-ip': '10.0.0.53' }, cuerpo: { ...solBase, email_paypal: 'nueva@ejemplo.com', codigo_privado: 'corto' } }), envConCredenciales);
assert.equal(r.status, 400, 'código menor de 6 rechazado');
ok('solicitud creador: código privado creado como hash con sal; email existente exige código correcto');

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
assert.ok(j.solicitudes.some((x) => x.id === solId && x.estado === 'pendiente'));
r = await admin('/admin/tienda/solicitud-estado', { metodo: 'POST', cuerpo: { id: solId, estado: 'aprobada' } });
j = await r.json();
assert.equal(j.solicitud.estado, 'aprobada');
ok('admin tienda protegido: ventas, ledger, solicitudes y aprobación');

// --- Pedir mi pago: sin mínimo, cantidad deseada, reserva de balance ---
function ventaPendiente(email, centavos, sufijo) {
  const id = 'ven_test_' + sufijo;
  DB.sqlite.prepare(
    `INSERT INTO tienda_ventas (id, orden_id, producto_id, bruto_centavos, fee_centavos, fee_estimado, neto_centavos, creador_centavos, brakvo_centavos, creador_nombre, creador_email, estado_pago_creador, creado)
     VALUES (?, ?, 'producto-creador', ?, 0, 0, ?, ?, 0, 'Creadora Prueba', ?, 'pendiente', '2026-12-25T00:00:00.000Z')`,
  ).run(id, 'tie_test_' + sufijo, centavos, centavos, centavos, email);
  return id;
}
const CODIGO_PRUEBA = 'codigo-prueba-123';
async function sembrarCodigo(email, codigo = CODIGO_PRUEBA) {
  const sal = 'ab'.repeat(16);
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(codigo), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(sal.match(/.{2}/g).map((h) => parseInt(h, 16))), iterations: 100000 },
    material, 256,
  );
  const hash = [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
  DB.sqlite.prepare(
    'INSERT INTO tienda_creadores (email_paypal, codigo_hash, sal, iteraciones, debe_cambiar, creado, actualizado) VALUES (?, ?, ?, 100000, 0, ?, ?) ON CONFLICT(email_paypal) DO UPDATE SET codigo_hash = excluded.codigo_hash, sal = excluded.sal, debe_cambiar = 0',
  ).run(email.toLowerCase(), hash, sal, '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z');
}
for (const e of ['pagadora@ejemplo.com', 'solo@ejemplo.com', 'fallo@ejemplo.com', 'sincred@ejemplo.com', 'permiso@ejemplo.com', 'reembolso@ejemplo.com', 'limite@ejemplo.com', 'cambio@ejemplo.com']) {
  await sembrarCodigo(e);
}
let ipPago = 100;
const pedirPago = (cuerpo, env = envConCredenciales, ip = null) =>
  worker.fetch(req('/tienda/solicitudes-pago', {
    metodo: 'POST',
    headers: { 'cf-connecting-ip': ip || ('10.1.0.' + (++ipPago)) },
    cuerpo: { codigo_privado: CODIGO_PRUEBA, ...cuerpo },
  }), env);

// Sin código / código malo / email sin código: genérico, sin balance
r = await pedirPago({ email_paypal: 'nadie@ejemplo.com', cantidad: 5, codigo_privado: '' });
j = await r.json();
assert.equal(r.status, 401);
assert.match(j.error, /Email o código incorrecto/);
assert.equal(j.balance_disponible_usd, undefined, 'sin código no se revela balance');
assert.equal(j.maximo_disponible_usd, undefined);
r = await pedirPago({ email_paypal: 'pagadora@ejemplo.com', cantidad: 5, codigo_privado: 'codigo-malo-999' });
j = await r.json();
assert.equal(r.status, 401);
assert.match(j.error, /Email o código incorrecto/);
assert.equal(j.balance_disponible_usd, undefined, 'código malo no revela balance aunque el email exista');
// Con código correcto pero sin balance: rechazado con máximo $0
await sembrarCodigo('nadie@ejemplo.com');
r = await pedirPago({ email_paypal: 'nadie@ejemplo.com', cantidad: 5 });
j = await r.json();
assert.equal(r.status, 409);
assert.equal(j.balance_disponible_usd, 0);
assert.match(j.error, /todavía no tiene balance disponible/);
r = await pedirPago({ email_paypal: 'mal', cantidad: 5 });
assert.equal(r.status, 400);
r = await pedirPago({ email_paypal: 'nadie@ejemplo.com', cantidad: 0 });
assert.equal(r.status, 400);
assert.match((await r.json()).error, /No hay mínimo/);
ok('pedir pago exige código: sin código/malo genérico sin balance; correcto sin balance 409');

// Parcial válido reserva; pedir más que lo disponible tras reserva, no
ventaPendiente('pagadora@ejemplo.com', 1234, 'p1'); // balance $12.34
r = await pedirPago({ email_paypal: 'Pagadora@Ejemplo.com', cantidad: 5, nota: 'una parte' });
j = await r.json();
assert.equal(r.status, 200);
assert.equal(j.estado, 'pendiente');
assert.equal(j.cantidad_usd, 5);
assert.equal(j.balance_restante_disponible_usd, 7.34);
const pagoParcial1 = j.solicitud;
r = await pedirPago({ email_paypal: 'pagadora@ejemplo.com', cantidad: 8 });
j = await r.json();
assert.equal(r.status, 409);
assert.equal(j.maximo_disponible_usd, 7.34);
assert.match(j.error, /Tu balance disponible es \$7\.34/);
r = await pedirPago({ email_paypal: 'pagadora@ejemplo.com', cantidad: 7.34 });
j = await r.json();
assert.equal(r.status, 200);
assert.equal(j.balance_restante_disponible_usd, 0);
const pagoParcial2 = j.solicitud;
// Doble solicitud del mismo dinero: ya todo reservado
r = await pedirPago({ email_paypal: 'pagadora@ejemplo.com', cantidad: 0.01 });
assert.equal(r.status, 409);
assert.equal((await r.json()).balance_disponible_usd, 0);
ok('pedir parcial reserva balance; más que disponible y doble pedido rechazados');

// Admin protegido; listar; marcar pagada consume; repetir 409; rechazar libera
r = await worker.fetch(req('/admin/tienda/solicitudes-pago'), envConCredenciales);
assert.equal(r.status, 401);
r = await admin('/admin/tienda/solicitudes-pago');
j = await r.json();
assert.equal(j.ok, true);
assert.ok(j.solicitudes_pago.some((x) => x.id === pagoParcial1 && x.cantidad_usd === 5));
r = await admin('/admin/tienda/solicitudes-pago/estado', { metodo: 'POST', cuerpo: { id: pagoParcial1, estado: 'pagada' } });
j = await r.json();
assert.equal(j.solicitud.estado, 'pagada');
assert.ok(j.solicitud.pagado_en);
assert.equal(j.balance_restante_disponible_usd, 0, 'la otra reserva sigue apartada');
r = await admin('/admin/tienda/solicitudes-pago/estado', { metodo: 'POST', cuerpo: { id: pagoParcial1, estado: 'pagada' } });
assert.equal(r.status, 409);
r = await admin('/admin/tienda/solicitudes-pago/estado', { metodo: 'POST', cuerpo: { id: pagoParcial2, estado: 'rechazada' } });
j = await r.json();
assert.equal(j.solicitud.estado, 'rechazada');
assert.equal(j.balance_restante_disponible_usd, 7.34, 'rechazar libera la reserva');
ok('admin solicitudes-pago: 401 sin secreto, pagada consume, rechazada libera');

// Balance solo NO crea payout: hace falta que el creador pida su pago
ventaPendiente('solo@ejemplo.com', 5000, 's1');
llamadasPayouts = [];
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
j = await r.json();
assert.equal(llamadasPayouts.length, 0);
assert.equal(DB.sqlite.prepare("SELECT COUNT(*) AS n FROM tienda_payouts WHERE creador_email='solo@ejemplo.com'").get().n, 0);
ok('sin solicitud del creador no hay payout, aunque el balance sea grande');

// Con Payouts aprobado (mock), la solicitud pedida se procesa por su cantidad exacta
r = await pedirPago({ email_paypal: 'pagadora@ejemplo.com', cantidad: 7.34 });
j = await r.json();
const pagoAuto = j.solicitud;
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
j = await r.json();
assert.equal(j.resumen.creados, 1);
assert.equal(j.resumen.completados, 1);
assert.equal(llamadasPayouts.length, 1);
assert.equal(llamadasPayouts[0].items[0].receiver, 'pagadora@ejemplo.com');
assert.equal(llamadasPayouts[0].items[0].amount.value, '7.34');
assert.match(llamadasPayouts[0].sender_batch_header.sender_batch_id, /^brakvo-payout-[0-9a-f]{24}$/);
assert.equal(DB.sqlite.prepare('SELECT estado FROM tienda_pagos_solicitudes WHERE id = ?').get(pagoAuto).estado, 'pagada');
// Pago parcial: la venta no se marca pagada en bloque; balance queda en $0
assert.equal(DB.sqlite.prepare("SELECT estado_pago_creador FROM tienda_ventas WHERE id='ven_test_p1'").get().estado_pago_creador, 'pendiente');
r = await pedirPago({ email_paypal: 'pagadora@ejemplo.com', cantidad: 0.01 });
assert.equal(r.status, 409, 'pagos parciales consumieron todo el balance');
ok('Payouts procesa la solicitud por la cantidad pedida ($7.34, sin mínimo)');

// Fallo transitorio: solicitud sigue pendiente/reservada; reintento mismo batch
ventaPendiente('fallo@ejemplo.com', 2500, 'f1');
r = await pedirPago({ email_paypal: 'fallo@ejemplo.com', cantidad: 10 });
const pagoFallo = (await r.json()).solicitud;
payoutModo = 'http500';
llamadasPayouts = [];
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
assert.equal(DB.sqlite.prepare('SELECT estado FROM tienda_pagos_solicitudes WHERE id = ?').get(pagoFallo).estado, 'pendiente');
const batchFallo = llamadasPayouts[0].sender_batch_header.sender_batch_id;
payoutModo = 'success';
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
assert.equal(DB.sqlite.prepare('SELECT estado FROM tienda_pagos_solicitudes WHERE id = ?').get(pagoFallo).estado, 'pagada');
assert.equal(llamadasPayouts.length, 2);
assert.equal(llamadasPayouts[1].sender_batch_header.sender_batch_id, batchFallo);
assert.equal(DB.sqlite.prepare("SELECT COUNT(*) AS n FROM tienda_payouts WHERE creador_email='fallo@ejemplo.com'").get().n, 1);
ok('Payouts fallo 500: reserva intacta; reintento con mismo sender_batch_id paga una vez');

// Sin credenciales: solicitud pendiente para pago manual, nunca pagada sola
ventaPendiente('sincred@ejemplo.com', 3000, 'c1');
r = await pedirPago({ email_paypal: 'sincred@ejemplo.com', cantidad: 12.5 }, envSinCredenciales);
const pagoSinCred = (await r.json()).solicitud;
llamadasPayouts = [];
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} }, envSinCredenciales);
j = await r.json();
assert.equal(j.resumen.credenciales_configuradas, false);
assert.equal(j.resumen.solicitudes_pendientes, 1);
assert.match(j.resumen.alerta, /Págalas manual/);
assert.equal(llamadasPayouts.length, 0);
assert.equal(DB.sqlite.prepare('SELECT estado FROM tienda_pagos_solicitudes WHERE id = ?').get(pagoSinCred).estado, 'pendiente');
r = await admin('/admin/tienda/payouts', {}, envSinCredenciales);
j = await r.json();
assert.equal(j.payouts_automaticos.minimo_usd, null);
assert.match(j.payouts_automaticos.politica, /Sin mínimo/);
assert.match(j.payouts_automaticos.alerta, /NO está activado/);
ok('sin credenciales Payouts: solicitud pendiente manual con alerta, sin fingir pago');

// Al activar credenciales, la solicitud pendiente sale sola por su cantidad
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} }, envConCredenciales);
assert.equal(DB.sqlite.prepare('SELECT estado FROM tienda_pagos_solicitudes WHERE id = ?').get(pagoSinCred).estado, 'pagada');
assert.equal(llamadasPayouts.length, 1);
assert.equal(llamadasPayouts[0].items[0].amount.value, '12.50');
ok('al activar Payouts, la solicitud pendiente se procesa sola');

// Permiso denegado: queda pendiente; admin paga manual y cancela el payout
ventaPendiente('permiso@ejemplo.com', 2100, 'd1');
r = await pedirPago({ email_paypal: 'permiso@ejemplo.com', cantidad: 9.99 });
const pagoPermiso = (await r.json()).solicitud;
payoutModo = 'permiso';
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
payoutModo = 'success';
assert.equal(DB.sqlite.prepare('SELECT estado FROM tienda_pagos_solicitudes WHERE id = ?').get(pagoPermiso).estado, 'pendiente');
const payoutPermiso = DB.sqlite.prepare("SELECT * FROM tienda_payouts WHERE creador_email='permiso@ejemplo.com'").get();
assert.equal(payoutPermiso.estado, 'en_cola');
assert.match(payoutPermiso.ultimo_error, /payouts_no_aprobado_o_sin_permiso/);
llamadasPayouts = [];
r = await admin('/admin/tienda/solicitudes-pago/estado', { metodo: 'POST', cuerpo: { id: pagoPermiso, estado: 'pagada' } });
j = await r.json();
assert.equal(j.solicitud.estado, 'pagada');
assert.equal(j.balance_restante_disponible_usd, 11.01);
assert.equal(DB.sqlite.prepare("SELECT estado FROM tienda_payouts WHERE creador_email='permiso@ejemplo.com'").get().estado, 'cancelado_manual');
r = await admin('/admin/tienda/payouts/procesar', { metodo: 'POST', cuerpo: {} });
assert.equal(llamadasPayouts.length, 0, 'tras pago manual el automático no paga doble');
ok('Payouts no aprobado: pendiente; pago manual admin cancela payout sin doble pago');

// Reembolso de una venta que respaldaba una reserva: la solicitud se ajusta
DB.sqlite.prepare(
  `INSERT INTO tienda_ordenes (id, token_hash, producto_id, email, monto_centavos, moneda, estado, txn_id, creado, pagado_en)
   VALUES ('tie_aaaaaaaaaaaaaaaaaaa00001', 'hash', 'producto-creador', '', 500, 'USD', 'pagada', 'TXN-REF-CREADOR', '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')`,
).run();
DB.sqlite.prepare(
  `INSERT INTO tienda_ventas (id, orden_id, producto_id, bruto_centavos, fee_centavos, fee_estimado, neto_centavos, creador_centavos, brakvo_centavos, creador_nombre, creador_email, estado_pago_creador, creado)
   VALUES ('ven_test_r1', 'tie_aaaaaaaaaaaaaaaaaaa00001', 'producto-creador', 500, 0, 0, 500, 300, 200, 'Reembolso', 'reembolso@ejemplo.com', 'pendiente', '2026-12-25T00:00:00.000Z')`,
).run();
ventaPendiente('reembolso@ejemplo.com', 479, 'r2'); // balance total $7.79
r = await pedirPago({ email_paypal: 'reembolso@ejemplo.com', cantidad: 7 });
const pagoReembolso = (await r.json()).solicitud;
r = await ipn({
  receiver_email: 'isrrrawebsymuchomas@gmail.com',
  mc_gross: '-5.00', mc_fee: '0.00', mc_currency: 'USD',
  payment_status: 'Refunded', custom: 'tie_aaaaaaaaaaaaaaaaaaa00001',
  txn_id: 'TXN-REF-CREADOR-DEV', parent_txn_id: 'TXN-REF-CREADOR',
});
assert.equal(r.status, 200);
const solicitudAjustada = DB.sqlite.prepare('SELECT * FROM tienda_pagos_solicitudes WHERE id = ?').get(pagoReembolso);
assert.equal(solicitudAjustada.monto_centavos, 400, 'reserva baja de $7.00 a $4.00 tras reembolso de $3.00');
assert.equal(solicitudAjustada.estado, 'pendiente');
r = await pedirPago({ email_paypal: 'reembolso@ejemplo.com', cantidad: 0.8 });
assert.equal(r.status, 409);
assert.equal((await r.json()).balance_disponible_usd, 0.79);
ok('reembolso ajusta la reserva pendiente y el balance disponible cuadra');

// Rate-limit de fallos de código: 10 malos y el 11, aun correcto, espera
ventaPendiente('limite@ejemplo.com', 2000, 'l1');
for (let i = 0; i < 10; i++) {
  r = await pedirPago({ email_paypal: 'limite@ejemplo.com', cantidad: 1, codigo_privado: 'malo-' + i }, envConCredenciales, '10.9.9.9');
  assert.equal(r.status, 401);
  assert.equal((await r.json()).balance_disponible_usd, undefined);
}
r = await pedirPago({ email_paypal: 'limite@ejemplo.com', cantidad: 1 }, envConCredenciales, '10.9.9.9');
assert.equal(r.status, 429, 'tras 10 fallos por IP+email se bloquea una hora');
r = await pedirPago({ email_paypal: 'limite@ejemplo.com', cantidad: 1 }, envConCredenciales, '10.9.9.10');
assert.equal(r.status, 200, 'otra IP con código correcto sí puede pedir');
ok('rate-limit código: 10 fallos/hora por IP+email; sin revelar balance');

// Cambiar código + reseteo admin con temporal de un solo uso para cambiar
ventaPendiente('cambio@ejemplo.com', 2000, 'k1');
const cambiarCodigo = (cuerpo, ip) => worker.fetch(req('/tienda/creadores/cambiar-codigo', {
  metodo: 'POST', headers: { 'cf-connecting-ip': ip }, cuerpo,
}), envConCredenciales);
r = await cambiarCodigo({ email_paypal: 'cambio@ejemplo.com', codigo_actual: 'malo-123456', codigo_nuevo: 'nuevo-codigo-456' }, '10.8.0.1');
assert.equal(r.status, 401);
assert.match((await r.json()).error, /Email o código incorrecto/);
r = await cambiarCodigo({ email_paypal: 'cambio@ejemplo.com', codigo_actual: CODIGO_PRUEBA, codigo_nuevo: 'nuevo-codigo-456' }, '10.8.0.2');
assert.equal(r.status, 200);
r = await pedirPago({ email_paypal: 'cambio@ejemplo.com', cantidad: 1, codigo_privado: CODIGO_PRUEBA });
assert.equal(r.status, 401, 'código viejo ya no funciona tras cambiar');
r = await pedirPago({ email_paypal: 'cambio@ejemplo.com', cantidad: 3, codigo_privado: 'nuevo-codigo-456' });
assert.equal(r.status, 200, 'código nuevo sí pide pago');
// Admin sin secreto no resetea ni lista; con secreto temporal una vez
r = await worker.fetch(req('/admin/tienda/creadores/resetear-codigo', { metodo: 'POST', cuerpo: { email_paypal: 'cambio@ejemplo.com' } }), envConCredenciales);
assert.equal(r.status, 401);
r = await worker.fetch(req('/admin/tienda/creadores'), envConCredenciales);
assert.equal(r.status, 401);
r = await admin('/admin/tienda/creadores');
j = await r.json();
assert.ok(j.creadores.some((c) => c.email_paypal === 'cambio@ejemplo.com'));
assert.ok(!JSON.stringify(j).includes('codigo_hash') && !JSON.stringify(j).includes('nuevo-codigo-456'), 'admin no ve hashes ni códigos');
r = await admin('/admin/tienda/creadores/resetear-codigo', { metodo: 'POST', cuerpo: { email_paypal: 'cambio@ejemplo.com' } });
j = await r.json();
assert.equal(r.status, 200);
const temporal = j.codigo_temporal;
assert.match(temporal, /^Brakvo-[0-9A-F]{6}-[0-9A-F]{6}$/);
assert.ok(!JSON.stringify(DB.sqlite.prepare('SELECT * FROM tienda_creadores WHERE email_paypal = ?').get('cambio@ejemplo.com')).includes(temporal), 'temporal no queda en claro');
r = await pedirPago({ email_paypal: 'cambio@ejemplo.com', cantidad: 1, codigo_privado: 'nuevo-codigo-456' });
assert.equal(r.status, 401, 'reseteo invalida el código anterior');
r = await pedirPago({ email_paypal: 'cambio@ejemplo.com', cantidad: 1, codigo_privado: temporal });
j = await r.json();
assert.equal(r.status, 403, 'temporal no pide pago: primero cambiar');
assert.equal(j.balance_disponible_usd, undefined, 'temporal tampoco revela balance');
r = await cambiarCodigo({ email_paypal: 'cambio@ejemplo.com', codigo_actual: temporal, codigo_nuevo: 'codigo-final-789' }, '10.8.0.3');
assert.equal(r.status, 200, 'temporal sirve una vez para cambiar');
r = await cambiarCodigo({ email_paypal: 'cambio@ejemplo.com', codigo_actual: temporal, codigo_nuevo: 'otro-codigo-000' }, '10.8.0.4');
assert.equal(r.status, 401, 'temporal ya usado no sirve otra vez');
r = await pedirPago({ email_paypal: 'cambio@ejemplo.com', cantidad: 2, codigo_privado: 'codigo-final-789' });
assert.equal(r.status, 200, 'código final pide pago');
ok('cambiar código y reseteo admin: temporal invalida viejo, solo cambia una vez, admin sin secreto 401');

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

console.log(`\nTienda Brakvo + Pedir mi pago sin mínimo + Payouts: ${pasaron} grupos de tests pasaron.`);
