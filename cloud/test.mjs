// Tests locales de Brakvo Cloud: node cloud/test.mjs
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
// Usa SQLite real (node:sqlite) con el mismo esquema/SQL que D1 en producción.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';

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
            async first() {
              return sqlite.prepare(sql).get(...args) || null;
            },
            async all() {
              return { results: sqlite.prepare(sql).all(...args) };
            },
            async run() {
              sqlite.prepare(sql).run(...args);
              return { success: true };
            },
          };
        },
      };
    },
  };
}

// Stub de la verificación IPN de PayPal: VERIFIED solo si el cuerpo trae
// la marca de prueba; todo lo demás INVALID (como PayPal ante un falso).
let ipnVerificado = true;
globalThis.fetch = async (url, opciones) => {
  assert.match(String(url), /ipnpb\.paypal\.com/);
  assert.ok(String(opciones.body).startsWith('cmd=_notify-validate&'));
  return new Response(ipnVerificado ? 'VERIFIED' : 'INVALID', { status: 200 });
};

const env = {
  DB: dbReal(),
  BRAKVO_ADMIN_SECRETO: 'secreto-de-prueba',
  PAYPAL_RECEPTOR: 'shaseytheproducer@gmail.com',
  SITIO_URL: 'https://brakvo.pages.dev',
  API_URL: 'https://brakvo-cloud.shaseytheproducer.workers.dev',
};
const req = (ruta, opciones = {}) =>
  new Request('http://localhost' + ruta, {
    method: opciones.metodo || 'GET',
    headers: opciones.headers || {},
    body: opciones.cuerpoCrudo ?? (opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined),
  });
const ejecutar = (clave, codigo) =>
  worker.fetch(
    req('/ejecutar', {
      metodo: 'POST',
      headers: { 'content-type': 'application/json', ...(clave ? { 'x-brakvo-clave': clave } : {}) },
      cuerpo: { codigo },
    }),
    env,
  );
const ipn = (campos) =>
  worker.fetch(
    req('/paypal/ipn', {
      metodo: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      cuerpoCrudo: new URLSearchParams(campos).toString(),
    }),
    env,
  );

let pasaron = 0;
const ok = (nombre) => console.log('✓', nombre) || pasaron++;

// Salud
let r = await worker.fetch(req('/salud'), env);
let j = await r.json();
assert.equal(r.status, 200);
assert.equal(j.ok, true);
assert.match(j.frase, /Israel Requena Arzuaga/);
assert.match(j.endpoints.comprar, /ordenes/);
ok('GET /salud con compra automática');

// Sin clave -> 401; clave mala -> 401
r = await ejecutar(null, 'imprimir(1)');
assert.equal(r.status, 401);
r = await ejecutar('brk_live_inventada', 'imprimir(1)');
assert.equal(r.status, 401);
ok('sin clave y clave mala -> 401');

// Demo ejecuta Brakvo en español y descuenta
r = await ejecutar(
  'brakvo-demo',
  '// brakvo:es\nfuncion fib(n) { si n < 2 { retorna n } retorna fib(n-1) + fib(n-2) }\nimprimir("fib(10)=${fib(10)}")',
);
j = await r.json();
assert.equal(j.ok, true);
assert.equal(j.salida, 'fib(10)=55\n');
const demoRestantes = j.ejecuciones_restantes;
r = await ejecutar('brakvo-demo', 'imprimir("hola")');
j = await r.json();
assert.equal(j.ejecuciones_restantes, demoRestantes - 1);
ok('demo ejecuta y metering descuenta');

// Bucle infinito cortado; sin archivos en sandbox
r = await ejecutar('brakvo-demo', 'mientras verdadero { sea x = 1 }');
j = await r.json();
assert.equal(j.ok, false);
assert.match(j.error, /pasos|bucle/i);
r = await ejecutar('brakvo-demo', 'imprimir(archivos.leer("/etc/passwd"))');
j = await r.json();
assert.equal(j.ok, false);
ok('sandbox: bucle cortado, sin archivos/red/shell');

// --- Compra automática ---
// Paquete/email inválidos rechazados
r = await worker.fetch(req('/ordenes', { metodo: 'POST', cuerpo: { paquete: 'gratis', email: 'a@b.com' } }), env);
assert.equal(r.status, 400);
r = await worker.fetch(req('/ordenes', { metodo: 'POST', cuerpo: { paquete: 'cloud10', email: 'no-es-email' } }), env);
assert.equal(r.status, 400);
ok('orden con paquete/email inválido -> 400');

// Crear orden cloud10
r = await worker.fetch(
  req('/ordenes', { metodo: 'POST', cuerpo: { paquete: 'cloud10', email: 'Cliente@Ejemplo.com' } }),
  env,
);
j = await r.json();
assert.equal(r.status, 200);
assert.match(j.orden, /^ord_[0-9a-f]{24}$/);
assert.equal(j.monto, 10);
assert.equal(j.ejecuciones, 10000);
const pagoUrl = new URL(j.pago_url);
assert.equal(pagoUrl.searchParams.get('cmd'), '_xclick');
assert.equal(pagoUrl.searchParams.get('business'), 'shaseytheproducer@gmail.com');
assert.equal(pagoUrl.searchParams.get('amount'), '10.00');
assert.equal(pagoUrl.searchParams.get('currency_code'), 'USD');
assert.equal(pagoUrl.searchParams.get('custom'), j.orden);
assert.equal(
  pagoUrl.searchParams.get('notify_url'),
  'https://brakvo-cloud.shaseytheproducer.workers.dev/paypal/ipn',
);
const orden = j.orden;
const token = new URL(j.estado_url).searchParams.get('token');
assert.ok(token && token.length >= 32);
// En D1 solo queda el hash del token
const filaOrden = env.DB.sqlite.prepare('SELECT * FROM ordenes WHERE id = ?').get(orden);
assert.ok(!JSON.stringify(filaOrden).includes(token), 'token en texto plano en D1');
assert.match(filaOrden.token_hash, /^[0-9a-f]{64}$/);
ok('POST /ordenes crea orden pendiente + URL PayPal con notify_url; token solo hash');

// Estado pendiente sin clave; token malo -> 404
r = await worker.fetch(req(`/ordenes/${orden}?token=${token}`), env);
j = await r.json();
assert.equal(j.estado, 'pendiente');
assert.equal(j.clave, undefined);
r = await worker.fetch(req(`/ordenes/${orden}?token=${'0'.repeat(48)}`), env);
assert.equal(r.status, 404);
ok('estado pendiente sin clave; token malo no ve nada');

const ipnBase = {
  receiver_email: 'shaseytheproducer@gmail.com',
  mc_gross: '10.00',
  mc_currency: 'USD',
  payment_status: 'Completed',
  custom: orden,
  txn_id: 'TXN-PRUEBA-1',
  payer_email: 'cliente@ejemplo.com',
};

// IPN falso (PayPal responde INVALID) rechazado, orden sigue pendiente
ipnVerificado = false;
r = await ipn(ipnBase);
assert.equal(r.status, 400);
ipnVerificado = true;
r = await worker.fetch(req(`/ordenes/${orden}?token=${token}`), env);
j = await r.json();
assert.equal(j.estado, 'pendiente');
ok('IPN falso rechazado (INVALID), no emite clave');

// Monto incorrecto y receptor incorrecto rechazados aunque VERIFIED
r = await ipn({ ...ipnBase, mc_gross: '0.01', txn_id: 'TXN-MONTO-MAL' });
assert.equal(r.status, 200);
r = await ipn({ ...ipnBase, receiver_email: 'otro@ejemplo.com', txn_id: 'TXN-RECEPTOR-MAL' });
assert.equal(r.status, 200);
r = await ipn({ ...ipnBase, mc_currency: 'EUR', txn_id: 'TXN-MONEDA-MAL' });
assert.equal(r.status, 200);
r = await ipn({ ...ipnBase, payment_status: 'Pending', txn_id: 'TXN-PENDIENTE' });
assert.equal(r.status, 200);
r = await worker.fetch(req(`/ordenes/${orden}?token=${token}`), env);
j = await r.json();
assert.equal(j.estado, 'pendiente');
assert.equal(j.clave, undefined);
ok('IPN con monto/receptor/moneda mal o Pending no paga la orden');

// IPN válido: paga y la clave se entrega UNA vez
r = await ipn(ipnBase);
assert.equal(r.status, 200);
r = await worker.fetch(req(`/ordenes/${orden}?token=${token}`), env);
j = await r.json();
assert.equal(j.estado, 'pagada');
assert.equal(j.email, 'cliente@ejemplo.com');
assert.equal(j.txn_id, 'TXN-PRUEBA-1');
assert.equal(j.metodo_pago, 'PayPal');
assert.match(j.paquete_nombre, /10,000/);
assert.ok(j.pagado_en);
assert.match(j.clave, /^brk_live_[0-9a-f]{48}$/);
assert.match(j.uso, /X-Brakvo-Clave: brk_live_/);
const claveComprada = j.clave;
// Segunda consulta: ya no hay clave recuperable
r = await worker.fetch(req(`/ordenes/${orden}?token=${token}`), env);
j = await r.json();
assert.equal(j.estado, 'pagada');
assert.equal(j.clave, undefined);
assert.equal(j.clave_ya_entregada, true);
// Datos de recibo siguen disponibles con token tras entregar la clave
assert.equal(j.txn_id, 'TXN-PRUEBA-1');
assert.equal(j.email, 'cliente@ejemplo.com');
// En D1 no queda la clave en texto plano ni cifrada tras entregar
const filaPagada = env.DB.sqlite.prepare('SELECT * FROM ordenes WHERE id = ?').get(orden);
assert.equal(filaPagada.clave_cifrada, null);
assert.ok(!JSON.stringify(filaPagada).includes(claveComprada));
const clavesDb = env.DB.sqlite.prepare('SELECT * FROM claves').all();
assert.ok(!JSON.stringify(clavesDb).includes(claveComprada), 'clave en texto plano en claves');
ok('IPN válido paga; clave entregada una sola vez y borrada de D1');

// La clave comprada funciona y descuenta de 10,000
r = await ejecutar(claveComprada, 'imprimir(2 + 3)');
j = await r.json();
assert.equal(j.ok, true);
assert.equal(j.salida, '5\n');
assert.equal(j.ejecuciones_restantes, 9999);
ok('clave comprada ejecuta y metering descuenta');

// Manual PDF incluido: solo orden pagada + token, sin la clave dentro
r = await worker.fetch(req(`/ordenes/${orden}/manual`), env);
assert.equal(r.status, 400);
r = await worker.fetch(req(`/ordenes/${orden}/manual?token=${'0'.repeat(48)}`), env);
assert.equal(r.status, 404);
r = await worker.fetch(req(`/ordenes/${orden}/manual?token=${token}`), env);
assert.equal(r.status, 200);
assert.match(r.headers.get('content-type'), /application\/pdf/);
assert.match(r.headers.get('content-disposition'), /manual-brakvo\.pdf/);
const manualBytes = new Uint8Array(await r.arrayBuffer());
const manualTexto = Buffer.from(manualBytes).toString('latin1');
assert.ok(manualTexto.startsWith('%PDF-1.4'), 'manual no es PDF');
assert.match(manualTexto, /Manual completo de Brakvo/);
assert.match(manualTexto, /Israel Requena Arzuaga/);
assert.match(manualTexto, /Brakvo Cloud API/);
assert.match(manualTexto, /Licencia propietaria y soporte/);
assert.match(manualTexto, /Todos los derechos reservados/);
assert.ok(!manualTexto.includes(claveComprada), 'manual contiene la clave completa');
assert.ok(manualBytes.length > 8000, 'manual demasiado pequeno: ' + manualBytes.length);
ok('manual PDF incluido: pagada+token descarga, sin token/token malo no, sin clave dentro');

// IPN duplicado (mismo txn) no duplica clave ni recarga
const clavesAntes = env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM claves').get().n;
r = await ipn(ipnBase);
assert.equal(r.status, 200);
r = await ipn({ ...ipnBase, txn_id: 'TXN-SEGUNDO-PAGO' });
assert.equal(r.status, 200);
const clavesDespues = env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM claves').get().n;
assert.equal(clavesDespues, clavesAntes);
r = await ejecutar(claveComprada, 'imprimir(1)');
j = await r.json();
assert.equal(j.ejecuciones_restantes, 9998);
ok('IPN duplicado/segundo pago idempotente: un pago = una clave');

// El mismo txn no puede pagar otra orden
r = await worker.fetch(
  req('/ordenes', { metodo: 'POST', cuerpo: { paquete: 'cloud100' } }), // sin email: opcional
  env,
);
j = await r.json();
const orden2 = j.orden;
const token2 = new URL(j.estado_url).searchParams.get('token');
assert.equal(j.monto, 50);
assert.ok(j.pago_url.includes('paypal.com'), 'orden sin email devuelve pago_url');
assert.equal(env.DB.sqlite.prepare('SELECT email FROM ordenes WHERE id = ?').get(orden2).email, '');
ok('orden SIN email aceptada (email opcional, recibo PDF en la página)');

r = await worker.fetch(req(`/ordenes/${orden2}/manual?token=${token2}`), env);
assert.equal(r.status, 403);
j = await r.json();
assert.match(j.error, /manual PDF incluido aparecerá aquí cuando PayPal confirme/);
ok('manual PDF: orden pendiente no descarga');
r = await ipn({ ...ipnBase, custom: orden2, mc_gross: '50.00' }); // mismo txn_id TXN-PRUEBA-1
assert.equal(r.status, 200);
r = await worker.fetch(req(`/ordenes/${orden2}?token=${token2}`), env);
j = await r.json();
assert.equal(j.estado, 'pendiente');
ok('txn reusado en otra orden rechazado');

// Reembolso desactiva la clave
r = await ipn({
  ...ipnBase,
  payment_status: 'Refunded',
  txn_id: 'TXN-REEMBOLSO-1',
  parent_txn_id: 'TXN-PRUEBA-1',
  mc_gross: '-10.00',
});
assert.equal(r.status, 200);
// PayPal manda el reembolso con monto negativo y parent_txn_id original:
// la orden pasa a reembolsada y la clave queda en 0 ejecuciones.
r = await ejecutar(claveComprada, 'imprimir(7)');
assert.equal(r.status, 402);
r = await worker.fetch(req(`/ordenes/${orden}?token=${token}`), env);
j = await r.json();
assert.equal(j.estado, 'reembolsada');
ok('reembolso verificado desactiva la clave automáticamente');

// Admin stats protegido y correcto
r = await worker.fetch(req('/admin/stats'), env);
assert.equal(r.status, 401);
r = await worker.fetch(req('/admin/stats', { headers: { 'x-brakvo-admin': 'secreto-de-prueba' } }), env);
j = await r.json();
assert.equal(j.ok, true);
assert.equal(j.ordenes_por_estado.reembolsada, 1);
assert.equal(j.ordenes_por_estado.pendiente, 1);
assert.equal(j.ingresos_registrados_usd, 0);
assert.equal(j.claves.total, 1);
assert.equal(j.claves.activas, 0); // la única clave fue reembolsada
r = await worker.fetch(req('/admin/ordenes', { headers: { 'x-brakvo-admin': 'secreto-de-prueba' } }), env);
j = await r.json();
assert.ok(!JSON.stringify(j).includes('cliente@ejemplo.com'), 'email completo en admin');
assert.match(JSON.stringify(j), /cl\*\*\*@ejemplo\.com/);
ok('admin stats/ordenes protegido, emails enmascarados');

// Admin manual sigue vivo: clave de 2, metering 2->1->0->402, recarga
r = await worker.fetch(
  req('/admin/claves', { metodo: 'POST', headers: { 'x-brakvo-admin': 'secreto-de-prueba' }, cuerpo: { ejecuciones: 2, etiqueta: 'prueba' } }),
  env,
);
j = await r.json();
assert.match(j.clave, /^brk_live_[0-9a-f]{48}$/);
const claveManual = j.clave;
r = await ejecutar(claveManual, 'imprimir(1)');
j = await r.json();
assert.equal(j.ejecuciones_restantes, 1);
r = await ejecutar(claveManual, 'imprimir(2)');
j = await r.json();
assert.equal(j.ejecuciones_restantes, 0);
r = await ejecutar(claveManual, 'imprimir(3)');
assert.equal(r.status, 402);
r = await worker.fetch(
  req('/admin/recargar', { metodo: 'POST', headers: { 'x-brakvo-admin': 'secreto-de-prueba' }, cuerpo: { clave: claveManual, ejecuciones: 5 } }),
  env,
);
j = await r.json();
assert.equal(j.ejecuciones_restantes, 5);
ok('admin manual + metering + recarga intactos');

// Código gigante -> 413 sin cobrar
r = await ejecutar(claveManual, 'imprimir("' + 'x'.repeat(21000) + '")');
assert.equal(r.status, 413);
r = await ejecutar(claveManual, 'imprimir(9)');
j = await r.json();
assert.equal(j.ejecuciones_restantes, 4);
ok('código gigante rechazado sin cobrar');

// Cron de limpieza expira órdenes pendientes viejas
env.DB.sqlite
  .prepare("UPDATE ordenes SET creado = '2020-01-01T00:00:00.000Z' WHERE id = ?")
  .run(orden2);
let esperas = [];
await worker.scheduled({}, env, { waitUntil: (p) => esperas.push(p) });
await Promise.all(esperas);
const expirada = env.DB.sqlite.prepare('SELECT estado FROM ordenes WHERE id = ?').get(orden2);
assert.equal(expirada.estado, 'expirada');
ok('cron horario expira órdenes pendientes viejas');

console.log(`\nBrakvo Cloud: ${pasaron} grupos de tests pasaron.`);
