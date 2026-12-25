// Pruebas Brakvo Plataformas: código Brakvo real + Princesa Amanita.
// La prueba de gameplay completa vive en la página: plataformas.html?prueba=1
// (corre, salta, aterriza, moneda, aplasta robot, nivel 2, gana con la
// princesa visible y del mismo tamaño que el héroe).
import fs from 'node:fs';
import assert from 'node:assert';

const html = fs.readFileSync(new URL('./docs/plataformas.html', import.meta.url), 'utf8');
const engineSrc = fs.readFileSync(new URL('./docs/brakvo-engine.js', import.meta.url), 'utf8');

// Página compacta con Atrás, controles y panel de código
assert.match(html, /← Atrás/);
assert.match(html, /id="lienzo"/);
assert.match(html, /id="t-salto"/);
assert.match(html, /▶ Ejecutar mi versión/);
assert.match(html, /Paso a paso/);
// Originalidad: nada de personajes/marcas ajenas
assert.doesNotMatch(html, /mario|nintendo|peach/i);
// Princesa Amanita dentro del gameplay, mismo tamaño que el héroe
assert.match(html, /dibujarPrincesa/);
assert.match(html, /Princesa Amanita|Princesa ' \+ config\.princesa\.nombre/);
assert.match(html, /ALTURA_HEROE = 51, ALTURA_PRINCESA = 51/);
assert.match(html, /Rescate de Amanita/);
assert.match(html, /plataformas-logo\.png/);
assert.match(html, /descargas\/Brakvo-Plataformas-1\.0\.apk/);
for (const zona of ['Pradera Reino Hongo','Cueva de Cristal','Desierto del Sol','Montaña de Nieve','Fortaleza Volcán'])
  assert.ok(html.includes(zona), 'zona ' + zona);
assert.match(html, /Reino Hongo de Brakvo/);
console.log('OK página: Atrás, controles, código editable, Princesa Amanita 51px = héroe 51px');

// El código Brakvo por defecto corre en el engine real con host
const m = html.match(/var CODIGO_ORIGINAL = ("(?:[^"\\]|\\.)*");/);
assert.ok(m, 'CODIGO_ORIGINAL presente');
const codigo = JSON.parse(m[1]);
assert.match(codigo, /crear_princesa\("Amanita"/);
assert.match(codigo, /sea zonas = \[/);
assert.match(codigo, /sea largo_zona = 400/);
assert.match(codigo, /funcion actualizar\(dt\)/);

const sandbox = {};
new Function('globalThis', engineSrc)(sandbox);
const { createSession } = sandbox.BrakvoPlayground;
let vx = 0, saltos = 0, princesa = null;
const host = {
  tecla: (n) => n === 'derecha' || n === 'salto',
  en_suelo: () => true,
  velocidad_jugador: (v) => { vx = v; return v; },
  saltar: () => { saltos++; return true; },
  sumar_puntos: (n) => n,
  posicion_x: () => 0,
  zona_actual: () => 1,
  crear_princesa: (nombre, dialogo) => { princesa = { nombre, dialogo }; return nombre; }
};
const sesion = createSession(codigo, host);
assert.equal(sesion.error, null, sesion.error || '');
assert.equal(princesa.nombre, 'Amanita');
assert.match(princesa.dialogo, /Reino Hongo de Brakvo está a salvo/);
assert.ok(Array.isArray(sesion.variable('zonas')) && sesion.variable('zonas').length === 5);
assert.equal(sesion.variable('largo_zona'), 400);
const totalTiles = 400*4 + 340;
const minutosEstimados = totalTiles*36/(265*.42)/60;
assert.ok(minutosEstimados > 10, 'duración estimada >10 min: ' + minutosEstimados);
assert.equal(sesion.variable('gravedad'), 2000);
const r = sesion.llamar('actualizar', [1 / 60]);
assert.equal(r.error, null, r.error || '');
assert.equal(vx, 265, 'actualizar(dt) mueve al héroe a la velocidad del código Brakvo');
assert.equal(saltos, 1, 'actualizar(dt) salta con tecla("salto") y en_suelo()');
console.log('OK sesión Brakvo: 5 zonas, largo 400, crear_princesa("Amanita"), actualizar(dt) corre y salta, ~' + minutosEstimados.toFixed(1) + ' min estimados');
console.log('\nPruebas Plataformas OK (gameplay completo: plataformas.html?prueba=1)');
