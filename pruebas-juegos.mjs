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
      evento_pelota: () => 0, actualizar_animacion_pelota: () => null,
      mostrar_mensaje_pelota: () => null, mostrar_pelota: () => null,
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
    if (nombre === 'CODIGO_PELOTA') {
      assert.equal(sesion.variable('entrada'), 1);
      assert.equal(sesion.variable('carreras'), 0);
      console.log('  ', nombre, 'carreras=', sesion.variable('carreras'), 'outs=', sesion.variable('outs'), 'entrada=', sesion.variable('entrada'));
    } else {
      assert.ok(sesion.variable('tiempo') < 90, nombre + ' tiempo baja');
      console.log('  ', nombre, 'puntos=', sesion.variable('puntos'), 'vidas=', sesion.variable('vidas'), 'fin=', fin || 'sigue');
    }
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
      baseball_event: () => 0, update_baseball_animation: () => null,
      show_baseball_message: () => null, show_baseball: () => null,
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
    if (nombre === 'PELOTA_EN') {
      assert.equal(sesion.variable('inning'), 1);
      console.log('  ', nombre, 'runs=', sesion.variable('runs'), 'outs=', sesion.variable('outs'), 'inning=', sesion.variable('inning'));
    } else {
      console.log('  ', nombre, 'points=', sesion.variable('points'), 'lives=', sesion.variable('lives'));
    }
  }
  const hub = readFileSync(new URL('./docs/juegos.html', import.meta.url), 'utf8');
  assert.match(hub, /Brakvo es multilingüe/);
  assert.match(hub, /In Spanish or English/);
});


grupo('regresión arranque: registro alActualizar, enlaces, overlay y caché', () => {
  const juego3d = readFileSync(new URL('./docs/juego-3d.html', import.meta.url), 'utf8');
  // El bug que dejó Fortaleza sin lógica: asignar en vez de registrar.
  assert.doesNotMatch(juego3d, /juego\.alActualizar\s*=/, 'no asignar juego.alActualizar');
  assert.match(juego3d, /juego\.alActualizar\(function \(dt\)/);
  assert.match(juego3d, /id="error-escenario"/);
  assert.match(juego3d, /Recargar el juego/);
  assert.match(juego3d, /URLSearchParams\(window\.location\.search\)/);
  assert.match(juego3d, /parametros\.get\('plantilla'\)/);
  assert.match(juego3d, /juego\.dibujar\(\)/);
  const hub = readFileSync(new URL('./docs/juegos.html', import.meta.url), 'utf8');
  assert.match(hub, /juego-3d\.html\?plantilla=fortaleza/);
  assert.match(hub, /juego-3d\.html\?plantilla=carrera/);
  assert.match(hub, /juego-3d\.html\?plantilla=pelota/);
  const motor = readFileSync(new URL('./docs/motor-juegos.js', import.meta.url), 'utf8');
  assert.match(motor, /antialias: false/);
  assert.match(motor, /powerPreference: 'default'/);
  assert.match(motor, /experimental-webgl/);
  assert.match(motor, /webglcontextlost/);
  assert.match(motor, /webglcontextrestored/);
  const sw = readFileSync(new URL('./docs/sw.js', import.meta.url), 'utf8');
  assert.match(sw, /brakvo-v48-exploradora-modelo-referencia/);
  assert.match(sw, /esJuego/);
  const pelota = readFileSync(new URL('./docs/juego-pelota.html', import.meta.url), 'utf8');
  for (const id of ['btn-esperar','btn-suave','btn-fuerte','mensaje','lanzamiento','error-juego']) {
    assert.ok(pelota.includes('id="' + id + '"'), 'pelota falta #' + id);
  }
  assert.match(pelota, /mostrarErrorPelota/);
  assert.doesNotMatch(pelota, /\bIA\b/);
});

grupo('arranque WebGL simulado: respaldo, primer cuadro, actualizar y contexto', () => {
  let dibujos = 0, atributo = 0;
  const gl = {
    ARRAY_BUFFER: 1, STATIC_DRAW: 2, DYNAMIC_DRAW: 3, VERTEX_SHADER: 4, FRAGMENT_SHADER: 5,
    COMPILE_STATUS: 6, LINK_STATUS: 7, FLOAT: 8, TRIANGLES: 9, POINTS: 10,
    DEPTH_TEST: 11, COLOR_BUFFER_BIT: 12, DEPTH_BUFFER_BIT: 13,
    createShader: () => ({}), shaderSource: () => {}, compileShader: () => {},
    getShaderParameter: () => true, getShaderInfoLog: () => '',
    createProgram: () => ({}), attachShader: () => {}, linkProgram: () => {},
    getProgramParameter: () => true, getProgramInfoLog: () => '',
    getAttribLocation: () => atributo++, getUniformLocation: () => ({}),
    createBuffer: () => ({}), bindBuffer: () => {}, bufferData: () => {},
    viewport: () => {}, enable: () => {}, clearColor: () => {}, clear: () => {},
    useProgram: () => {}, uniform3fv: () => {}, uniform1f: () => {}, uniform2f: () => {},
    uniform3f: () => {}, uniformMatrix4fv: () => {},
    enableVertexAttribArray: () => {}, disableVertexAttribArray: () => {},
    vertexAttribPointer: () => {}, drawArrays: () => { dibujos++; },
    depthMask: () => {}, isContextLost: () => false
  };
  const oyentes = {};
  const intentos = [];
  const canvas = {
    clientWidth: 390, clientHeight: 500, width: 960, height: 540, parentElement: null,
    addEventListener: (nombre, fn) => { oyentes[nombre] = fn; },
    getContext: (tipo, attrs) => {
      intentos.push([tipo, attrs]);
      return intentos.length === 1 ? null : gl; // el primer intento falla: debe usar el respaldo
    }
  };
  let cuadroCb = null;
  globalThis.addEventListener = () => {};
  globalThis.requestAnimationFrame = (cb) => { cuadroCb = cb; return 1; };
  globalThis.cancelAnimationFrame = () => {};
  const juego = Motor.crear(canvas, { limite: 27, gravedad: -24 });
  assert.equal(intentos.length, 2, 'usó el respaldo sin antialias');
  assert.equal(intentos[1][1].antialias, false);
  assert.equal(intentos[1][1].powerPreference, 'default');
  juego.plano({ x: 0, y: 0, z: 0, ancho: 62, profundo: 62, color: '#3f9e4d' });
  const jugador = juego.caja({ x: 0, y: 1, z: 18, ancho: 1, alto: 1.5, profundo: 1, color: '#2563eb', gravedad: true });
  juego.caja({ x: 0, y: 3, z: -14, ancho: 13, alto: 6, profundo: 7, color: '#1e3a5f', solido: true });
  juego.camara.x = 0; juego.camara.y = 8; juego.camara.z = 31;
  juego.camara.seguir(jugador, 13, 7);
  let actualizaciones = 0;
  juego.alActualizar(() => { actualizaciones++; });
  juego.iniciar(); // primer cuadro inmediato, sin esperar RAF
  assert.ok(dibujos >= 4, 'cielo + suelo + jugador + fortaleza dibujados: ' + dibujos);
  assert.equal(canvas.width, 390, 'canvas con tamaño real de móvil');
  assert.ok(cuadroCb, 'RAF programado');
  cuadroCb(performance.now() + 16);
  assert.equal(actualizaciones, 1, 'la lógica registrada corre en el cuadro');
  // Contexto perdido y restaurado (Android)
  let perdido = false, restaurado = false;
  juego.alPerderContexto(() => { perdido = true; });
  juego.alRestaurarContexto(() => { restaurado = true; });
  oyentes['webglcontextlost']({ preventDefault: () => {} });
  assert.equal(perdido, true);
  assert.equal(juego.dibujar(), false);
  const antes = dibujos;
  oyentes['webglcontextrestored']();
  assert.equal(restaurado, true);
  assert.equal(juego.contextoPerdido, false);
  assert.ok(dibujos > antes, 'redibuja al restaurar el contexto');
  juego.detener();
});


grupo('Pelota completa: reglas Brakvo conteo, bases, entradas y corredores', () => {
  const html = readFileSync(new URL('./docs/juego-3d.html', import.meta.url), 'utf8');
  // Jugadores humanoides y equipo completo, nada de emojis como producto.
  for (const rol of ['pitcher','catcher','primera','segunda','tercera','shortstop',
      'left','center','right','bateador','arbitro','corredor','en-espera']) {
    assert.ok(html.includes("'" + rol + "'"), 'falta jugador ' + rol);
  }
  for (const pieza of ['crearHumano','construirEstadioPelota','camaraBroadcast',
      'btn-esperar-pelota','btn-suave-pelota','btn-fuerte-pelota','panel-pelota',
      'publico','Pared del outfield','Gradas escalonadas','Torres de luces']) {
    assert.ok(html.includes(pieza), 'falta ' + pieza);
  }
  const clasica = readFileSync(new URL('./docs/juego-pelota.html', import.meta.url), 'utf8');
  assert.match(clasica, /juego-3d\.html\?plantilla=pelota/);
  assert.match(clasica, /clasica/);
  const hub = readFileSync(new URL('./docs/juegos.html', import.meta.url), 'utf8');
  assert.match(hub, /jugadores de verdad/);
  assert.match(hub, /juego-pelota\.html\?clasica=1/);

  function sesionPelota(codigo, eventos, en) {
    const cola = eventos.slice();
    let fin = '';
    const host = en ? {
      baseball_event: () => cola.length ? cola.shift() : 0,
      update_baseball_animation: () => null, show_baseball_message: () => null,
      show_baseball: () => null, sound: () => null,
      win: () => { fin = 'win'; }, lose: () => { fin = 'lose'; }
    } : {
      evento_pelota: () => cola.length ? cola.shift() : 0,
      actualizar_animacion_pelota: () => null, mostrar_mensaje_pelota: () => null,
      mostrar_pelota: () => null, sonido: () => null,
      ganar: () => { fin = 'ganar'; }, perder: () => { fin = 'perder'; }
    };
    const sesion = Brakvo.createSession(codigo, host);
    assert.equal(sesion.error, null, sesion.error);
    const fn = en ? 'update' : 'actualizar';
    for (let i = 0; i < eventos.length; i++) {
      const r = sesion.llamar(fn, [1 / 60]);
      assert.equal(r.error, null, 'evento ' + eventos[i] + ': ' + r.error);
    }
    return { sesion, fin: () => fin };
  }
  // ES: base por bolas + sencillo + jonrón = 3 carreras y gana por meta.
  let r = sesionPelota(extraerCodigo(html, 'CODIGO_PELOTA'), [1,1,1,1, 5, 8], false);
  assert.equal(r.sesion.variable('carreras'), 3);
  assert.equal(r.sesion.variable('base1'), 0);
  assert.equal(r.fin(), 'ganar');
  // ES: outs cambian entrada, foul con 2 strikes no poncha, fin de juego pierde.
  r = sesionPelota(extraerCodigo(html, 'CODIGO_PELOTA'),
    [9,9,9, 2,2,4,4,4, 3, 9, 9, 9,9,9], false);
  assert.equal(r.sesion.variable('entrada'), 3);
  assert.equal(r.sesion.variable('outs'), 3);
  assert.equal(r.fin(), 'perder');
  // ES: doble anota desde segunda, triple deja corredor en tercera.
  r = sesionPelota(extraerCodigo(html, 'CODIGO_PELOTA'), [1,1,1,1, 1,1,1,1, 6], false);
  assert.equal(r.sesion.variable('carreras'), 1, 'doble con bases en 1ra y 2da anota una');
  assert.equal(r.sesion.variable('base2'), 1);
  assert.equal(r.sesion.variable('base3'), 1);
  // EN: walk + double + single = 2 runs, batter left on first.
  r = sesionPelota(extraerCodigo(html, 'CODIGO_PELOTA_EN'), [1,1,1,1, 6, 5], true);
  assert.equal(r.sesion.variable('runs'), 2);
  assert.equal(r.sesion.variable('base1'), 1);
  assert.equal(r.sesion.variable('base2'), 0);
});

console.log('\n' + grupos + '/' + grupos + ' grupos de pruebas Brakvo Juegos OK');
