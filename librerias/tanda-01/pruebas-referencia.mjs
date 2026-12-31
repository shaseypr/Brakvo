/* Pruebas de referencia tanda-01: los 25 módulos reales del editor.
   Correr: node librerias/tanda-01/pruebas-referencia.mjs
   No prueba ninguna librería pendiente del catálogo: si un módulo no está
   en el manifiesto, aquí no se afirma que exista. */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

const require = createRequire(import.meta.url);
require('../../docs/brakvo-engine.js');
const Brakvo = globalThis.BrakvoPlayground;
const manifiesto = JSON.parse(readFileSync(new URL('./manifiesto.json', import.meta.url), 'utf8'));
const lista = JSON.parse(readFileSync(new URL('../LISTA-1506.json', import.meta.url), 'utf8'));

/* 1) El manifiesto es exactamente el catálogo vivo del motor: 25, mismo orden ES/EN. */
assert.equal(manifiesto.total, 25);
assert.equal(Brakvo.modules.length, 1506); // 25 tanda-01 + tandas 02-17 (1450) + 31 tanda-18
assert.deepEqual(manifiesto.modulos.map(m => m.es), Brakvo.modules.slice(0, 25).map(m => m.es));
assert.deepEqual(manifiesto.modulos.map(m => m.en), Brakvo.modules.slice(0, 25).map(m => m.en));

/* 2) Lista: 1,506 implementadas + 8 extras pendientes fuera del claim. */
assert.deepEqual(lista.lista.slice(0, 25).map(m => m.es), manifiesto.modulos.map(m => m.es));
assert.ok(lista.lista.slice(0, 25).every(m => m.estado_real === 'implementada-editor' && m.tanda === 'tanda-01'));
assert.ok(lista.lista.slice(25, 50).every(m => m.estado_real === 'implementada-tanda-02'));
assert.ok(lista.lista.slice(50, 75).every(m => m.estado_real === 'implementada-tanda-03'));
assert.ok(lista.lista.slice(75, 175).every(m => m.estado_real === 'implementada-tanda-04'));
assert.ok(lista.lista.slice(175, 275).every(m => m.estado_real === 'implementada-tanda-05'));
assert.ok(lista.lista.slice(275, 375).every(m => m.estado_real === 'implementada-tanda-06'));
assert.ok(lista.lista.slice(1475, 1506).every(m => m.estado_real === 'implementada-tanda-18'));
assert.ok(lista.lista.slice(1506).every(m => m.estado_real === 'pendiente' && m.tanda === 'extra-pendiente'));
assert.equal(lista.resumen.implementadas_total, 1506);
assert.equal(lista.resumen.catalogo_total, 1514);
assert.equal(lista.resumen.pendientes_del_catalogo, 8);
assert.equal(lista.lista.length, 1514);

/* 3) Ejemplo de referencia de cada módulo corre en ES y en EN,
      con la primera línea de salida esperada (verificada, no inventada). */
const esperadoEs = {
  matematicas: '9', texto: 'Juncos', listas: '[60, 70, 80, 95]',
  mapas: '["nombre", "pueblo"]', fechas: '2027-01-01',
  json: '{"pueblo":"Juncos","puntos":[10,20]}', aleatorio: '4',
  estadistica: '85', dinero: '$111.50', validacion: 'verdadero',
  colores: '#35d3ff', utilidades: 'sin nombre', creacion: 'Kalamia maga 9',
  assets: '24 24 300', juegos3d: 'Kalamia 8', apps: 'Mi App',
  voz: '[392, 587.33', pagos: '7.99 verdadero', nube: 'Inicial /mi-juego.html',
  comunidad: 'maestro', patrones: 'verdadero', datos: '11',
  vectores: '[2, 4, 6]', csv: '2', hash: '64',
};
for (const m of manifiesto.modulos) {
  for (const [idioma, codigo] of [['es', m.ejemplo_es], ['en', '// brakvo:en\n' + m.ejemplo_en]]) {
    const r = Brakvo.runBrakvo(codigo);
    assert.equal(r.error, null, `${m.es} (${idioma}): ${r.error}`);
    assert.ok(r.output.trim().length > 0, `${m.es} (${idioma}) sin salida`);
    if (idioma === 'es') {
      assert.ok(r.output.startsWith(esperadoEs[m.es]),
        `${m.es}: salida=${JSON.stringify(r.output)} esperaba empezar con ${JSON.stringify(esperadoEs[m.es])}`);
    }
  }
  console.log('OK', m.es, '/', m.en);
}
console.log('25/25 módulos tanda-01 OK (ES+EN) · tanda-02 en librerias/tanda-02/pruebas.mjs');
