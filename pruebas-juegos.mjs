/* Pruebas Brakvo Juegos: motor 3D + sesión Brakvo con host.
   Correr: node pruebas-juegos.mjs
   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
   Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico. */
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';

const require = createRequire(import.meta.url);
const Motor = require('./docs/motor-juegos.js');
require('./docs/brakvo-engine.js');
const Brakvo = globalThis.BrakvoPlayground;
let grupos = 0;
function grupo(nombre, fn) { fn(); grupos++; console.log('OK', nombre); }

grupo('matemática del motor', () => {
  const M = Motor.matematicas;
  assert.equal(M.limitar(5, 0, 3), 3);
  assert.equal(M.distancia({x:0,y:0,z:0}, {x:3,y:4,z:0}), 5);
  assert.equal(M.colisionAABB(
    {x:0,y:0,z:0,ancho:2,alto:2,profundo:2},
    {x:1.5,y:0,z:0,ancho:2,alto:2,profundo:2}), true);
  assert.equal(M.colisionAABB(
    {x:0,y:0,z:0,ancho:2,alto:2,profundo:2},
    {x:5,y:0,z:0,ancho:2,alto:2,profundo:2}), false);
  assert.equal(M.colisionEsferas({x:0,y:0,z:0,radio:1}, {x:1.5,y:0,z:0,radio:1}), true);
  assert.equal(M.colisionEsferas({x:0,y:0,z:0,radio:1}, {x:3,y:0,z:0,radio:1}), false);
  assert.deepEqual(M.colorRGB('#f5b921'), [245/255, 185/255, 33/255]);
});

grupo('sesión Brakvo con host: actualizar varias veces, globals persisten', () => {
  let sumaHost = 0;
  const sesion = Brakvo.createSession([
    'sea puntos = 0',
    'funcion actualizar(dt) {',
    '  puntos += dt * 10',
    '  sumar(puntos)',
    '  retorna puntos',
    '}'
  ].join('\n'), { sumar: (v) => { sumaHost = v; } });
  assert.equal(sesion.error, null);
  assert.equal(sesion.tiene('actualizar'), true);
  assert.equal(sesion.llamar('actualizar', [0.5]).valor, 5);
  assert.equal(sesion.llamar('actualizar', [0.5]).valor, 10);
  assert.equal(sumaHost, 10);
  assert.equal(sesion.variable('puntos'), 10);
});

grupo('sin host no existen funciones del juego; runBrakvo intacto', () => {
  const sesion = Brakvo.createSession('funcion actualizar(dt) { retorna crear_caja(1, 2, 3) }');
  assert.match(sesion.llamar('actualizar', [0.1]).error, /crear_caja/);
  assert.deepEqual(Brakvo.runBrakvo('imprimir(2 + 3)'), { output: '5\n', error: null });
  assert.match(Brakvo.runBrakvo('imprimir(crear_caja(1))').error, /crear_caja/);
  assert.equal(Brakvo.runBrakvo('imprimir(seno(0) + coseno(0) + raiz(9))').output, '4\n');
});

grupo('errores de sesión en español sin romper', () => {
  const mala = Brakvo.createSession('sea x = ');
  assert.ok(mala.error);
  const sinFn = Brakvo.createSession('sea x = 1', {});
  assert.match(sinFn.llamar('actualizar', [0.1]).error, /actualizar/);
});

function extraerCodigo(html, nombre) {
  const m = html.match(new RegExp('var ' + nombre + ' = (\\[[\\s\\S]*?\\])\\.join'));
  assert.ok(m, 'no se encontró ' + nombre);
  return eval(m[1]).join('\n');
}

grupo('plantillas Fortaleza/Carrera/Pelota: setup + 120 frames simulados', () => {
  const html = readFileSync(new URL('./docs/juego-3d.html', import.meta.url), 'utf8');
  for (const nombre of ['CODIGO_FORTALEZA', 'CODIGO_CARRERA', 'CODIGO_PELOTA']) {
    const codigo = extraerCodigo(html, nombre);
    let frames = 0, fin = '';
    const host = {
      eje_x: () => 0, eje_z: () => -1, tecla: () => false,
      velocidad_jugador: () => null, saltar: () => null,
      girar_monedas: () => 10,
      revisar_monedas: () => (frames === 10 ? 1 : 0),
      revisar_enemigos: () => (frames === 20 ? 1 : 0),
      batear: () => 0, revisar_lanzamiento: () => 0,
      crear_caja: () => 1, crear_esfera: () => 2,
      mover_objeto: () => null, girar_objeto: () => null,
      aleatorio: (a, b) => a, sonido: () => null, mostrar: () => null,
      ganar: () => { fin = 'ganar'; }, perder: () => { fin = 'perder'; }
    };
    const sesion = Brakvo.createSession(codigo, host);
    assert.equal(sesion.error, null, nombre + ': ' + sesion.error);
    assert.equal(sesion.tiene('actualizar'), true, nombre);
    for (frames = 0; frames < 120; frames++) {
      const r = sesion.llamar('actualizar', [1 / 60]);
      assert.equal(r.error, null, nombre + ' frame ' + frames + ': ' + r.error);
    }
    assert.ok(sesion.variable('tiempo') < 90, nombre + ' tiempo baja');
    console.log('  ', nombre, 'puntos=', sesion.variable('puntos'), 'vidas=', sesion.variable('vidas'), 'fin=', fin || 'sigue');
  }
});

grupo('referencias HTML y archivos del motor', () => {
  for (const f of ['docs/motor-juegos.js', 'docs/juego-3d.html', 'docs/juegos.html', 'docs/icono.png']) {
    assert.ok(existsSync(new URL('./' + f, import.meta.url)), f);
  }
  const juego = readFileSync(new URL('./docs/juego-3d.html', import.meta.url), 'utf8');
  assert.match(juego, /motor-juegos\.js/);
  assert.match(juego, /brakvo-engine\.js/);
  assert.match(juego, /motor 3D potente pero liviano/);
  assert.doesNotMatch(juego, /\bIA\b/);
  const hub = readFileSync(new URL('./docs/juegos.html', import.meta.url), 'utf8');
  assert.match(hub, /juego-3d\.html/);
  assert.match(hub, /juego-pelota\.html/);
  assert.doesNotMatch(hub, /\bIA\b/);
  const motor = readFileSync(new URL('./docs/motor-juegos.js', import.meta.url), 'utf8');
  assert.doesNotMatch(motor, /https?:\/\//, 'motor sin CDN ni URLs externas');
});

grupo('plantillas EN + alias bilingües: update(dt) corre 120 frames', () => {
  const html = readFileSync(new URL('./docs/juego-3d.html', import.meta.url), 'utf8');
  for (const alias of ['create_box','create_sphere','move_object','rotate_object','set_color',
      'player_velocity','check_coins','check_enemies','add_score','host.key','host.sound','host.win']) {
    assert.ok(html.includes(alias), 'falta alias ' + alias);
  }
  const fortalezaEN = extraerCodigo(html, 'CODIGO_FORTALEZA_EN');
  const codigosEN = {
    FORTALEZA_EN: fortalezaEN,
    CARRERA_EN: fortalezaEN.replace('let speed = 9','let speed = 15')
      .replace('let coin_value = 10','let coin_value = 20')
      .replace('let goal = 100','let goal = 200').replace('let time = 90','let time = 75'),
    PELOTA_EN: extraerCodigo(html, 'CODIGO_PELOTA_EN')
  };
  for (const [nombre, codigo] of Object.entries(codigosEN)) {
    let frames = 0;
    const hostEN = {
      axis_x: () => 0, axis_z: () => -1, key: () => false,
      player_velocity: () => null, jump: () => null, spin_coins: () => 10,
      check_coins: () => (frames === 10 ? 1 : 0),
      check_enemies: () => (frames === 20 ? 1 : 0),
      bat: () => 0, check_pitch: () => 0,
      create_box: () => 1, create_sphere: () => 2,
      move_object: () => null, rotate_object: () => null, set_color: () => null,
      random: (a) => a, sound: () => null, show: () => null,
      add_score: () => 0, win: () => null, lose: () => null
    };
    const sesion = Brakvo.createSession(codigo, hostEN);
    assert.equal(sesion.error, null, nombre + ': ' + sesion.error);
    assert.equal(sesion.tiene('update'), true, nombre);
    for (frames = 0; frames < 120; frames++) {
      const r = sesion.llamar('update', [1 / 60]);
      assert.equal(r.error, null, nombre + ' frame ' + frames + ': ' + r.error);
    }
    console.log('  ', nombre, 'points=', sesion.variable('points'), 'lives=', sesion.variable('lives'));
  }
  const hub = readFileSync(new URL('./docs/juegos.html', import.meta.url), 'utf8');
  assert.match(hub, /Brakvo es multilingüe/);
  assert.match(hub, /In Spanish or English/);
});

console.log('\n' + grupos + '/' + grupos + ' grupos de pruebas Brakvo Juegos OK');
