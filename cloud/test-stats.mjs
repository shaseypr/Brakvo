// Tests de estadísticas anónimas agregadas: node cloud/test-stats.mjs
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';
import { normalizarOrigen, STATS_POR_MINUTO } from './stats.mjs';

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

// Evento válido cuenta (visita + ejecución, origen comunidad)
let r = await evento({ evento: 'visita', pagina: 'landing', origen: 'product-hunt' },
  { origin: 'https://brakvo.pages.dev' });
assert.equal(r.status, 200);
assert.equal(r.headers.get('access-control-allow-origin'), 'https://brakvo.pages.dev');
r = await evento({ evento: 'visita', pagina: 'landing', origen: 'product-hunt' });
assert.equal(r.status, 200);
r = await evento({ evento: 'ejecucion', pagina: 'home', origen: 'product-hunt' });
assert.equal(r.status, 200);
r = await evento({ evento: 'clic_apk', pagina: 'descargar' });
assert.equal(r.status, 200);
ok('evento válido cuenta y CORS refleja brakvo.pages.dev');

// Origen no oficial: no se refleja CORS
r = await evento({ evento: 'visita', pagina: 'juegos', origen: 'reddit' },
  { origin: 'https://ejemplo-malicioso.test' });
assert.equal(r.status, 200);
assert.equal(r.headers.get('access-control-allow-origin'), null);
ok('CORS no refleja orígenes ajenos');

// Inválidos rechazados: evento/página fuera de allowlist, JSON roto
r = await evento({ evento: 'rastreo_oculto', pagina: 'landing' });
assert.equal(r.status, 400);
r = await evento({ evento: 'visita', pagina: 'admin-secreto' });
assert.equal(r.status, 400);
r = await worker.fetch(req('/stats/evento', { metodo: 'POST', headers: { 'content-type': 'text/plain' } }), env);
assert.equal(r.status, 400);
ok('evento/página inválidos rechazados (400)');

// Sin IP guardada en ninguna tabla de stats/ritmo
const filasStats = env.DB.sqlite.prepare('SELECT * FROM stats_contadores').all();
assert.ok(filasStats.length >= 3);
assert.ok(!JSON.stringify(filasStats).includes('203.0.113.9'));
const ritmo = env.DB.sqlite.prepare('SELECT llave FROM ritmo').all();
assert.ok(!JSON.stringify(ritmo).includes('203.0.113.9'));
ok('ninguna IP guardada (solo hash temporal de ritmo)');

// Resumen sin token / token malo = 401; con token = agregados correctos
r = await resumen(null);
assert.equal(r.status, 401);
r = await resumen('malo');
assert.equal(r.status, 401);
r = await resumen('secreto-de-prueba', { origin: 'https://brakvo.pages.dev' });
assert.equal(r.status, 200);
assert.equal(r.headers.get('access-control-allow-origin'), 'https://brakvo.pages.dev');
let j = await r.json();
assert.equal(j.por_evento.visita.hoy, 3);
assert.equal(j.por_evento.visita.total, 3);
assert.equal(j.visitas_por_pagina.landing.total, 2);
assert.equal(j.visitas_por_origen['product-hunt'].total, 2);
assert.equal(j.visitas_por_origen.directo ?? undefined, undefined); // clic no es visita
assert.equal(j.ejecuciones_por_pagina.home.total, 1);
assert.equal(j.por_evento.clic_apk.total, 1);
assert.equal(j.github.stars, 7);
assert.equal(j.github.forks, 2);
assert.equal(j.cloud.demo_hoy, 0);
assert.equal(j.tienda.ventas_total, 0);
assert.match(j.nota, /offline no se cuentan/);
ok('resumen admin: 401 sin token, agregados hoy/7d/total + Cloud/Tienda/GitHub');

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
