/* Brakvo Juegos — motor 3D potente pero liviano.
   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico.
   Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
   © 2026 Israel Requena Arzuaga. Todos los derechos reservados. Licencia Propietaria Brakvo.
   Motor WebGL propio, sin librerías ni CDN: shaders, luz, niebla, cielo,
   objetos procedurales, partículas, cámara, física simple, entrada y sonido.
   API en español: var juego = BrakvoJuegos.crear(canvas);
   juego.caja({x:0,y:1,z:0,color:'#f5b921'}); juego.alActualizar(function(dt){...});
   juego.iniciar(); */
'use strict';
(function (global) {

  /* ---------- Matemáticas (probables en Node) ---------- */
  function limitar(v, min, max) { return v < min ? min : (v > max ? max : v); }
  function distancia(a, b) {
    var dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  function colisionAABB(a, b) {
    return Math.abs(a.x - b.x) * 2 < (a.ancho + b.ancho) &&
           Math.abs(a.y - b.y) * 2 < (a.alto + b.alto) &&
           Math.abs(a.z - b.z) * 2 < (a.profundo + b.profundo);
  }
  function colisionEsferas(a, b) {
    var r = (a.radio || 0.5) + (b.radio || 0.5);
    return distancia(a, b) < r;
  }
  function colorRGB(c) {
    if (Array.isArray(c)) return [c[0] || 0, c[1] || 0, c[2] || 0];
    if (typeof c === 'number') return [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];
    var s = String(c || '#ffffff').replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var n = parseInt(s, 16);
    if (isNaN(n)) return [1, 1, 1];
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  /* ---------- Matrices 4x4 (columna-mayor, como WebGL) ---------- */
  function identidad() { return [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]; }
  function multiplicar(a, b) {
    var o = new Array(16);
    for (var c = 0; c < 4; c++) for (var f = 0; f < 4; f++) {
      o[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] +
                     a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3];
    }
    return o;
  }
  function perspectiva(fov, aspecto, cerca, lejos) {
    var f = 1 / Math.tan(fov / 2), nf = 1 / (cerca - lejos);
    return [f / aspecto,0,0,0, 0,f,0,0, 0,0,(lejos + cerca) * nf,-1, 0,0,2 * lejos * cerca * nf,0];
  }
  function mirar(ojo, centro, arriba) {
    var zx = ojo.x - centro.x, zy = ojo.y - centro.y, zz = ojo.z - centro.z;
    var zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    var xx = arriba.y * zz - arriba.z * zy, xy = arriba.z * zx - arriba.x * zz, xz = arriba.x * zy - arriba.y * zx;
    var xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx,yx,zx,0, xy,yy,zy,0, xz,yz,zz,0,
      -(xx * ojo.x + xy * ojo.y + xz * ojo.z),
      -(yx * ojo.x + yy * ojo.y + yz * ojo.z),
      -(zx * ojo.x + zy * ojo.y + zz * ojo.z), 1];
  }
  function modelo(o) {
    var cx = Math.cos(o.rotX), sx = Math.sin(o.rotX);
    var cy = Math.cos(o.rotY), sy = Math.sin(o.rotY);
    var cz = Math.cos(o.rotZ), sz = Math.sin(o.rotZ);
    var rx = [1,0,0,0, 0,cx,sx,0, 0,-sx,cx,0, 0,0,0,1];
    var ry = [cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, 0,0,0,1];
    var rz = [cz,sz,0,0, -sz,cz,0,0, 0,0,1,0, 0,0,0,1];
    var e = o.escala;
    var esc = [o.ancho * e,0,0,0, 0,o.alto * e,0,0, 0,0,o.profundo * e,0, 0,0,0,1];
    var tras = identidad(); tras[12] = o.x; tras[13] = o.y; tras[14] = o.z;
    return multiplicar(tras, multiplicar(ry, multiplicar(rx, multiplicar(rz, esc))));
  }

  /* ---------- Geometrías procedurales: posición + normal ---------- */
  function geometriaCaja() {
    var caras = [
      [[0,0,1],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]],
      [[0,0,-1],[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]],
      [[1,0,0],[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]],
      [[-1,0,0],[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]],
      [[0,1,0],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]],
      [[0,-1,0],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]
    ];
    var v = [];
    caras.forEach(function (cara) {
      var n = cara[0], p = cara.slice(1);
      [0,1,2,0,2,3].forEach(function (i) { v.push(p[i][0], p[i][1], p[i][2], n[0], n[1], n[2]); });
    });
    return v;
  }
  function geometriaEsfera() {
    var v = [], lat = 12, lon = 16;
    function punto(i, j) {
      var t = i / lat * Math.PI, p = j / lon * Math.PI * 2;
      return [Math.sin(t) * Math.cos(p) / 2, Math.cos(t) / 2, Math.sin(t) * Math.sin(p) / 2];
    }
    for (var i = 0; i < lat; i++) for (var j = 0; j < lon; j++) {
      var a = punto(i, j), b = punto(i, j + 1), c = punto(i + 1, j + 1), d = punto(i + 1, j);
      [a, d, c, a, c, b].forEach(function (p) { v.push(p[0], p[1], p[2], p[0] * 2, p[1] * 2, p[2] * 2); });
    }
    return v;
  }
  function geometriaCilindro(cono) {
    var v = [], seg = 16, rArriba = cono ? 0 : 0.5;
    for (var j = 0; j < seg; j++) {
      var a0 = j / seg * Math.PI * 2, a1 = (j + 1) / seg * Math.PI * 2;
      var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      var pendiente = cono ? 0.5 : 0;
      function nrm(c, s) { var l = Math.hypot(c, pendiente, s); return [c / l, pendiente / l, s / l]; }
      var n0 = nrm(c0, s0), n1 = nrm(c1, s1);
      var quad = [
        [[c0 / 2, -0.5, s0 / 2], n0], [[c1 / 2, -0.5, s1 / 2], n1],
        [[c1 * rArriba, 0.5, s1 * rArriba], n1], [[c0 * rArriba, 0.5, s0 * rArriba], n0]
      ];
      [0,1,2,0,2,3].forEach(function (i) { v.push(quad[i][0][0], quad[i][0][1], quad[i][0][2], quad[i][1][0], quad[i][1][1], quad[i][1][2]); });
      if (!cono) { /* tapa superior */
        v.push(0,0.5,0, 0,1,0, c0/2,0.5,s0/2, 0,1,0, c1/2,0.5,s1/2, 0,1,0);
      }
      v.push(0,-0.5,0, 0,-1,0, c1/2,-0.5,s1/2, 0,-1,0, c0/2,-0.5,s0/2, 0,-1,0);
    }
    return v;
  }
  function geometriaPlano() {
    var v = [], p = [[-.5,0,.5],[.5,0,.5],[.5,0,-.5],[-.5,0,-.5]];
    [0,1,2,0,2,3].forEach(function (i) { v.push(p[i][0], p[i][1], p[i][2], 0, 1, 0); });
    return v;
  }

  var VS = [
    'attribute vec3 pos; attribute vec3 nor;',
    'uniform mat4 mvp; uniform mat4 modelo;',
    'varying vec3 vNor; varying vec3 vMundo; varying float vY;',
    'void main(){ vec4 m = modelo * vec4(pos,1.0); vMundo = m.xyz; vY = pos.y;',
    ' vNor = normalize(mat3(modelo) * nor); gl_Position = mvp * vec4(pos,1.0); }'
  ].join('\n');
  var FS = [
    'precision mediump float;',
    'uniform vec3 color; uniform vec3 emisivo; uniform vec3 luzDir; uniform float ambiente;',
    'uniform vec3 nieblaColor; uniform vec2 niebla; uniform vec3 camaraPos;',
    'uniform float esCielo; uniform vec3 cieloArriba; uniform vec3 cieloAbajo;',
    'varying vec3 vNor; varying vec3 vMundo; varying float vY;',
    'void main(){',
    ' if(esCielo > 0.5){ float t = clamp(vY * 2.0 + 0.35, 0.0, 1.0);',
    '   gl_FragColor = vec4(mix(cieloAbajo, cieloArriba, t), 1.0); return; }',
    ' vec3 n = normalize(vNor);',
    ' float difusa = max(dot(n, normalize(luzDir)), 0.0);',
    ' vec3 vista = normalize(camaraPos - vMundo);',
    ' vec3 reflejo = reflect(-normalize(luzDir), n);',
    ' float brillo = pow(max(dot(vista, reflejo), 0.0), 28.0) * 0.35;',
    ' vec3 c = color * (ambiente + difusa * 0.95) + emisivo + brillo;',
    ' float dist = length(camaraPos - vMundo);',
    ' float f = smoothstep(niebla.x, niebla.y, dist);',
    ' gl_FragColor = vec4(mix(c, nieblaColor, f), 1.0); }'
  ].join('\n');
  var VS_P = [
    'attribute vec3 pos; attribute vec3 col; attribute float tam;',
    'uniform mat4 vp; varying vec3 vCol;',
    'void main(){ vCol = col; vec4 p = vp * vec4(pos,1.0);',
    ' gl_PointSize = min(tam * 140.0 / max(1.0, -p.z), 42.0); gl_Position = p; }'
  ].join('\n');
  var FS_P = [
    'precision mediump float; varying vec3 vCol;',
    'void main(){ vec2 d = gl_PointCoord - 0.5; if(dot(d,d) > 0.25) discard;',
    ' gl_FragColor = vec4(vCol, 1.0); }'
  ].join('\n');

  function compilar(gl, tipo, fuente) {
    var sh = gl.createShader(tipo);
    gl.shaderSource(sh, fuente); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  }
  function programa(gl, vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compilar(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compilar(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  var siguienteId = 1;
  function Objeto(tipo, op) {
    op = op || {};
    this.id = siguienteId++;
    this.tipo = tipo;
    this.x = op.x || 0; this.y = op.y || 0; this.z = op.z || 0;
    this.ancho = op.ancho != null ? op.ancho : (op.radio ? op.radio * 2 : 1);
    this.alto = op.alto != null ? op.alto : (op.radio ? op.radio * 2 : 1);
    this.profundo = op.profundo != null ? op.profundo : (op.radio ? op.radio * 2 : 1);
    this.radio = op.radio != null ? op.radio : Math.max(this.ancho, this.alto, this.profundo) / 2;
    this.rotX = op.rotX || 0; this.rotY = op.rotY || 0; this.rotZ = op.rotZ || 0;
    this.escala = op.escala || 1;
    this.color = colorRGB(op.color || '#ffffff');
    this.emisivo = colorRGB(op.emisivo || '#000000');
    this.vx = 0; this.vy = 0; this.vz = 0;
    this.gravedad = !!op.gravedad;
    this.solido = !!op.solido;
    this.visible = op.visible !== false;
    this.nombre = op.nombre || '';
    this.datos = op.datos || {};
    this.eliminado = false;
  }
  Objeto.prototype.mover = function (x, y, z) { this.x = x; this.y = y; this.z = z; return this; };
  Objeto.prototype.moverPor = function (dx, dy, dz) { this.x += dx; this.y += dy; this.z += dz; return this; };
  Objeto.prototype.girar = function (rx, ry, rz) { this.rotX += rx || 0; this.rotY += ry || 0; this.rotZ += rz || 0; return this; };
  Objeto.prototype.ponerColor = function (c) { this.color = colorRGB(c); return this; };
  Objeto.prototype.ponerEscala = function (e) { this.escala = e; return this; };
  Objeto.prototype.velocidad = function (vx, vy, vz) { this.vx = vx; this.vy = vy; this.vz = vz; return this; };
  Objeto.prototype.eliminar = function () { this.eliminado = true; this.visible = false; };

  /* Contexto WebGL con respaldos para Android: primero bonito (antialias),
     luego liviano (sin antialias, potencia por defecto) y por último el
     nombre experimental viejo. Nunca lienzo mudo: si todo falla, crear()
     lanza un error claro que la página muestra en pantalla. */
  function obtenerContextoGL(canvas) {
    var intentos = [
      ['webgl', { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance' }],
      ['webgl', { antialias: false, alpha: false, depth: true, stencil: false, powerPreference: 'default' }],
      ['experimental-webgl', { antialias: false, alpha: false, depth: true, stencil: false }],
      ['experimental-webgl', undefined]
    ];
    for (var i = 0; i < intentos.length; i++) {
      try {
        var ctx = intentos[i][1] ? canvas.getContext(intentos[i][0], intentos[i][1])
                                  : canvas.getContext(intentos[i][0]);
        if (ctx) return ctx;
      } catch (e) { /* sigue con el próximo intento */ }
    }
    return null;
  }

  function crear(canvas, opciones) {
    opciones = opciones || {};
    var gl = null, prog = null, progP = null, loc = {}, locP = {};
    var geometrias = {}, bufParticulas = null;
    function iniciarGL(nuevoGl) {
      gl = nuevoGl;
      prog = programa(gl, VS, FS);
      progP = programa(gl, VS_P, FS_P);
      loc = {};
      ['pos','nor'].forEach(function (n) { loc[n] = gl.getAttribLocation(prog, n); });
      ['mvp','modelo','color','emisivo','luzDir','ambiente','nieblaColor','niebla','camaraPos','esCielo','cieloArriba','cieloAbajo']
        .forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
      locP = { pos: gl.getAttribLocation(progP, 'pos'), col: gl.getAttribLocation(progP, 'col'),
        tam: gl.getAttribLocation(progP, 'tam'), vp: gl.getUniformLocation(progP, 'vp') };
      geometrias = {};
      [['caja', geometriaCaja], ['esfera', geometriaEsfera],
       ['cilindro', function () { return geometriaCilindro(false); }],
       ['cono', function () { return geometriaCilindro(true); }],
       ['plano', geometriaPlano]].forEach(function (par) {
        var datos = new Float32Array(par[1]());
        var buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
        geometrias[par[0]] = { buf: buf, vertices: datos.length / 6 };
      });
      bufParticulas = gl.createBuffer();
      if (typeof juego !== 'undefined' && juego) juego.gl = gl;
    }
    var contextoInicial = obtenerContextoGL(canvas);
    if (!contextoInicial) {
      throw new Error('Este navegador no pudo abrir WebGL (el dibujo 3D). ' +
        'Prueba recargar la página, cerrar otras pestañas o actualizar Chrome. ' +
        'El curso, Brakvo Fácil y la Pelota clásica siguen funcionando sin 3D.');
    }
    iniciarGL(contextoInicial);

    var juego = {
      canvas: canvas, gl: gl, objetos: [], particulas: [],
      tiempo: 0, fps: 60, pausado: false, corriendo: false,
      gravedad: opciones.gravedad != null ? opciones.gravedad : -22,
      sueloY: opciones.sueloY != null ? opciones.sueloY : 0,
      limite: opciones.limite || 0,
      _alActualizar: null, _ultimo: 0, _raf: 0, _fpsAcum: 0, _fpsN: 0, _fpsTiempo: 0,
      contextoPerdido: false, _alPerderContexto: null, _alRestaurarContexto: null,
      _alError: null, _errorReportado: false,
      _calidadTiempo: 0,
      pixelRatio: Math.min(global.devicePixelRatio || 1, 2),
      pixelRatioMax: Math.min(global.devicePixelRatio || 1, 2),
      luz: { direccion: [0.5, 0.85, 0.35], ambiente: 0.38 },
      niebla: { color: colorRGB('#a8d8f0'), cerca: 45, lejos: 130 },
      cielo: { arriba: colorRGB('#2f7fd0'), abajo: colorRGB('#cfeeff') },
      camara: {
        x: 0, y: 8, z: 16, objetivoX: 0, objetivoY: 1.5, objetivoZ: 0,
        siguiendo: null, distancia: 13, altura: 7, angulo: 0.6,
        seguir: function (obj, distancia, altura) {
          this.siguiendo = obj;
          if (distancia) this.distancia = distancia;
          if (altura) this.altura = altura;
        },
        mirarA: function (x, y, z) { this.objetivoX = x; this.objetivoY = y; this.objetivoZ = z; this.siguiendo = null; }
      },
      entrada: { teclas: {}, ejeX: 0, ejeZ: 0, salto: false, _saltoPedido: false,
        tecla: function (nombre) { return !!this.teclas[String(nombre).toLowerCase()]; },
        consumirSalto: function () { var s = this._saltoPedido; this._saltoPedido = false; return s; } },
      sonido: null
    };

    /* Sonido WebAudio: se crea tras el primer toque/tecla (regla del navegador). */
    var audioCtx = null;
    function asegurarAudio() {
      if (!audioCtx && (global.AudioContext || global.webkitAudioContext)) {
        audioCtx = new (global.AudioContext || global.webkitAudioContext)();
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    }
    juego.sonido = {
      tono: function (frecuencia, duracion, tipo, volumen, retraso) {
        var ctx = asegurarAudio(); if (!ctx) return;
        var t = ctx.currentTime + (retraso || 0);
        var osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = tipo || 'sine'; osc.frequency.setValueAtTime(frecuencia, t);
        g.gain.setValueAtTime(volumen || 0.12, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (duracion || 0.15));
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + (duracion || 0.15) + 0.02);
      },
      recoger: function () { this.tono(880, 0.1, 'sine', 0.14); this.tono(1318, 0.16, 'sine', 0.14, 0.07); },
      choque: function () { this.tono(140, 0.25, 'sawtooth', 0.14); this.tono(90, 0.3, 'square', 0.08, 0.03); },
      salto: function () { this.tono(420, 0.14, 'triangle', 0.1); this.tono(720, 0.12, 'triangle', 0.08, 0.06); },
      ganar: function () { var s = this; [523,659,784,1046].forEach(function (f, i) { s.tono(f, 0.22, 'triangle', 0.14, i * 0.13); }); },
      perder: function () { var s = this; [392,330,262,196].forEach(function (f, i) { s.tono(f, 0.26, 'triangle', 0.13, i * 0.16); }); }
    };

    function agregar(tipo, op) {
      var o = new Objeto(tipo, op);
      juego.objetos.push(o);
      return o;
    }
    juego.caja = function (op) { return agregar('caja', op); };
    juego.esfera = function (op) { return agregar('esfera', op); };
    juego.cilindro = function (op) { return agregar('cilindro', op); };
    juego.cono = function (op) { return agregar('cono', op); };
    juego.plano = function (op) { return agregar('plano', op); };
    juego.escena = {
      objetos: juego.objetos,
      agregar: function (o) { juego.objetos.push(o); return o; },
      limpiar: function () { juego.objetos.length = 0; juego.particulas.length = 0; },
      buscar: function (nombre) {
        for (var i = 0; i < juego.objetos.length; i++) if (juego.objetos[i].nombre === nombre) return juego.objetos[i];
        return null;
      }
    };
    juego.ponerCielo = function (arriba, abajo) { juego.cielo.arriba = colorRGB(arriba); juego.cielo.abajo = colorRGB(abajo); };
    juego.ponerNiebla = function (color, cerca, lejos) {
      juego.niebla.color = colorRGB(color);
      if (cerca != null) juego.niebla.cerca = cerca;
      if (lejos != null) juego.niebla.lejos = lejos;
    };
    juego.ponerLuz = function (x, y, z, ambiente) {
      juego.luz.direccion = [x, y, z];
      if (ambiente != null) juego.luz.ambiente = ambiente;
    };
    juego.explosion = function (x, y, z, color, cantidad) {
      var c = colorRGB(color || '#f5b921');
      cantidad = Math.min(cantidad || 26, 120);
      for (var i = 0; i < cantidad; i++) {
        var a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5;
        juego.particulas.push({ x: x, y: y, z: z, vx: Math.cos(a) * v, vy: 3 + Math.random() * 5,
          vz: Math.sin(a) * v, vida: 0.7 + Math.random() * 0.6, color: c, tam: 0.5 + Math.random() * 0.8 });
      }
      if (juego.particulas.length > 600) juego.particulas.splice(0, juego.particulas.length - 600);
    };
    juego.colisionan = function (a, b) {
      if (a.tipo === 'esfera' || b.tipo === 'esfera') return colisionEsferas(a, b);
      return colisionAABB(a, b);
    };
    juego.alActualizar = function (fn) { juego._alActualizar = fn; };
    juego.alPerderContexto = function (fn) { juego._alPerderContexto = fn; };
    juego.alRestaurarContexto = function (fn) { juego._alRestaurarContexto = fn; };
    juego.alError = function (fn) { juego._alError = fn; };
    function reportarError(e) {
      if (typeof console !== 'undefined' && console.error) console.error(e);
      if (juego._alError && !juego._errorReportado) {
        juego._errorReportado = true;
        try { juego._alError(e); } catch (e2) { /* el aviso nunca rompe el juego */ }
      }
    }
    juego._reportarError = reportarError;
    /* Android puede quitar el contexto WebGL (memoria, otra app, GPU).
       Se avisa en pantalla y al volver se recrean shaders y buffers. */
    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      juego.contextoPerdido = true;
      if (juego._raf) global.cancelAnimationFrame(juego._raf);
      if (juego._alPerderContexto) juego._alPerderContexto();
    });
    canvas.addEventListener('webglcontextrestored', function () {
      try {
        iniciarGL(obtenerContextoGL(canvas) || gl);
        juego.contextoPerdido = false;
        juego._errorReportado = false;
        redimensionar();
        dibujar();
        if (juego._alRestaurarContexto) juego._alRestaurarContexto();
        if (juego.corriendo) {
          juego._ultimo = performance.now();
          juego._raf = global.requestAnimationFrame(cuadro);
        }
      } catch (e) { reportarError(e); }
    });

    /* Entrada: teclado */
    function esTeclaJuego(k) {
      return ['arrowup','arrowdown','arrowleft','arrowright',' '].indexOf(k) !== -1;
    }
    global.addEventListener('keydown', function (e) {
      var k = e.key.toLowerCase();
      juego.entrada.teclas[k] = true;
      if (k === ' ' && !e.repeat) juego.entrada._saltoPedido = true;
      if (juego.corriendo && esTeclaJuego(k)) e.preventDefault();
      asegurarAudio();
    });
    global.addEventListener('keyup', function (e) { juego.entrada.teclas[e.key.toLowerCase()] = false; });

    /* Entrada: órbita con mouse/dedo sobre el canvas */
    var arrastrando = null;
    canvas.addEventListener('pointerdown', function (e) {
      arrastrando = { x: e.clientX, y: e.clientY };
      asegurarAudio();
    });
    global.addEventListener('pointermove', function (e) {
      if (!arrastrando) return;
      juego.camara.angulo -= (e.clientX - arrastrando.x) * 0.005;
      juego.camara.altura = limitar(juego.camara.altura + (e.clientY - arrastrando.y) * 0.03, 2.5, 18);
      arrastrando = { x: e.clientX, y: e.clientY };
    });
    global.addEventListener('pointerup', function () { arrastrando = null; });

    /* Joystick táctil + botón de salto (se crean si se pide) */
    juego.crearControlesTactiles = function () {
      var padre = canvas.parentElement;
      if (!padre || juego._controles) return;
      if (getComputedStyle(padre).position === 'static') padre.style.position = 'relative';
      var base = document.createElement('div');
      base.setAttribute('aria-label', 'Joystick para moverse');
      base.style.cssText = 'position:absolute;left:16px;bottom:16px;width:118px;height:118px;border-radius:50%;' +
        'background:rgba(8,28,52,.35);border:2px solid rgba(255,255,255,.55);touch-action:none;z-index:5';
      var pomo = document.createElement('div');
      pomo.style.cssText = 'position:absolute;left:34px;top:34px;width:50px;height:50px;border-radius:50%;' +
        'background:rgba(245,185,33,.92);border:2px solid #fff;pointer-events:none';
      base.appendChild(pomo); padre.appendChild(base);
      var boton = document.createElement('button');
      boton.type = 'button'; boton.textContent = '⬆ Saltar';
      boton.style.cssText = 'position:absolute;right:16px;bottom:28px;min-width:92px;min-height:56px;border-radius:999px;' +
        'border:2px solid #fff;background:rgba(8,28,52,.72);color:#fff;font-weight:800;font-size:1rem;touch-action:none;z-index:5';
      padre.appendChild(boton);
      juego._controles = { base: base, boton: boton };
      var activo = null;
      function moverJoystick(e) {
        var r = base.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        var d = Math.hypot(dx, dy), max = 40;
        if (d > max) { dx = dx / d * max; dy = dy / d * max; }
        pomo.style.left = (34 + dx) + 'px'; pomo.style.top = (34 + dy) + 'px';
        juego.entrada.ejeX = dx / max; juego.entrada.ejeZ = dy / max;
      }
      base.addEventListener('pointerdown', function (e) { activo = e.pointerId; base.setPointerCapture(activo); moverJoystick(e); asegurarAudio(); e.preventDefault(); });
      base.addEventListener('pointermove', function (e) { if (e.pointerId === activo) moverJoystick(e); });
      function soltar() { activo = null; pomo.style.left = '34px'; pomo.style.top = '34px'; juego.entrada.ejeX = 0; juego.entrada.ejeZ = 0; }
      base.addEventListener('pointerup', soltar);
      base.addEventListener('pointercancel', soltar);
      boton.addEventListener('pointerdown', function (e) { juego.entrada._saltoPedido = true; asegurarAudio(); e.preventDefault(); });
    };
    if (opciones.controlesTactiles) juego.crearControlesTactiles();

    function redimensionar() {
      var ancho = canvas.clientWidth || (canvas.parentElement && canvas.parentElement.clientWidth) || 960;
      var alto = canvas.clientHeight || 540;
      var w = Math.max(1, Math.round(ancho * juego.pixelRatio));
      var h = Math.max(1, Math.round(alto * juego.pixelRatio));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    if (global.ResizeObserver) new ResizeObserver(redimensionar).observe(canvas);
    global.addEventListener('resize', redimensionar);

    function fisica(dt) {
      for (var i = 0; i < juego.objetos.length; i++) {
        var o = juego.objetos[i];
        if (o.eliminado) continue;
        if (o.gravedad) o.vy += juego.gravedad * dt;
        if (o.vx || o.vy || o.vz) {
          o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
          var piso = juego.sueloY + o.alto * o.escala / 2;
          if (o.gravedad && o.y < piso) { o.y = piso; o.vy = 0; o.enSuelo = true; }
          else if (o.gravedad) o.enSuelo = false;
          if (juego.limite) {
            o.x = limitar(o.x, -juego.limite, juego.limite);
            o.z = limitar(o.z, -juego.limite, juego.limite);
          }
          /* Colisión AABB contra sólidos: empuja fuera por el eje menor. */
          for (var j = 0; j < juego.objetos.length; j++) {
            var s = juego.objetos[j];
            if (s === o || !s.solido || s.eliminado) continue;
            if (!colisionAABB(o, s)) continue;
            var dx = o.x - s.x, dz = o.z - s.z, dy = o.y - s.y;
            var px = (o.ancho + s.ancho) / 2 - Math.abs(dx);
            var pz = (o.profundo + s.profundo) / 2 - Math.abs(dz);
            var py = (o.alto + s.alto) / 2 - Math.abs(dy);
            if (py <= px && py <= pz && dy > 0) { o.y = s.y + (o.alto + s.alto) / 2; o.vy = Math.max(o.vy, 0); o.enSuelo = true; }
            else if (px < pz) o.x = s.x + (dx >= 0 ? 1 : -1) * (o.ancho + s.ancho) / 2;
            else o.z = s.z + (dz >= 0 ? 1 : -1) * (o.profundo + s.profundo) / 2;
          }
        }
      }
      for (var k = juego.particulas.length - 1; k >= 0; k--) {
        var p = juego.particulas[k];
        p.vida -= dt;
        if (p.vida <= 0) { juego.particulas.splice(k, 1); continue; }
        p.vy += juego.gravedad * 0.55 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < juego.sueloY + 0.05) { p.y = juego.sueloY + 0.05; p.vy *= -0.45; }
      }
    }
    juego.fisica = fisica;

    function dibujar() {
      if (juego.contextoPerdido || (gl.isContextLost && gl.isContextLost())) return false;
      redimensionar();
      var cam = juego.camara;
      if (cam.siguiendo) {
        var t = cam.siguiendo;
        cam.objetivoX = t.x; cam.objetivoY = t.y + 1.2; cam.objetivoZ = t.z;
        var metaX = t.x + Math.sin(cam.angulo) * cam.distancia;
        var metaZ = t.z + Math.cos(cam.angulo) * cam.distancia;
        var metaY = t.y + cam.altura;
        cam.x += (metaX - cam.x) * 0.08;
        cam.y += (metaY - cam.y) * 0.08;
        cam.z += (metaZ - cam.z) * 0.08;
      }
      var aspecto = canvas.width / Math.max(1, canvas.height);
      var proy = perspectiva(1.05, aspecto, 0.1, 400);
      var vista = mirar(cam, { x: cam.objetivoX, y: cam.objetivoY, z: cam.objetivoZ }, { x: 0, y: 1, z: 0 });
      var vp = multiplicar(proy, vista);

      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(juego.cielo.abajo[0], juego.cielo.abajo[1], juego.cielo.abajo[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(prog);
      gl.uniform3fv(loc.luzDir, juego.luz.direccion);
      gl.uniform1f(loc.ambiente, juego.luz.ambiente);
      gl.uniform3fv(loc.nieblaColor, juego.niebla.color);
      gl.uniform2f(loc.niebla, juego.niebla.cerca, juego.niebla.lejos);
      gl.uniform3f(loc.camaraPos, cam.x, cam.y, cam.z);
      gl.uniform3fv(loc.cieloArriba, juego.cielo.arriba);
      gl.uniform3fv(loc.cieloAbajo, juego.cielo.abajo);

      function dibujarObjeto(o, esCielo) {
        var geo = geometrias[o.tipo] || geometrias.caja;
        gl.bindBuffer(gl.ARRAY_BUFFER, geo.buf);
        gl.enableVertexAttribArray(loc.pos);
        gl.enableVertexAttribArray(loc.nor);
        gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 24, 0);
        gl.vertexAttribPointer(loc.nor, 3, gl.FLOAT, false, 24, 12);
        var m = modelo(o);
        gl.uniformMatrix4fv(loc.modelo, false, m);
        gl.uniformMatrix4fv(loc.mvp, false, multiplicar(vp, m));
        gl.uniform3fv(loc.color, o.color);
        gl.uniform3fv(loc.emisivo, o.emisivo);
        gl.uniform1f(loc.esCielo, esCielo ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, geo.vertices);
      }
      /* Cielo: esfera grande centrada en la cámara, sin escribir profundidad. */
      gl.depthMask(false);
      dibujarObjeto({ tipo: 'esfera', x: cam.x, y: cam.y, z: cam.z, ancho: 340, alto: 340, profundo: 340,
        rotX: 0, rotY: 0, rotZ: 0, escala: 1, color: [1,1,1], emisivo: [0,0,0] }, true);
      gl.depthMask(true);
      gl.clear(gl.DEPTH_BUFFER_BIT);

      for (var i = 0; i < juego.objetos.length; i++) {
        var o = juego.objetos[i];
        if (!o.visible || o.eliminado) continue;
        dibujarObjeto(o, false);
      }
      gl.disableVertexAttribArray(loc.pos);
      gl.disableVertexAttribArray(loc.nor);

      if (juego.particulas.length) {
        var datos = new Float32Array(juego.particulas.length * 7);
        juego.particulas.forEach(function (p, idx) {
          datos.set([p.x, p.y, p.z, p.color[0], p.color[1], p.color[2], p.tam], idx * 7);
        });
        gl.useProgram(progP);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufParticulas);
        gl.bufferData(gl.ARRAY_BUFFER, datos, gl.DYNAMIC_DRAW);
        gl.enableVertexAttribArray(locP.pos);
        gl.enableVertexAttribArray(locP.col);
        gl.enableVertexAttribArray(locP.tam);
        gl.vertexAttribPointer(locP.pos, 3, gl.FLOAT, false, 28, 0);
        gl.vertexAttribPointer(locP.col, 3, gl.FLOAT, false, 28, 12);
        gl.vertexAttribPointer(locP.tam, 1, gl.FLOAT, false, 28, 24);
        gl.uniformMatrix4fv(locP.vp, false, vp);
        gl.drawArrays(gl.POINTS, 0, juego.particulas.length);
        gl.disableVertexAttribArray(locP.pos);
        gl.disableVertexAttribArray(locP.col);
        gl.disableVertexAttribArray(locP.tam);
      }
      return true;
    }
    juego.dibujar = dibujar;

    function cuadro(ahora) {
      if (!juego.corriendo) return;
      juego._raf = global.requestAnimationFrame(cuadro);
      var dt = Math.min(0.05, (ahora - juego._ultimo) / 1000 || 0.016);
      juego._ultimo = ahora;
      if (juego.pausado) { dibujar(); return; }
      juego.tiempo += dt;
      juego._fpsAcum += dt; juego._fpsN++; juego._fpsTiempo += dt;
      if (juego._fpsTiempo >= 0.5) {
        juego.fps = Math.round(juego._fpsN / juego._fpsAcum);
        juego._fpsAcum = 0; juego._fpsN = 0; juego._fpsTiempo = 0;
        /* Calidad automática: baja resolución si el celular no da abasto. */
        juego._calidadTiempo += 0.5;
        if (juego._calidadTiempo >= 2) {
          juego._calidadTiempo = 0;
          if (juego.fps < 42 && juego.pixelRatio > 1) {
            juego.pixelRatio = Math.max(1, juego.pixelRatio - 0.35);
          } else if (juego.fps > 57 && juego.pixelRatio < juego.pixelRatioMax) {
            juego.pixelRatio = Math.min(juego.pixelRatioMax, juego.pixelRatio + 0.2);
          }
        }
        if (juego.alCambiarFPS) juego.alCambiarFPS(juego.fps);
      }
      try {
        if (juego._alActualizar) juego._alActualizar(dt);
        fisica(dt);
        dibujar();
        juego._errorReportado = false;
      } catch (e) {
        juego.pausado = true;
        reportarError(e);
      }
    }
    juego.iniciar = function () {
      if (juego.corriendo) return;
      juego.corriendo = true; juego.pausado = false;
      juego._ultimo = performance.now();
      /* Primer cuadro inmediato: cielo, suelo y fortaleza visibles aunque
         el siguiente cuadro tarde o la lógica del juego falle. */
      try { dibujar(); } catch (e) { reportarError(e); throw e; }
      juego._raf = global.requestAnimationFrame(cuadro);
    };
    juego.pausar = function () { juego.pausado = true; };
    juego.reanudar = function () { juego.pausado = false; juego._ultimo = performance.now(); };
    juego.detener = function () {
      juego.corriendo = false;
      if (juego._raf) global.cancelAnimationFrame(juego._raf);
    };
    redimensionar();
    return juego;
  }

  var api = {
    crear: crear,
    Objeto: Objeto,
    matematicas: { limitar: limitar, distancia: distancia, colisionAABB: colisionAABB,
      colisionEsferas: colisionEsferas, colorRGB: colorRGB }
  };
  global.BrakvoJuegos = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
