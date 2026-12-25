// Tests locales de Brakvo Cloud: node cloud/test.mjs
// Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
import assert from 'node:assert';
import worker from './worker.mjs';

// Mock D1 mínimo que entiende las consultas exactas del worker.
function dbMock() {
  const claves = new Map(), demo = new Map(), ritmo = new Map();
  return {
    claves,
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              if (sql.startsWith('INSERT INTO ritmo')) {
                const n = (ritmo.get(args[0]) || 0) + 1; ritmo.set(args[0], n);
                return { conteo: n };
              }
              if (sql.startsWith('INSERT INTO demo')) {
                const n = (demo.get(args[0]) || 0) + 1; demo.set(args[0], n);
                return { usadas: n };
              }
              if (sql.startsWith('UPDATE claves SET restantes = restantes - 1')) {
                const fila = claves.get(args[1]);
                if (!fila || fila.restantes <= 0) return null;
                fila.restantes -= 1;
                return { restantes: fila.restantes };
              }
              if (sql.startsWith('SELECT restantes FROM claves')) {
                const fila = claves.get(args[0]);
                return fila ? { restantes: fila.restantes } : null;
              }
              if (sql.startsWith('UPDATE claves SET restantes = restantes +')) {
                const fila = claves.get(args[1]);
                if (!fila) return null;
                fila.restantes += args[0];
                return { restantes: fila.restantes };
              }
              throw new Error('SQL no mockeado: ' + sql);
            },
            async run() {
              if (sql.startsWith('INSERT INTO claves')) {
                claves.set(args[0], { restantes: args[1], etiqueta: args[2], creado: args[3] });
                return { success: true };
              }
              throw new Error('SQL no mockeado: ' + sql);
            },
          };
        },
      };
    },
  };
}

const env = { DB: dbMock(), BRAKVO_ADMIN_SECRETO: 'secreto-de-prueba' };
const req = (ruta, opciones = {}) =>
  new Request('http://localhost' + ruta, {
    method: opciones.metodo || 'GET',
    headers: opciones.headers || {},
    body: opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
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

let pasaron = 0;
const ok = (nombre) => console.log('✓', nombre) || pasaron++;

// Salud
let r = await worker.fetch(req('/salud'), env);
let j = await r.json();
assert.equal(r.status, 200);
assert.equal(j.ok, true);
assert.match(j.frase, /Israel Requena Arzuaga/);
ok('GET /salud');

// Sin clave -> 401
r = await ejecutar(null, 'imprimir(1)');
assert.equal(r.status, 401);
ok('sin clave -> 401');

// Clave mala -> 401
r = await ejecutar('brk_live_inventada', 'imprimir(1)');
assert.equal(r.status, 401);
ok('clave mala -> 401');

// Demo ejecuta Brakvo en español y descuenta
r = await ejecutar(
  'brakvo-demo',
  '// brakvo:es\nfuncion fib(n) { si n < 2 { retorna n } retorna fib(n-1) + fib(n-2) }\nimprimir("fib(10)=${fib(10)}")',
);
j = await r.json();
assert.equal(j.ok, true);
assert.equal(j.salida, 'fib(10)=55\n');
assert.equal(j.demo, true);
const demoRestantes = j.ejecuciones_restantes;
r = await ejecutar('brakvo-demo', 'imprimir("hola")');
j = await r.json();
assert.equal(j.ejecuciones_restantes, demoRestantes - 1);
ok('demo ejecuta y metering descuenta');

// Bucle infinito cortado por límite de pasos
r = await ejecutar('brakvo-demo', 'mientras verdadero { sea x = 1 }');
j = await r.json();
assert.equal(j.ok, false);
assert.match(j.error, /pasos|bucle/i);
ok('bucle infinito cortado');

// Sin acceso a baterías/archivos en Cloud
r = await ejecutar('brakvo-demo', 'imprimir(archivos.leer("/etc/passwd"))');
j = await r.json();
assert.equal(j.ok, false);
ok('sin archivos/red/shell en sandbox');

// Admin sin secreto -> 401; con secreto crea clave de 2 ejecuciones
r = await worker.fetch(
  req('/admin/claves', { metodo: 'POST', cuerpo: { ejecuciones: 2 } }),
  env,
);
assert.equal(r.status, 401);
r = await worker.fetch(
  req('/admin/claves', {
    metodo: 'POST',
    headers: { 'x-brakvo-admin': 'secreto-de-prueba' },
    cuerpo: { ejecuciones: 2, etiqueta: 'prueba' },
  }),
  env,
);
j = await r.json();
assert.equal(j.ok, true);
assert.match(j.clave, /^brk_live_[0-9a-f]{48}$/);
const clave = j.clave;
// En la base solo queda el hash, nunca la clave en texto plano
for (const [hash, fila] of env.DB.claves) {
  assert.ok(!hash.includes(clave) && !JSON.stringify(fila).includes(clave), 'clave en texto plano');
  assert.match(hash, /^[0-9a-f]{64}$/);
}
ok('admin crea clave; D1 solo guarda hash');

// Metering de clave pagada: 2 -> 1 -> 0 -> 402
r = await ejecutar(clave, 'imprimir(1)');
j = await r.json();
assert.equal(j.ejecuciones_restantes, 1);
r = await ejecutar(clave, 'imprimir(2)');
j = await r.json();
assert.equal(j.ejecuciones_restantes, 0);
r = await ejecutar(clave, 'imprimir(3)');
assert.equal(r.status, 402);
ok('metering pagado descuenta y bloquea al agotarse');

// Recarga admin
r = await worker.fetch(
  req('/admin/recargar', {
    metodo: 'POST',
    headers: { 'x-brakvo-admin': 'secreto-de-prueba' },
    cuerpo: { clave, ejecuciones: 5 },
  }),
  env,
);
j = await r.json();
assert.equal(j.ejecuciones_restantes, 5);
r = await ejecutar(clave, 'imprimir("de vuelta")');
j = await r.json();
assert.equal(j.ok, true);
assert.equal(j.ejecuciones_restantes, 4);
ok('recarga admin funciona');

// Código demasiado largo -> 413 sin cobrar
r = await ejecutar(clave, 'imprimir("' + 'x'.repeat(21000) + '")');
assert.equal(r.status, 413);
r = await ejecutar(clave, 'imprimir(9)');
j = await r.json();
assert.equal(j.ejecuciones_restantes, 3);
ok('código gigante rechazado sin cobrar');

console.log(`\nBrakvo Cloud: ${pasaron} grupos de tests pasaron.`);
