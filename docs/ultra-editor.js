/* Brakvo Ultra — editor visual + WebGPU/WebGL2 + LOD + carga por pedazos.
   Sin dependencias, móvil primero. No dibuja 3D por su cuenta: pone marcadores
   sobre el lienzo y avisa al motor (callback/evento) pa' que pinte los objetos.
   Uso: BrakvoUltraEditor.montar({ onEstado, onObjetos })  — ver reporte/API. */
(function (global) {
'use strict';

/* ---------- constantes ---------- */
var TIPOS = {
  arbol:  { icono: '🌳', nombre: 'Árbol',  y: 0 },
  roca:   { icono: '🪨', nombre: 'Roca',   y: 0 },
  luz:    { icono: '💡', nombre: 'Luz',    y: 2.2 },
  moneda: { icono: '🪙', nombre: 'Moneda', y: 1 },
  rampa:  { icono: '🛝', nombre: 'Rampa',  y: 0 }
};
var PRESETS = ['campo_atardecer', 'campo_dia', 'bambu', 'noche_neon'];
var MAX_OBJETOS = 60;
/* Mismos niveles que ultra.html (dpr/sombra/hierba/part) + distancia LOD. */
var NIVELES_LOD = [
  { nombre: 'Ligera', dpr: 0.65, sombra: 512,  hierba: 2,  particulas: 200, maxDist: 70 },
  { nombre: 'Media',  dpr: 0.9,  sombra: 1024, hierba: 5,  particulas: 220, maxDist: 110 },
  { nombre: 'Alta',   dpr: 1.25, sombra: 2048, hierba: 9,  particulas: 420, maxDist: 160 },
  { nombre: 'Ultra',  dpr: 1.6,  sombra: 2048, hierba: 14, particulas: 600, maxDist: 220 }
];
var LIMITES = { sol: [0.4, 1.8], niebla: [0, 1], velocidad: [8, 42], x: [-10, 10], z: [-70, -5] };

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function num(v, def) { var n = Number(v); return isFinite(n) ? n : def; }
function red(v) { return Math.round(v * 100) / 100; }
var contadorId = 0;
function nuevoId() { return 'o' + (++contadorId) + Date.now().toString(36); }

function estadoPorDefecto() {
  return { v: 1, preset: 'campo_atardecer', sol: 1.15, niebla: 0.35,
           velocidad: 24, calidad: -1, objetos: [] }; /* calidad -1 = Auto */
}

/* Valida y recorta TODO lo que venga de URL/código: nunca confiar en el enlace. */
function validarEstado(e) {
  var d = estadoPorDefecto(), s = (e && typeof e === 'object') ? e : {};
  var out = {
    v: 1,
    preset: PRESETS.indexOf(s.preset) >= 0 ? s.preset : d.preset,
    sol: red(clamp(num(s.sol, d.sol), LIMITES.sol[0], LIMITES.sol[1])),
    niebla: red(clamp(num(s.niebla, d.niebla), LIMITES.niebla[0], LIMITES.niebla[1])),
    velocidad: Math.round(clamp(num(s.velocidad, d.velocidad), LIMITES.velocidad[0], LIMITES.velocidad[1])),
    calidad: clamp(Math.round(num(s.calidad, -1)), -1, 3),
    objetos: []
  };
  var lista = Array.isArray(s.objetos) ? s.objetos : [];
  for (var i = 0; i < lista.length && out.objetos.length < MAX_OBJETOS; i++) {
    var o = lista[i] || {};
    if (!TIPOS[o.tipo]) continue;
    out.objetos.push({
      id: typeof o.id === 'string' && o.id ? o.id.slice(0, 24) : nuevoId(),
      tipo: o.tipo,
      x: red(clamp(num(o.x, 0), LIMITES.x[0], LIMITES.x[1])),
      z: red(clamp(num(o.z, -25), LIMITES.z[0], LIMITES.z[1])),
      y: TIPOS[o.tipo].y,
      rot: red(clamp(num(o.rot, 0), -Math.PI, Math.PI)),
      esc: red(clamp(num(o.esc, 1), 0.5, 2.5))
    });
  }
  return out;
}

/* ---------- estado <-> URL (compacto, sin servidor, $0) ---------- */
function aBase64Url(texto) {
  var b64 = (typeof btoa === 'function')
    ? btoa(unescape(encodeURIComponent(texto)))
    : Buffer.from(texto, 'utf8').toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function deBase64Url(s) {
  var b64 = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  if (typeof atob === 'function') return decodeURIComponent(escape(atob(b64)));
  return Buffer.from(b64, 'base64').toString('utf8');
}
/* Claves cortas pa' enlace corto: p,s,n,vel,q,o=[[tipo,x,z,rot?,esc?],...] */
function serializar(estado) {
  var e = validarEstado(estado);
  var corto = { v: 1, p: e.preset, s: e.sol, n: e.niebla, vel: e.velocidad, q: e.calidad,
    o: e.objetos.map(function (o) {
      var f = [o.tipo, o.x, o.z];
      if (o.rot || o.esc !== 1) f.push(o.rot, o.esc);
      return f;
    }) };
  return aBase64Url(JSON.stringify(corto));
}
function deserializar(texto) {
  if (!texto) return null;
  var s = String(texto);
  var m = s.match(/[#?&]u=([^&#]+)/) || s.match(/^u=([^&#]+)/);
  if (m) s = decodeURIComponent(m[1]);
  try {
    var c = JSON.parse(deBase64Url(s.trim()));
    if (!c || typeof c !== 'object') return null;
    return validarEstado({
      preset: c.p, sol: c.s, niebla: c.n, velocidad: c.vel, calidad: c.q,
      objetos: (Array.isArray(c.o) ? c.o : []).map(function (f) {
        return Array.isArray(f)
          ? { tipo: f[0], x: f[1], z: f[2], rot: f[3], esc: f[4] } : f;
      })
    });
  } catch (err) { return null; }
}
function urlConEstado(estado, base) {
  var b = base || (typeof location !== 'undefined' ? location.href : '');
  return String(b).split('#')[0] + '#u=' + serializar(estado);
}

/* ---------- código Brakvo (1–3 líneas) ---------- */
function cadenaEditor(estado) {
  var e = validarEstado(estado);
  var obj = e.objetos.map(function (o) {
    var t = o.tipo + '@' + o.x + ',' + o.z;
    if (o.rot || o.esc !== 1) t += ',' + o.rot + ',' + o.esc;
    return t;
  }).join('|');
  return 'preset=' + e.preset + ';sol=' + e.sol + ';niebla=' + e.niebla +
         ';vel=' + e.velocidad + ';cal=' + (e.calidad < 0 ? 'auto' : e.calidad) +
         (obj ? ';obj=' + obj : '');
}
/* Por defecto usa editor_ultra("..."): el motor lo conecta con 1 línea de host
   (editor_ultra: s => BrakvoUltraEditor.aplicarCadena(s, estadoActual)).
   Con {compatible:true} solo usa funciones que ultra.html ya tiene hoy
   (escena_ultra/crear_luz/poner_velocidad); ahí no viajan objetos/niebla. */
function generarCodigo(estado, opts) {
  var e = validarEstado(estado);
  if (opts && opts.compatible) {
    var tipoLuz = (e.preset === 'campo_dia' || e.preset === 'bambu') ? 'dia' : 'atardecer';
    return 'escena_ultra("' + e.preset + '")\n' +
           'crear_luz(' + e.sol + ', "' + tipoLuz + '")\n' +
           'poner_velocidad(' + e.velocidad + ')';
  }
  return 'escena_ultra("' + e.preset + '")\n' +
         'editor_ultra("' + cadenaEditor(e) + '")\n' +
         'imprimir("¡Mi escena Ultra lista!")';
}
/* Inverso de cadenaEditor: devuelve estado validado (fusiona sobre base). */
function aplicarCadena(cadena, base) {
  var e = validarEstado(base || estadoPorDefecto());
  String(cadena || '').split(';').forEach(function (par) {
    var i = par.indexOf('='); if (i < 0) return;
    var k = par.slice(0, i).trim(), v = par.slice(i + 1).trim();
    if (k === 'preset') e.preset = v;
    else if (k === 'sol') e.sol = num(v, e.sol);
    else if (k === 'niebla') e.niebla = num(v, e.niebla);
    else if (k === 'vel') e.velocidad = num(v, e.velocidad);
    else if (k === 'cal') e.calidad = (v === 'auto') ? -1 : num(v, -1);
    else if (k === 'obj') {
      e.objetos = v ? v.split('|').map(function (t) {
        var p = t.split('@'), n = (p[1] || '').split(',');
        return { tipo: p[0], x: n[0], z: n[1], rot: n[2], esc: n[3] };
      }) : [];
    }
  });
  return validarEstado(e);
}

/* ---------- LOD por distancia + FPS ---------- */
function detallePorDistancia(dist, nivel) {
  var n = NIVELES_LOD[clamp(Math.round(num(nivel, 1)), 0, 3)];
  if (dist > n.maxDist) return { detalle: 'oculto', sombras: false, nivel: n };
  if (dist <= 25) return { detalle: 'completo', sombras: nivel >= 1, nivel: n };
  if (dist <= 55) return { detalle: 'medio', sombras: nivel >= 2, nivel: n };
  return { detalle: 'simple', sombras: false, nivel: n };
}
/* Objetos visibles desde la cámara, del más cerca al más lejos, con su detalle.
   El motor pinta 'completo' con todo, 'medio' sin piezas chicas, 'simple'
   como silueta barata y salta 'oculto' (ni lo manda a la GPU). */
function filtrarPorLOD(objetos, camara, nivel) {
  var cx = num(camara && camara.x, 0), cz = num(camara && camara.z, 0);
  return (objetos || []).map(function (o) {
    var dist = Math.hypot(o.x - cx, o.z - cz);
    var d = detallePorDistancia(dist, nivel);
    return { id: o.id, tipo: o.tipo, x: o.x, y: o.y, z: o.z, rot: o.rot, esc: o.esc,
             dist: red(dist), detalle: d.detalle, sombras: d.sombras };
  }).filter(function (o) { return o.detalle !== 'oculto'; })
    .sort(function (a, b) { return a.dist - b.dist; });
}
/* Sube/baja nivel según FPS con histéresis (2 lecturas seguidas, cada 1.5 s),
   mismos umbrales que ultra.html: <42 baja, >57 sube. */
function crearControlLOD(opts) {
  opts = opts || {};
  var nivel = clamp(Math.round(num(opts.nivelInicial, 1)), 0, 3);
  var bajo = 0, alto = 0, timer = null;
  function revisar() {
    var fps = opts.obtenerFPS ? num(opts.obtenerFPS(), 0) : 0;
    if (!fps) return nivel;
    if (fps < 42 && nivel > 0) { if (++bajo >= 2) { nivel--; bajo = 0; avisar(fps); } }
    else bajo = 0;
    if (fps > 57 && nivel < 3) { if (++alto >= 2) { nivel++; alto = 0; avisar(fps); } }
    else alto = 0;
    return nivel;
  }
  function avisar(fps) { if (opts.alCambiar) opts.alCambiar(nivel, NIVELES_LOD[nivel], fps); }
  return {
    get nivel() { return nivel; },
    fijar: function (n) { nivel = clamp(Math.round(num(n, nivel)), 0, 3); return nivel; },
    revisar: revisar,
    iniciar: function () {
      if (!timer && typeof setInterval === 'function')
        timer = setInterval(revisar, num(opts.cadaMs, 1500));
    },
    detener: function () { if (timer) { clearInterval(timer); timer = null; } }
  };
}

/* ---------- carga por pedazos (no congela el celular) ---------- */
function cederTurno() {
  if (typeof scheduler !== 'undefined' && scheduler.yield) return scheduler.yield();
  return new Promise(function (res) {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(res, { timeout: 50 });
    else setTimeout(res, 0);
  });
}
/* Procesa items en tajadas de ~8 ms y cede el turno entre tajadas.
   opts: {presupuestoMs, senal:{cancelado}} — devuelve cuántos procesó. */
function cargarPorPedazos(items, procesar, opts) {
  opts = opts || {};
  var presupuesto = num(opts.presupuestoMs, 8), i = 0, lista = items || [];
  function tajada() {
    var t0 = Date.now();
    while (i < lista.length && !(opts.senal && opts.senal.cancelado)) {
      procesar(lista[i], i); i++;
      if (Date.now() - t0 >= presupuesto) break;
    }
    if (i < lista.length && !(opts.senal && opts.senal.cancelado))
      return cederTurno().then(tajada);
    return i;
  }
  return Promise.resolve().then(tajada);
}

/* ---------- módulos diferidos (cargar solo cuando hacen falta) ---------- */
var registroModulos = {}, cacheModulos = {};
function registrarModulo(nombre, url) { registroModulos[nombre] = url; }
function cargarModulo(nombreOUrl, opts) {
  var url = registroModulos[nombreOUrl] || nombreOUrl;
  if (cacheModulos[url]) return cacheModulos[url];
  var limite = num(opts && opts.timeoutMs, 8000);
  var carga = Promise.race([
    import(url),
    new Promise(function (_, rej) {
      setTimeout(function () { rej(new Error('Tiempo agotado cargando ' + url)); }, limite);
    })
  ]);
  cacheModulos[url] = carga.catch(function (e) { delete cacheModulos[url]; throw e; });
  return cacheModulos[url];
}
function cargarCuandoVisible(el, nombreOUrl, opts) {
  if (!el || typeof IntersectionObserver === 'undefined') return cargarModulo(nombreOUrl, opts);
  return new Promise(function (res, rej) {
    var io = new IntersectionObserver(function (entradas) {
      if (entradas.some(function (en) { return en.isIntersecting; })) {
        io.disconnect(); cargarModulo(nombreOUrl, opts).then(res, rej);
      }
    }, { rootMargin: '200px' });
    io.observe(el);
  });
}
function cargarEnReposo(nombreOUrl, opts) {
  return new Promise(function (res, rej) {
    var ir = function () { cargarModulo(nombreOUrl, opts).then(res, rej); };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(ir, { timeout: 3000 });
    else setTimeout(ir, 800);
  });
}

/* ---------- WebGPU honesto: detectar sí, fingir render no ---------- */
var promesaGPU = null;
function detectarGPU() {
  if (promesaGPU) return promesaGPU;
  promesaGPU = (async function () {
    var webgl2 = false;
    try {
      var c = document.createElement('canvas');
      var gl = c.getContext('webgl2');
      webgl2 = !!gl;
      var ext = gl && gl.getExtension('WEBGL_lose_context');
      if (ext) ext.loseContext();
    } catch (e) { webgl2 = false; }
    var webgpu = false, adaptador = '';
    try {
      if (typeof navigator !== 'undefined' && navigator.gpu) {
        var ad = await Promise.race([
          navigator.gpu.requestAdapter(),
          new Promise(function (res) { setTimeout(function () { res(null); }, 3000); })
        ]);
        webgpu = !!ad;
        if (ad && ad.info) adaptador = [ad.info.vendor, ad.info.architecture].filter(Boolean).join(' ');
      }
    } catch (e) { webgpu = false; }
    /* El motor Ultra de hoy dibuja con WebGL2. Si hay WebGPU se reporta como
       disponible pa' futuro; jamás se dice que está dibujando con WebGPU. */
    var usando = webgl2 ? 'webgl2' : 'ninguno';
    var mensaje = !webgl2
      ? '⚠️ Este navegador no tiene WebGL2: el juego 3D no puede dibujar aquí. Prueba Chrome/Edge/Safari reciente.'
      : webgpu
        ? '✅ WebGPU disponible en tu equipo' + (adaptador ? ' (' + adaptador + ')' : '') +
          '. El motor Ultra dibuja hoy con WebGL2; WebGPU queda detectado pa\' cuando el motor lo use.'
        : 'ℹ️ Sin WebGPU en este equipo/navegador: usando WebGL2 real, que es lo que dibuja el juego.';
    return { webgpu: webgpu, webgl2: webgl2, usando: usando, adaptador: adaptador, mensaje: mensaje };
  })();
  return promesaGPU;
}

/* ---------- editor visual (panel + marcadores sobre el lienzo) ---------- */
/* Mundo <-> pantalla: x -10..10 horizontal; z -5 (cerca, abajo) .. -70 (lejos, arriba). */
function mundoAPantalla(o) {
  var t = clamp((-o.z - 5) / 65, 0, 1);
  return { izq: (o.x + 10) / 20 * 100, arriba: 86 - t * 68, tam: Math.round(38 - t * 20) };
}
function pantallaAMundo(fx, fy) {
  var t = clamp((86 - fy * 100) / 68, 0, 1);
  return { x: red(clamp(fx * 20 - 10, LIMITES.x[0], LIMITES.x[1])),
           z: red(clamp(-(5 + t * 65), LIMITES.z[0], LIMITES.z[1])) };
}

function montar(opts) {
  opts = opts || {};
  var doc = document;
  var escena = opts.escena || doc.getElementById('escena');
  var canvas = opts.canvas || doc.getElementById('lienzo');
  if (!escena) throw new Error('BrakvoUltraEditor: falta el contenedor de la escena (#escena)');
  var codigoEl = opts.codigoEl || doc.getElementById('codigo');
  var salidaEl = opts.salidaEl || doc.getElementById('salida');
  var estado = validarEstado(opts.estadoInicial || estadoPorDefecto());
  var seleccionado = null, armado = null, lodNivel = 1, destruido = false;
  var disposers = [], senalRender = { cancelado: false };
  function on(el, ev, fn, o) {
    el.addEventListener(ev, fn, o);
    disposers.push(function () { el.removeEventListener(ev, fn, o); });
  }
  function el(tag, clase, texto) {
    var n = doc.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  }

  /* --- capa de marcadores --- */
  if (getComputedStyle(escena).position === 'static') escena.style.position = 'relative';
  var capa = el('div', 'bu-capa');
  capa.setAttribute('aria-label', 'Objetos puestos en la escena');
  escena.appendChild(capa);

  /* --- botón + panel --- */
  var toggle = el('button', 'bu-toggle', '🎨 Editor');
  toggle.type = 'button'; toggle.setAttribute('aria-expanded', 'false');
  var barra = opts.barra || doc.querySelector('.barra');
  if (barra) barra.appendChild(toggle); else escena.appendChild(toggle);

  var panel = el('section', 'bu-panel');
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Editor visual Brakvo Ultra');
  panel.appendChild(el('h2', null, '🎨 Editor visual — arma tu escena'));
  panel.appendChild(el('p', 'bu-ayuda',
    'Arrastra una pieza al juego, o tócala y luego toca donde va. Arrastra lo puesto pa\' moverlo.'));
  var gpu = el('p', 'bu-gpu', 'Revisando tu GPU…');
  panel.appendChild(gpu);

  var paleta = el('div', 'bu-paleta');
  var botonesPieza = {};
  Object.keys(TIPOS).forEach(function (tipo) {
    var b = el('button', 'bu-pieza');
    b.type = 'button'; b.dataset.tipo = tipo;
    b.setAttribute('aria-label', 'Poner ' + TIPOS[tipo].nombre);
    b.innerHTML = '<span class="bu-icono">' + TIPOS[tipo].icono + '</span>' + TIPOS[tipo].nombre;
    botonesPieza[tipo] = b; paleta.appendChild(b);
  });
  panel.appendChild(paleta);

  var controles = el('div', 'bu-controles');
  function campoSlider(id, etiqueta, min, max, paso) {
    var lab = el('label', 'bu-campo', etiqueta + ' ');
    var out = el('output'); out.id = 'bu-out-' + id;
    var inp = doc.createElement('input');
    inp.type = 'range'; inp.id = 'bu-' + id;
    inp.min = min; inp.max = max; inp.step = paso;
    inp.setAttribute('aria-label', etiqueta);
    lab.appendChild(out); lab.appendChild(inp); controles.appendChild(lab);
    return { inp: inp, out: out };
  }
  var cPresetLab = el('label', 'bu-campo', 'Escena ');
  var selPreset = doc.createElement('select');
  selPreset.setAttribute('aria-label', 'Escena base');
  PRESETS.forEach(function (p) {
    var op = el('option', null, p.replace(/_/g, ' ')); op.value = p; selPreset.appendChild(op);
  });
  cPresetLab.appendChild(selPreset); controles.appendChild(cPresetLab);
  var cSol = campoSlider('sol', '☀️ Sol', LIMITES.sol[0], LIMITES.sol[1], 0.05);
  var cNiebla = campoSlider('niebla', '🌫️ Niebla', 0, 1, 0.05);
  var cVel = campoSlider('velocidad', '🏎️ Velocidad', LIMITES.velocidad[0], LIMITES.velocidad[1], 1);
  var cCal = campoSlider('calidad', '✨ Calidad', -1, 3, 1);
  panel.appendChild(controles);

  var filaSel = el('div', 'bu-seleccion');
  var txtSel = el('span', null, 'Nada seleccionado');
  var btnGirar = el('button', null, '↻ Girar'); btnGirar.type = 'button';
  var btnDuplicar = el('button', null, '⧉ Duplicar'); btnDuplicar.type = 'button';
  var btnBorrar = el('button', null, '🗑️ Borrar'); btnBorrar.type = 'button';
  var btnLimpiar = el('button', null, 'Limpiar todo'); btnLimpiar.type = 'button';
  [txtSel, btnGirar, btnDuplicar, btnBorrar, btnLimpiar].forEach(function (n) { filaSel.appendChild(n); });
  panel.appendChild(filaSel);

  var botones = el('div', 'bu-botones');
  var btnPublicar = el('button', 'bu-principal', '🚀 Publicar enlace'); btnPublicar.type = 'button';
  var btnCompartir = el('button', 'bu-oro', '📤 Compartir'); btnCompartir.type = 'button';
  var btnCodigo = el('button', null, codigoEl ? '💻 Poner código abajo' : '💻 Copiar código');
  btnCodigo.type = 'button';
  [btnPublicar, btnCompartir, btnCodigo].forEach(function (n) { botones.appendChild(n); });
  panel.appendChild(botones);
  var enlace = doc.createElement('input');
  enlace.className = 'bu-enlace'; enlace.readOnly = true; enlace.hidden = true;
  enlace.setAttribute('aria-label', 'Enlace de tu escena');
  panel.appendChild(enlace);
  var preCodigo = el('pre', 'bu-codigo');
  preCodigo.setAttribute('aria-label', 'Código Brakvo generado');
  panel.appendChild(preCodigo);
  var txtEstado = el('p', 'bu-estado', '');
  txtEstado.setAttribute('role', 'status');
  panel.appendChild(txtEstado);

  var destinoPanel = opts.panelEn || escena;
  if (destinoPanel === escena && escena.parentNode)
    escena.parentNode.insertBefore(panel, escena.nextSibling);
  else destinoPanel.appendChild(panel);

  /* --- FPS propio si el motor no lo da --- */
  var fpsPropio = 0, ultimoFrame = 0, rafId = 0;
  function medirFPS(t) {
    if (destruido) return;
    if (ultimoFrame) {
      var inst = 1000 / Math.max(1, t - ultimoFrame);
      fpsPropio = fpsPropio ? fpsPropio * 0.92 + inst * 0.08 : inst;
    }
    ultimoFrame = t; rafId = requestAnimationFrame(medirFPS);
  }
  rafId = requestAnimationFrame(medirFPS);
  function obtenerFPS() {
    if (opts.obtenerFPS) return num(opts.obtenerFPS(), 0);
    if (global.__ultra && global.__ultra.fps) return global.__ultra.fps;
    return Math.round(fpsPropio);
  }
  var controlLOD = crearControlLOD({
    obtenerFPS: obtenerFPS, nivelInicial: 1,
    alCambiar: function (nivel) {
      lodNivel = nivel;
      if (estado.calidad < 0) { refrescarSalidas(); emitir('lod'); }
    }
  });
  controlLOD.iniciar();

  function nivelEfectivo() { return estado.calidad < 0 ? lodNivel : estado.calidad; }
  function meta() {
    var nivel = nivelEfectivo();
    return { lodNivel: nivel, lod: NIVELES_LOD[nivel], fps: obtenerFPS(),
             objetosLOD: filtrarPorLOD(estado.objetos, opts.camara, nivel) };
  }
  function emitir(origen) {
    var m = meta();
    if (opts.aplicar) opts.aplicar(estado, m, origen);
    if (opts.onEstado) opts.onEstado(estado, m, origen);
    if (opts.onObjetos) opts.onObjetos(m.objetosLOD, estado, origen);
    escena.dispatchEvent(new CustomEvent('brakvo-ultra:estado',
      { bubbles: true, detail: { estado: estado, meta: m, origen: origen } }));
  }
  function decir(msg) {
    txtEstado.textContent = msg;
    if (salidaEl && opts.avisarSalida !== false) salidaEl.textContent = msg;
  }

  /* --- marcadores (render por pedazos) --- */
  function pintarMarcadores() {
    senalRender.cancelado = true;
    var senal = senalRender = { cancelado: false };
    capa.textContent = '';
    var visibles = {};
    meta().objetosLOD.forEach(function (o) { visibles[o.id] = o.detalle; });
    cargarPorPedazos(estado.objetos, function (o) {
      if (!visibles[o.id]) return; /* LOD: demasiado lejos pa' este nivel */
      var p = mundoAPantalla(o);
      var m = el('button', 'bu-marca' + (o.id === seleccionado ? ' bu-activa' : ''),
                 TIPOS[o.tipo].icono);
      m.type = 'button'; m.dataset.id = o.id;
      m.style.left = p.izq + '%'; m.style.top = p.arriba + '%';
      m.style.width = m.style.height = Math.max(30, p.tam) + 'px';
      m.style.fontSize = Math.round(p.tam * 0.58) + 'px';
      m.style.opacity = visibles[o.id] === 'simple' ? '0.55' : '1';
      m.title = TIPOS[o.tipo].nombre + ' (' + o.x + ', ' + o.z + ')';
      m.setAttribute('aria-label', m.title + '. Arrastra pa\' mover, flechas también, Supr borra.');
      capa.appendChild(m);
    }, { senal: senal });
    refrescarSeleccion();
  }
  function refrescarSeleccion() {
    var o = estado.objetos.filter(function (x) { return x.id === seleccionado; })[0];
    txtSel.textContent = o
      ? TIPOS[o.tipo].icono + ' ' + TIPOS[o.tipo].nombre + ' en (' + o.x + ', ' + o.z + ')'
      : estado.objetos.length + ' objeto(s) puesto(s)';
    btnGirar.disabled = btnDuplicar.disabled = btnBorrar.disabled = !o;
    btnLimpiar.disabled = !estado.objetos.length;
  }
  function refrescarSalidas() {
    cSol.out.textContent = estado.sol.toFixed(2);
    cNiebla.out.textContent = Math.round(estado.niebla * 100) + '%';
    cVel.out.textContent = estado.velocidad;
    cCal.out.textContent = estado.calidad < 0
      ? 'Auto · ' + NIVELES_LOD[lodNivel].nombre : NIVELES_LOD[estado.calidad].nombre;
    preCodigo.textContent = generarCodigo(estado);
  }
  function sincronizarControles() {
    selPreset.value = estado.preset;
    cSol.inp.value = estado.sol; cNiebla.inp.value = estado.niebla;
    cVel.inp.value = estado.velocidad; cCal.inp.value = estado.calidad;
    refrescarSalidas();
  }
  function aplicarEstado(nuevo, origen) {
    estado = validarEstado(nuevo);
    if (!estado.objetos.some(function (o) { return o.id === seleccionado; })) seleccionado = null;
    sincronizarControles(); pintarMarcadores(); emitir(origen || 'editor');
  }

  /* --- poner / mover objetos --- */
  function agregar(tipo, x, z) {
    if (estado.objetos.length >= MAX_OBJETOS) {
      decir('⚠️ Tope de ' + MAX_OBJETOS + ' objetos por escena.'); return null;
    }
    var o = { id: nuevoId(), tipo: tipo, x: x, z: z, rot: 0, esc: 1 };
    estado.objetos.push(o); seleccionado = o.id;
    estado = validarEstado(estado);
    pintarMarcadores(); refrescarSalidas(); emitir('agregar');
    decir(TIPOS[tipo].icono + ' ' + TIPOS[tipo].nombre + ' puesto. Arrastra pa\' moverlo.');
    return o;
  }
  function armar(tipo) {
    armado = (armado === tipo) ? null : tipo;
    Object.keys(botonesPieza).forEach(function (t) {
      botonesPieza[t].classList.toggle('bu-armada', t === armado);
    });
    capa.classList.toggle('bu-colocando', !!armado);
    if (armado) decir('Toca el juego donde va: ' + TIPOS[armado].icono + ' ' + TIPOS[armado].nombre);
  }
  function puntoEnEscena(clientX, clientY) {
    var r = escena.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
    return pantallaAMundo((clientX - r.left) / r.width, (clientY - r.top) / r.height);
  }

  Object.keys(botonesPieza).forEach(function (tipo) {
    var b = botonesPieza[tipo], inicio = null, fantasma = null;
    on(b, 'pointerdown', function (ev) {
      inicio = { x: ev.clientX, y: ev.clientY };
      try { b.setPointerCapture(ev.pointerId); } catch (e) {}
    });
    on(b, 'pointermove', function (ev) {
      if (!inicio) return;
      if (!fantasma && Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) > 10) {
        fantasma = el('div', 'bu-fantasma', TIPOS[tipo].icono);
        doc.body.appendChild(fantasma);
      }
      if (fantasma) { fantasma.style.left = ev.clientX + 'px'; fantasma.style.top = ev.clientY + 'px'; }
    });
    on(b, 'pointerup', function (ev) {
      var eraArrastre = !!fantasma;
      if (fantasma) { fantasma.remove(); fantasma = null; }
      inicio = null;
      if (eraArrastre) {
        var p = puntoEnEscena(ev.clientX, ev.clientY);
        if (p) { if (armado) armar(armado); agregar(tipo, p.x, p.z); }
        else decir('Suéltalo encima del juego pa\' ponerlo.');
      } else armar(tipo);
    });
    on(b, 'pointercancel', function () {
      if (fantasma) fantasma.remove(); fantasma = null; inicio = null;
    });
    on(b, 'click', function (ev) { if (ev.detail === 0) armar(tipo); }); /* teclado */
  });

  on(capa, 'pointerdown', function (ev) {
    if (armado && ev.target === capa) {
      var p = puntoEnEscena(ev.clientX, ev.clientY);
      var tipo = armado; armar(armado);
      if (p) agregar(tipo, p.x, p.z);
      ev.preventDefault();
    }
  });

  var arrastrando = null;
  on(capa, 'pointerdown', function (ev) {
    var m = ev.target.closest ? ev.target.closest('.bu-marca') : null;
    if (!m) return;
    seleccionado = m.dataset.id;
    arrastrando = { id: seleccionado, marca: m };
    try { m.setPointerCapture(ev.pointerId); } catch (e) {}
    capa.querySelectorAll('.bu-marca').forEach(function (x) {
      x.classList.toggle('bu-activa', x.dataset.id === seleccionado);
    });
    refrescarSeleccion();
    ev.preventDefault(); ev.stopPropagation();
  });
  on(capa, 'pointermove', function (ev) {
    if (!arrastrando) return;
    var p = puntoEnEscena(ev.clientX, ev.clientY);
    if (!p) return;
    var o = estado.objetos.filter(function (x) { return x.id === arrastrando.id; })[0];
    if (!o) return;
    o.x = p.x; o.z = p.z;
    var pos = mundoAPantalla(o), m = arrastrando.marca;
    if (m.isConnected) { m.style.left = pos.izq + '%'; m.style.top = pos.arriba + '%'; }
    refrescarSeleccion();
  });
  function soltarMarca() {
    if (!arrastrando) return;
    arrastrando = null;
    estado = validarEstado(estado);
    pintarMarcadores(); refrescarSalidas(); emitir('mover');
  }
  on(capa, 'pointerup', soltarMarca);
  on(capa, 'pointercancel', soltarMarca);
  on(capa, 'keydown', function (ev) {
    var m = ev.target.closest ? ev.target.closest('.bu-marca') : null;
    if (!m) return;
    var o = estado.objetos.filter(function (x) { return x.id === m.dataset.id; })[0];
    if (!o) return;
    var paso = ev.shiftKey ? 2 : 0.5, usado = true;
    if (ev.key === 'ArrowLeft') o.x -= paso;
    else if (ev.key === 'ArrowRight') o.x += paso;
    else if (ev.key === 'ArrowUp') o.z -= paso * 2;
    else if (ev.key === 'ArrowDown') o.z += paso * 2;
    else if (ev.key === 'Delete' || ev.key === 'Backspace') {
      estado.objetos = estado.objetos.filter(function (x) { return x.id !== o.id; });
      seleccionado = null;
    } else usado = false;
    if (usado) {
      ev.preventDefault();
      estado = validarEstado(estado);
      pintarMarcadores(); refrescarSalidas(); emitir('teclado');
    }
  });

  /* --- sliders / preset --- */
  function desdeControles(origen) {
    var calidadAntes = estado.calidad;
    estado.preset = selPreset.value;
    estado.sol = num(cSol.inp.value, estado.sol);
    estado.niebla = num(cNiebla.inp.value, estado.niebla);
    estado.velocidad = num(cVel.inp.value, estado.velocidad);
    estado.calidad = num(cCal.inp.value, -1);
    estado = validarEstado(estado);
    refrescarSalidas();
    if (estado.calidad !== calidadAntes) pintarMarcadores(); /* LOD cambia */
    emitir(origen);
  }
  [selPreset, cSol.inp, cNiebla.inp, cVel.inp, cCal.inp].forEach(function (inp) {
    on(inp, 'input', function () { desdeControles('slider'); });
    on(inp, 'change', function () { desdeControles('slider'); });
  });

  /* --- selección: girar / duplicar / borrar / limpiar --- */
  on(btnGirar, 'click', function () {
    var o = estado.objetos.filter(function (x) { return x.id === seleccionado; })[0];
    if (!o) return;
    o.rot = red(o.rot + Math.PI / 4); if (o.rot > Math.PI) o.rot -= Math.PI * 2;
    estado = validarEstado(estado); pintarMarcadores(); refrescarSalidas(); emitir('girar');
  });
  on(btnDuplicar, 'click', function () {
    var o = estado.objetos.filter(function (x) { return x.id === seleccionado; })[0];
    if (o) agregar(o.tipo, clamp(o.x + 1.5, LIMITES.x[0], LIMITES.x[1]), o.z);
  });
  on(btnBorrar, 'click', function () {
    estado.objetos = estado.objetos.filter(function (x) { return x.id !== seleccionado; });
    seleccionado = null;
    pintarMarcadores(); refrescarSalidas(); emitir('borrar');
  });
  on(btnLimpiar, 'click', function () {
    estado.objetos = []; seleccionado = null;
    pintarMarcadores(); refrescarSalidas(); emitir('limpiar');
    decir('Escena limpia. Pon piezas nuevas cuando quieras.');
  });

  /* --- publicar / compartir / código --- */
  function publicar() {
    var url = urlConEstado(estado);
    try { history.replaceState(null, '', url); } catch (e) {}
    enlace.value = url; enlace.hidden = false;
    decir('🚀 Publicado como enlace: quien lo abra ve tu escena tal cual. Sin servidor, $0.');
    emitir('publicar');
    return url;
  }
  function copiar(texto, msg) {
    function listo() { decir(msg); }
    if (navigator.clipboard && navigator.clipboard.writeText)
      return navigator.clipboard.writeText(texto).then(listo, function () { respaldo(); });
    respaldo(); return Promise.resolve();
    function respaldo() {
      enlace.value = texto; enlace.hidden = false;
      enlace.focus(); enlace.select();
      try { doc.execCommand('copy'); listo(); }
      catch (e) { decir('Copia el texto seleccionado a mano.'); }
    }
  }
  function compartir() {
    var url = publicar();
    if (navigator.share) {
      return navigator.share({ title: 'Mi escena Brakvo Ultra',
        text: 'Mira la escena que armé en Brakvo Ultra 🏎️', url: url })
        .catch(function (e) {
          if (e && e.name !== 'AbortError') return copiar(url, '📤 Enlace copiado, pégalo donde quieras.');
        });
    }
    return copiar(url, '📤 Enlace copiado, pégalo donde quieras.');
  }
  on(btnPublicar, 'click', publicar);
  on(btnCompartir, 'click', compartir);
  on(btnCodigo, 'click', function () {
    var codigo = generarCodigo(estado);
    if (codigoEl) {
      codigoEl.value = codigo;
      codigoEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      decir('💻 Código puesto abajo (3 líneas). Toca ▶ Ejecutar mi versión.');
    } else copiar(codigo, '💻 Código Brakvo copiado (3 líneas).');
  });

  /* --- abrir/cerrar, GPU, URL entrante --- */
  on(toggle, 'click', function () {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
    if (!panel.hidden) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  if (opts.autoGPU !== false)
    detectarGPU().then(function (g) { if (!destruido) gpu.textContent = g.mensaje; });
  else gpu.textContent = 'GPU sin revisar todavía.';

  function desdeURL() {
    var e = deserializar(location.hash);
    if (!e) return false;
    aplicarEstado(e, 'url');
    if (codigoEl) codigoEl.value = generarCodigo(e);
    decir('🔗 Escena cargada desde el enlace. Toca 🎨 Editor pa\' cambiarla.');
    return true;
  }
  on(global, 'hashchange', function () { if (!destruido) desdeURL(); });

  sincronizarControles(); pintarMarcadores();
  if (opts.leerURL !== false && !desdeURL()) emitir('inicio');

  return {
    getEstado: function () { return validarEstado(estado); },
    setEstado: function (e) { aplicarEstado(e, 'api'); },
    agregar: agregar,
    quitar: function (id) {
      estado.objetos = estado.objetos.filter(function (x) { return x.id !== id; });
      pintarMarcadores(); refrescarSalidas(); emitir('borrar');
    },
    limpiar: function () { btnLimpiar.click(); },
    generarCodigo: function (o) { return generarCodigo(estado, o); },
    publicar: publicar, compartir: compartir,
    detectarGPU: detectarGPU, controlLOD: controlLOD, meta: meta,
    abrir: function () { if (panel.hidden) toggle.click(); },
    elementos: { panel: panel, toggle: toggle, capa: capa, enlace: enlace, codigo: preCodigo },
    destruir: function () {
      destruido = true; senalRender.cancelado = true;
      controlLOD.detener(); cancelAnimationFrame(rafId);
      disposers.forEach(function (d) { d(); });
      capa.remove(); panel.remove(); toggle.remove();
    }
  };
}

/* ---------- API pública + auto-montaje ---------- */
var api = {
  version: '1.0.0', TIPOS: TIPOS, PRESETS: PRESETS, NIVELES_LOD: NIVELES_LOD,
  MAX_OBJETOS: MAX_OBJETOS,
  estadoPorDefecto: estadoPorDefecto, validarEstado: validarEstado,
  serializar: serializar, deserializar: deserializar, urlConEstado: urlConEstado,
  generarCodigo: generarCodigo, cadenaEditor: cadenaEditor, aplicarCadena: aplicarCadena,
  detallePorDistancia: detallePorDistancia, filtrarPorLOD: filtrarPorLOD,
  crearControlLOD: crearControlLOD, cargarPorPedazos: cargarPorPedazos,
  registrarModulo: registrarModulo, cargarModulo: cargarModulo,
  cargarCuandoVisible: cargarCuandoVisible, cargarEnReposo: cargarEnReposo,
  detectarGPU: detectarGPU, montar: montar
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
global.BrakvoUltraEditor = api;

if (typeof document !== 'undefined' && !global.__BRAKVO_EDITOR_MANUAL__) {
  var autoMontar = function () {
    if (document.getElementById('escena') && !document.querySelector('.bu-panel')) {
      try { global.__brakvoEditor = montar(); } catch (e) { /* página sin escena: nada */ }
    }
  };
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', autoMontar);
  else autoMontar();
}
})(typeof window !== 'undefined' ? window : globalThis);
