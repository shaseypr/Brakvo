// Tests de estadísticas anónimas agregadas: node cloud/test-stats.mjs
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';
import { normalizarOrigen, STATS_POR_MINUTO, STATS_UNICAS_DESDE } from './stats.mjs';
import { createHash } from 'node:crypto';
const sha256 = (t) => createHash('sha256').update(t).digest('hex');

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

// GitHub público stub (sin token): stars/forks fijos.
globalThis.fetch = async (url) => {
  assert.match(String(url), /api\.github\.com\/repos\/shaseypr\/Brakvo/);
  return new Response(JSON.stringify({ stargazers_count: 7, forks_count: 2 }), { status: 200 });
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
    body: opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
  });
const evento = (cuerpo, headers = {}) =>
  worker.fetch(req('/stats/evento', {
    metodo: 'POST',
    headers: { 'content-type': 'text/plain', 'cf-connecting-ip': '203.0.113.9', ...headers },
    cuerpo,
  }), env);
const resumen = (token, headers = {}) =>
  worker.fetch(req('/admin/estadisticas', {
    headers: { ...(token ? { 'x-brakvo-admin': token } : {}), ...headers },
  }), env);

let pasaron = 0;
const ok = (nombre) => console.log('✓', nombre) || pasaron++;

// Origen: slug seguro, sin datos personales
assert.equal(normalizarOrigen('Product Hunt'), 'product-hunt');
assert.equal(normalizarOrigen(''), 'directo');
assert.equal(normalizarOrigen('a@b.com<script>'), 'a-b-com-script');
ok('origen se normaliza a slug corto');

// Visitas ÚNICAS por día: mismo ID mismo día cuenta 1 aunque entre
// varias veces y a varias páginas; otro ID suma otra persona.
const ID_A = 'persona-a-1234567890';
const ID_B = 'persona-b-1234567890';
const ID_C = 'persona-c-1234567890';
let r = await evento({ evento: 'visita', pagina: 'landing', origen: 'product-hunt', id: ID_A },
  { origin: 'https://brakvo.pages.dev' });
assert.equal(r.status, 200);
assert.equal(r.headers.get('access-control-allow-origin'), 'https://brakvo.pages.dev');
r = await evento({ evento: 'visita', pagina: 'landing', origen: 'product-hunt', id: ID_A });
assert.equal(r.status, 200);
r = await evento({ evento: 'visita', pagina: 'home', origen: 'product-hunt', id: ID_A });
assert.equal(r.status, 200);
r = await evento({ evento: 'visita', pagina: 'landing', origen: 'product-hunt', id: ID_B });
assert.equal(r.status, 200);
r = await evento({ evento: 'ejecucion', pagina: 'home', origen: 'product-hunt' });
assert.equal(r.status, 200);
r = await evento({ evento: 'clic_apk', pagina: 'descargar' });
assert.equal(r.status, 200);
ok('visita única: mismo ID no duplica, otro ID suma, CORS refleja brakvo.pages.dev');

// Misma persona, misma página, otro canal el mismo día: el total único
// NO duplica, pero el desglose por canal sí refleja el canal nuevo.
r = await evento({ evento: 'visita', pagina: 'landing', origen: 'substack', id: ID_A });
assert.equal(r.status, 200);
ok('misma persona por otro canal: canal nuevo se refleja sin duplicar total');

// Origen no oficial: no se refleja CORS (y esa persona sí cuenta única)
r = await evento({ evento: 'visita', pagina: 'juegos', origen: 'reddit', id: ID_C },
  { origin: 'https://ejemplo-malicioso.test' });
assert.equal(r.status, 200);
assert.equal(r.headers.get('access-control-allow-origin'), null);
ok('CORS no refleja orígenes ajenos');

// Visita sin ID o con ID inválido: ok pero no cuenta única (no deduplica)
r = await evento({ evento: 'visita', pagina: 'landing', origen: 'product-hunt' });
assert.equal(r.status, 200);
assert.equal((await r.json()).unica, false);
r = await evento({ evento: 'visita', pagina: 'landing', origen: 'product-hunt', id: 'x' });
assert.equal(r.status, 200);
assert.equal((await r.json()).unica, false);
ok('visita sin ID válido no cuenta única');

// Inválidos rechazados: evento/página fuera de allowlist, JSON roto
r = await evento({ evento: 'rastreo_oculto', pagina: 'landing' });
assert.equal(r.status, 400);
r = await evento({ evento: 'visita', pagina: 'admin-secreto' });
assert.equal(r.status, 400);
r = await worker.fetch(req('/stats/evento', { metodo: 'POST', headers: { 'content-type': 'text/plain' } }), env);
assert.equal(r.status, 400);
ok('evento/página inválidos rechazados (400)');

// Sin IP ni ID en claro guardados: únicos solo hash SHA-256 ID+fecha
const filasStats = env.DB.sqlite.prepare('SELECT * FROM stats_contadores').all();
assert.ok(filasStats.length >= 2);
assert.ok(!JSON.stringify(filasStats).includes('203.0.113.9'));
const filasUnicos = env.DB.sqlite.prepare('SELECT * FROM stats_unicos').all();
assert.equal(filasUnicos.length, 5); // A landing x2 canales+home, B landing, C juegos
const unicosTexto = JSON.stringify(filasUnicos);
assert.ok(!unicosTexto.includes('203.0.113.9'));
assert.ok(!unicosTexto.includes(ID_A) && !unicosTexto.includes(ID_B));
const hoyUtc = new Date().toISOString().slice(0, 10);
assert.ok(filasUnicos.every((f) => /^[0-9a-f]{64}$/.test(f.huella)));
assert.ok(filasUnicos.some((f) => f.huella === sha256(`stats-unica:${hoyUtc}:${ID_A}`)));
const ritmo = env.DB.sqlite.prepare('SELECT llave FROM ritmo').all();
assert.ok(!JSON.stringify(ritmo).includes('203.0.113.9'));
ok('ninguna IP ni ID en claro (únicos = solo hash SHA-256 ID+fecha)');

// Resumen sin token / token malo = 401; con token = agregados correctos
r = await resumen(null);
assert.equal(r.status, 401);
r = await resumen('malo');
assert.equal(r.status, 401);
r = await resumen('secreto-de-prueba', { origin: 'https://brakvo.pages.dev' });
assert.equal(r.status, 200);
assert.equal(r.headers.get('access-control-allow-origin'), 'https://brakvo.pages.dev');
let j = await r.json();
// Únicas hoy: A, B y C = 3 personas (A entró 3 veces y cuenta 1)
assert.equal(j.por_evento.visita.hoy, 3);
assert.equal(j.por_evento.visita.siete, 3);
assert.equal(j.por_evento.visita.total, 3);
assert.deepEqual(j.visitas_unicas, { hoy: 3, siete: 3, total: 3 });
assert.equal(j.visitas_unicas_desde, STATS_UNICAS_DESDE);
assert.equal(j.visitas_por_pagina.landing.total, 2); // A y B
assert.equal(j.visitas_por_pagina.home.total, 1); // A también vio home
assert.equal(j.visitas_por_pagina.juegos.total, 1); // C
assert.equal(j.visitas_por_origen['product-hunt'].total, 2); // A y B
assert.equal(j.visitas_por_origen.reddit.total, 1); // C
assert.equal(j.visitas_por_origen.substack.total, 1); // A también vino por Substack
assert.equal(j.por_canal['product-hunt'].visitas.total, 2);
assert.equal(j.por_canal['product-hunt'].ejecuciones.total, 1);
assert.equal(j.ejecuciones_por_origen['product-hunt'].total, 1);
assert.equal(j.visitas_por_origen.directo ?? undefined, undefined); // clic no es visita
assert.equal(j.ejecuciones_por_pagina.home.total, 1);
assert.equal(j.por_evento.clic_apk.total, 1);
assert.equal(j.github.stars, 7);
assert.equal(j.github.forks, 2);
assert.equal(j.cloud.demo_hoy, 0);
assert.equal(j.tienda.ventas_total, 0);
assert.match(j.nota, /Visitas únicas por día: la misma persona cuenta una vez cada 24 horas/);
assert.match(j.nota, /offline no se cuentan/);
ok('resumen admin: 401 sin token, únicas hoy/7d/total + página/origen + Cloud/Tienda/GitHub');

// Resumen público sin token: solo agregados, sin secretos ni datos personales
r = await worker.fetch(req('/stats/resumen', { headers: { origin: 'https://brakvo.pages.dev', 'cf-connecting-ip': '203.0.113.9' } }), env);
assert.equal(r.status, 200);
assert.equal(r.headers.get('access-control-allow-origin'), 'https://brakvo.pages.dev');
assert.match(r.headers.get('cache-control'), /max-age=30/);
j = await r.json();
assert.equal(j.por_evento.visita.total, 3);
assert.equal(j.cloud.ordenes_pagadas, 0);
assert.equal(j.tienda.ventas_total, 0);
const publicoTexto = JSON.stringify(j);
assert.ok(!publicoTexto.includes('secreto-de-prueba'));
assert.ok(!publicoTexto.includes('@gmail.com'));
assert.ok(!publicoTexto.includes('203.0.113.9'));
ok('resumen público /stats/resumen sin token: agregados, caché breve, sin secretos');

// Al día siguiente la misma persona cuenta otra vez: movemos las filas
// de A a ayer (como si hubiera entrado ayer) y A entra hoy de nuevo.
const ayerUtc = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
env.DB.sqlite
  .prepare('UPDATE stats_unicos SET dia = ?, huella = ? WHERE huella = ?')
  .run(ayerUtc, sha256(`stats-unica:${ayerUtc}:${ID_A}`), sha256(`stats-unica:${hoyUtc}:${ID_A}`));
r = await evento({ evento: 'visita', pagina: 'landing', origen: 'product-hunt', id: ID_A });
assert.equal(r.status, 200);
r = await resumen('secreto-de-prueba');
j = await r.json();
assert.equal(j.visitas_unicas.hoy, 3); // A (otra vez) + B + C
assert.equal(j.visitas_unicas.siete, 4); // ayer A + hoy A/B/C
assert.equal(j.visitas_unicas.total, 4); // suma de únicos diarios
assert.equal(j.visitas_por_pagina.landing.total, 3); // A ayer + A/B hoy
ok('misma persona al día siguiente cuenta como visita única nueva');

// Preflight del panel (header admin) desde el sitio oficial
r = await worker.fetch(req('/admin/estadisticas', {
  metodo: 'OPTIONS',
  headers: { origin: 'https://shaseypr.github.io', 'access-control-request-headers': 'x-brakvo-admin' },
}), env);
assert.equal(r.headers.get('access-control-allow-origin'), 'https://shaseypr.github.io');
assert.match(r.headers.get('access-control-allow-headers'), /x-brakvo-admin/);
ok('preflight CORS ok pa brakvo.pages.dev y shaseypr.github.io');

// Rate-limit: tras el tope por minuto, 429 (misma conexión)
let ultimo = 200;
for (let i = 0; i < STATS_POR_MINUTO + 5 && ultimo === 200; i++) {
  const rr = await evento({ evento: 'visita', pagina: 'precios', origen: 'prueba-ritmo' });
  ultimo = rr.status;
}
assert.equal(ultimo, 429);
ok(`rate-limit ${STATS_POR_MINUTO}/min por conexión (429)`);

console.log(`\n${pasaron} pruebas de estadísticas OK`);
