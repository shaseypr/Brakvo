/* ============================================================================
   Brakvo Ultra — graficos.js
   Texturas procedurales + luz de cine + efectos de cámara.
   $0, sin assets ajenos: todo se genera por código en el dispositivo.
   Sin dependencias. Funciona en navegador (window.BrakvoGraficos) y en
   Node (module.exports) para pruebas. Las funciones de cálculo son puras:
   misma entrada = misma salida, sin tocar estado global. Solo
   crearTexturaGL() y crearDestinoPost() tocan WebGL (documentadas aparte).

   Integración rápida en ultra.html (detalle al final del archivo):
     <script src="graficos.js"></script>
     const G = window.BrakvoGraficos;
     const atlas = G.generarAtlas({ tam: 256 });          // 1 sola textura
     const texAtlas = G.crearTexturaGL(gl, atlas);
   ============================================================================ */
(function (raiz, fabrica) {
  'use strict';
  var api = fabrica();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (raiz) raiz.BrakvoGraficos = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  /* ---------------- utilidades puras ---------------- */
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var suave = function (t) { return t * t * (3 - 2 * t); }; // smoothstep 0..1
  var mezclarColor = function (a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  };
  var envolver = function (n, p) { return ((n % p) + p) % p; };

  /* Hash determinista de enteros (sin Math.random: reproducible). */
  function hash2(x, y, semilla) {
    var h = (x * 374761393 + y * 668265263 + (semilla | 0) * 1442695041) | 0;
    h = (h ^ (h >> 13)) | 0; h = Math.imul(h, 1274126177);
    return ((h ^ (h >> 16)) >>> 0) / 4294967295;
  }

  /* Ruido de valor PERIÓDICO: se repite cada (px,py) celdas => textura
     repetible (tileable) sin costuras visibles al repetirla en el suelo. */
  function ruidoPeriodico(x, y, px, py, semilla) {
    var xi = Math.floor(x), yi = Math.floor(y);
    var xf = suave(x - xi), yf = suave(y - yi);
    var x0 = envolver(xi, px), x1 = envolver(xi + 1, px);
    var y0 = envolver(yi, py), y1 = envolver(yi + 1, py);
    var a = hash2(x0, y0, semilla), b = hash2(x1, y0, semilla);
    var c = hash2(x0, y1, semilla), d = hash2(x1, y1, semilla);
    return lerp(lerp(a, b, xf), lerp(c, d, xf), yf);
  }

  /* fBm periódico. base = celdas de la primera octava (entero = repetible). */
  function fbm(u, v, base, octavas, semilla) {
    var suma = 0, amp = 0.5, total = 0, f = base;
    for (var i = 0; i < octavas; i++) {
      suma += amp * ruidoPeriodico(u * f, v * f, f, f, semilla + i * 101);
      total += amp; amp *= 0.5; f *= 2;
    }
    return suma / total;
  }
  /* fBm estirado (metal cepillado, vetas): frecuencias distintas por eje. */
  function fbmEstirado(u, v, fx, fy, octavas, semilla) {
    var suma = 0, amp = 0.5, total = 0;
    for (var i = 0; i < octavas; i++) {
      suma += amp * ruidoPeriodico(u * fx, v * fy, fx, fy, semilla + i * 77);
      total += amp; amp *= 0.5; fx *= 2; fy *= 2;
    }
    return suma / total;
  }
  /* Voronoi periódico simple (piedra): distancia al centro más cercano. */
  function voronoi(u, v, celdas, semilla) {
    var x = u * celdas, y = v * celdas;
    var xi = Math.floor(x), yi = Math.floor(y), mejor = 9, idMejor = 0;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var cx = envolver(xi + i, celdas), cy = envolver(yi + j, celdas);
      var px = xi + i + hash2(cx, cy, semilla);
      var py = yi + j + hash2(cx, cy, semilla + 5);
      var dx = px - x, dy = py - y, d = dx * dx + dy * dy;
      if (d < mejor) { mejor = d; idMejor = hash2(cx, cy, semilla + 9); }
    }
    return { dist: Math.sqrt(mejor), id: idMejor };
  }

  /* ---------------- texturas procedurales ----------------
     Cada generador recibe (u,v) en 0..1 y devuelve [r,g,b,altura] 0..1.
     La altura alimenta el mapa normal sin costo extra de diseño. */
  var GENERADORES = {
    madera: function (u, v, s) {
      var deform = fbm(u, v, 4, 4, s) * 0.55;
      var anillo = 0.5 + 0.5 * Math.sin((u * 7 + deform) * Math.PI * 2);
      var veta = fbmEstirado(u, v, 3, 48, 3, s + 3);
      var nudo = Math.pow(fbm(u, v, 3, 3, s + 7), 6) * 1.6;
      var t = clamp(anillo * 0.65 + veta * 0.35 - nudo, 0, 1);
      var col = mezclarColor([0.23, 0.14, 0.07], [0.55, 0.37, 0.20], t);
      return [col[0], col[1], col[2], 0.35 + t * 0.55];
    },
    lodo: function (u, v, s) {
      var base = fbm(u, v, 5, 5, s);
      var charco = suave(clamp((base - 0.52) * 5, 0, 1));       // zonas mojadas
      var grieta = Math.pow(1 - Math.abs(fbm(u, v, 6, 4, s + 4) * 2 - 1), 8);
      var grano = fbm(u, v, 32, 3, s + 8);
      var col = mezclarColor([0.30, 0.22, 0.14], [0.45, 0.35, 0.23], grano);
      col = mezclarColor(col, [0.16, 0.13, 0.10], charco * 0.8); // mojado = oscuro
      col = mezclarColor(col, [0.10, 0.08, 0.06], grieta * 0.55);
      return [col[0], col[1], col[2], clamp(base - charco * 0.45 - grieta * 0.3, 0, 1)];
    },
    piedra: function (u, v, s) {
      var cel = voronoi(u, v, 5, s);
      var junta = suave(clamp((cel.dist - 0.42) * 6, 0, 1));     // borde entre piedras
      var grano = fbm(u, v, 24, 4, s + 2);
      var tono = 0.38 + cel.id * 0.30 + (grano - 0.5) * 0.18;
      var col = [tono * 0.98, tono, tono * 1.06];
      col = mezclarColor(col, [0.16, 0.15, 0.14], junta * 0.85);
      var musgo = suave(clamp((fbm(u, v, 4, 3, s + 6) - 0.58) * 6, 0, 1)) * (1 - junta);
      col = mezclarColor(col, [0.22, 0.38, 0.18], musgo * 0.5);
      return [col[0], col[1], col[2], clamp(0.75 - junta * 0.6 + (grano - 0.5) * 0.2, 0, 1)];
    },
    metal: function (u, v, s) {
      var cepillado = fbmEstirado(u, v, 2, 96, 2, s);            // líneas finas
      var mancha = fbm(u, v, 4, 4, s + 3);
      var oxido = suave(clamp((fbm(u, v, 6, 4, s + 9) - 0.62) * 7, 0, 1));
      var panel = Math.min(
        suave(clamp(Math.abs(u - 0.5) * 40, 0, 1)),
        suave(clamp(Math.abs(v - 0.5) * 40, 0, 1)));             // junta de panel
      var tono = 0.48 + cepillado * 0.22 + (mancha - 0.5) * 0.16;
      var col = [tono * 0.96, tono, tono * 1.05];
      col = mezclarColor(col, [0.42, 0.24, 0.13], oxido * 0.75);
      col = mezclarColor(col, [0.20, 0.21, 0.23], (1 - panel) * 0.8);
      return [col[0], col[1], col[2], clamp(0.55 + cepillado * 0.15 - oxido * 0.25 - (1 - panel) * 0.35, 0, 1)];
    },
    hierba: function (u, v, s) {
      var base = fbm(u, v, 6, 4, s);
      var brizna = fbmEstirado(u, v, 64, 6, 3, s + 4);           // briznas verticales
      var claro = suave(clamp((fbm(u, v, 3, 3, s + 8) - 0.45) * 4, 0, 1));
      var col = mezclarColor([0.10, 0.26, 0.09], [0.24, 0.47, 0.16], base);
      col = mezclarColor(col, [0.42, 0.58, 0.22], brizna * claro * 0.8);
      col = mezclarColor(col, [0.35, 0.30, 0.16], suave(clamp((0.35 - base) * 5, 0, 1)) * 0.5); // tierra asomando
      return [col[0], col[1], col[2], clamp(0.3 + brizna * 0.6, 0, 1)];
    },
    agua: function (u, v, s) {
      /* Interferencia de ondas con frecuencias enteras = repetible.
         En el shader se anima desplazando el UV (ver GLSL_AGUA). */
      var o1 = Math.sin((u * 6 + v * 2) * Math.PI * 2 + fbm(u, v, 4, 3, s) * 6);
      var o2 = Math.sin((u * -3 + v * 8) * Math.PI * 2 + fbm(u, v, 5, 3, s + 5) * 6);
      var espuma = Math.pow(clamp((o1 + o2) * 0.5, 0, 1), 6);
      var prof = fbm(u, v, 3, 4, s + 9);
      var col = mezclarColor([0.05, 0.23, 0.38], [0.16, 0.45, 0.58], prof);
      col = mezclarColor(col, [0.85, 0.95, 0.98], espuma * 0.55);
      return [col[0], col[1], col[2], clamp(0.5 + (o1 + o2) * 0.18, 0, 1)];
    }
  };
  var TIPOS = Object.keys(GENERADORES);

  /* Parámetros PBR sugeridos por material. En ultra.html encajan directo
     en el atributo instanciado `par` = vec3(roughness, metalness, emisivo).
     escala = repeticiones triplanares por metro de mundo. */
  var MATERIALES = {
    madera: { roughness: 0.72, metalness: 0.0,  emisivo: 0, escala: 0.55 },
    lodo:   { roughness: 0.38, metalness: 0.0,  emisivo: 0, escala: 0.35 }, // mojado brilla
    piedra: { roughness: 0.90, metalness: 0.0,  emisivo: 0, escala: 0.45 },
    metal:  { roughness: 0.32, metalness: 0.9,  emisivo: 0, escala: 0.60 },
    hierba: { roughness: 0.95, metalness: 0.0,  emisivo: 0, escala: 0.30 },
    agua:   { roughness: 0.06, metalness: 0.35, emisivo: 0, escala: 0.25 }
  };

  function aCanvas(ancho, alto, datos) {
    if (typeof document === 'undefined') return null;
    var c = document.createElement('canvas');
    c.width = ancho; c.height = alto;
    c.getContext('2d').putImageData(new ImageData(datos, ancho, alto), 0, 0);
    return c;
  }

  /* generarTextura(tipo, {tam=256, semilla=1, mapa='color'|'normal'|'altura', canvas=true})
     -> canvas (navegador) o {ancho, alto, datos:Uint8ClampedArray, tipo, mapa}.
     Pura y repetible: los bordes empalman consigo mismos. */
  function generarTextura(tipo, opciones) {
    var gen = GENERADORES[tipo];
    if (!gen) throw new Error('Textura desconocida: ' + tipo + ' (usa ' + TIPOS.join('/') + ')');
    var o = opciones || {};
    var tam = clamp(Math.round(o.tam || 256), 16, 1024);
    var semilla = (o.semilla == null ? 1 : o.semilla) | 0;
    var mapa = o.mapa || 'color';
    var alturas = new Float32Array(tam * tam);
    var datos = new Uint8ClampedArray(tam * tam * 4);
    var x, y, i, px;
    for (y = 0; y < tam; y++) for (x = 0; x < tam; x++) {
      px = gen(x / tam, y / tam, semilla);
      i = y * tam + x; alturas[i] = px[3];
      if (mapa === 'color') {
        datos[i * 4] = px[0] * 255; datos[i * 4 + 1] = px[1] * 255; datos[i * 4 + 2] = px[2] * 255;
      }
      datos[i * 4 + 3] = 255;
    }
    if (mapa === 'altura') {
      for (i = 0; i < tam * tam; i++) {
        var g = alturas[i] * 255;
        datos[i * 4] = g; datos[i * 4 + 1] = g; datos[i * 4 + 2] = g;
      }
    } else if (mapa === 'normal') {
      var fuerza = o.fuerzaNormal || 2.2;
      for (y = 0; y < tam; y++) for (x = 0; x < tam; x++) {
        var izq = alturas[y * tam + envolver(x - 1, tam)];
        var der = alturas[y * tam + envolver(x + 1, tam)];
        var arr = alturas[envolver(y - 1, tam) * tam + x];
        var aba = alturas[envolver(y + 1, tam) * tam + x];
        var nx = (izq - der) * fuerza, ny = (aba - arr) * fuerza, nz = 1;
        var l = Math.hypot(nx, ny, nz); i = y * tam + x;
        datos[i * 4] = (nx / l * 0.5 + 0.5) * 255;
        datos[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255;
        datos[i * 4 + 2] = (nz / l * 0.5 + 0.5) * 255;
      }
    }
    if (o.canvas !== false) {
      var c = aCanvas(tam, tam, datos);
      if (c) return c;
    }
    return { ancho: tam, alto: tam, datos: datos, tipo: tipo, mapa: mapa };
  }

  /* generarTodas({tam, semilla, mapa}) -> {madera:..., lodo:..., ...} */
  function generarTodas(opciones) {
    var salida = {};
    TIPOS.forEach(function (t) { salida[t] = generarTextura(t, opciones); });
    return salida;
  }

  /* generarAtlas({tam=256, semilla, mapa}) -> UNA textura 3x2 con los 6
     materiales (orden = TIPOS). Es la vía recomendada en ultra.html:
     un solo sampler para toda la escena instanciada, cero cambios de
     textura por objeto. Devuelve canvas o {ancho,alto,datos,orden}. */
  function generarAtlas(opciones) {
    var o = opciones || {};
    var tam = clamp(Math.round(o.tam || 256), 16, 512);
    var ancho = tam * 3, alto = tam * 2;
    var datos = new Uint8ClampedArray(ancho * alto * 4);
    TIPOS.forEach(function (tipo, idx) {
      var parte = generarTextura(tipo, { tam: tam, semilla: o.semilla, mapa: o.mapa, canvas: false });
      var ox = (idx % 3) * tam, oy = Math.floor(idx / 3) * tam;
      for (var y = 0; y < tam; y++) {
        var origen = y * tam * 4, destino = ((oy + y) * ancho + ox) * 4;
        datos.set(parte.datos.subarray(origen, origen + tam * 4), destino);
      }
    });
    if (o.canvas !== false) {
      var c = aCanvas(ancho, alto, datos);
      if (c) return c;
    }
    return { ancho: ancho, alto: alto, datos: datos, orden: TIPOS.slice() };
  }
  /* id numérico del material dentro del atlas (para el atributo instanciado). */
  function idMaterial(tipo) { return TIPOS.indexOf(tipo); }

  /* ---------------- cielo dinámico (puro) ----------------
     parametrosCielo(hora 0..24) -> todo lo que el shader de cielo y la
     luz de la escena necesitan, interpolado entre momentos clave.
     solDir apunta HACIA el sol (igual que `solDir` en ultra.html). */
  var MOMENTOS = [
    { h: 0,    cenit: [0.015, 0.03, 0.08], horiz: [0.05, 0.08, 0.16], sol: [0.7, 0.8, 1.0],  luz: 0.18, estrellas: 1,   niebla: [0.04, 0.06, 0.11] },
    { h: 5.5,  cenit: [0.05, 0.09, 0.22],  horiz: [0.35, 0.25, 0.30], sol: [1.0, 0.55, 0.30], luz: 0.35, estrellas: 0.4, niebla: [0.22, 0.20, 0.28] },
    { h: 7.5,  cenit: [0.16, 0.38, 0.72],  horiz: [0.95, 0.62, 0.38], sol: [1.0, 0.68, 0.38], luz: 1.05, estrellas: 0,   niebla: [0.72, 0.58, 0.48] },
    { h: 12,   cenit: [0.14, 0.40, 0.82],  horiz: [0.62, 0.78, 0.94], sol: [1.0, 0.96, 0.88], luz: 1.35, estrellas: 0,   niebla: [0.62, 0.72, 0.86] },
    { h: 17.5, cenit: [0.15, 0.36, 0.70],  horiz: [0.92, 0.66, 0.42], sol: [1.0, 0.70, 0.40], luz: 1.10, estrellas: 0,   niebla: [0.70, 0.60, 0.50] },
    { h: 19,   cenit: [0.08, 0.14, 0.38],  horiz: [0.88, 0.40, 0.26], sol: [1.0, 0.45, 0.22], luz: 0.55, estrellas: 0.15, niebla: [0.45, 0.32, 0.34] },
    { h: 20.5, cenit: [0.02, 0.04, 0.12],  horiz: [0.10, 0.12, 0.24], sol: [0.7, 0.8, 1.0],  luz: 0.22, estrellas: 0.9, niebla: [0.07, 0.09, 0.16] },
    { h: 24,   cenit: [0.015, 0.03, 0.08], horiz: [0.05, 0.08, 0.16], sol: [0.7, 0.8, 1.0],  luz: 0.18, estrellas: 1,   niebla: [0.04, 0.06, 0.11] }
  ];
  function parametrosCielo(hora) {
    var h = envolver(Number(hora) || 0, 24);
    var a = MOMENTOS[0], b = MOMENTOS[MOMENTOS.length - 1];
    for (var i = 0; i < MOMENTOS.length - 1; i++) {
      if (h >= MOMENTOS[i].h && h <= MOMENTOS[i + 1].h) { a = MOMENTOS[i]; b = MOMENTOS[i + 1]; break; }
    }
    var t = suave(clamp((h - a.h) / Math.max(0.001, b.h - a.h), 0, 1));
    /* Arco solar: sale por el este (x+), culmina al mediodía, se pone al oeste. */
    var angulo = (h - 6) / 12 * Math.PI;               // 6h=0, 12h=π/2, 18h=π
    var elev = Math.sin(angulo);
    var solDir = elev > -0.25
      ? norm3([Math.cos(angulo) * 0.85, Math.max(elev, -0.12), 0.45])
      : norm3([0.35, 0.75, 0.4]);                      // luna: luz suave fija
    return {
      hora: h,
      solDir: solDir,
      colorCenit: mezclarColor(a.cenit, b.cenit, t),
      colorHorizonte: mezclarColor(a.horiz, b.horiz, t),
      colorSol: mezclarColor(a.sol, b.sol, t),
      intensidadLuz: lerp(a.luz, b.luz, t),
      estrellas: lerp(a.estrellas, b.estrellas, t),
      colorNiebla: mezclarColor(a.niebla, b.niebla, t),
      esNoche: elev < 0.02
    };
  }
  function norm3(v) {
    var l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  /* ---------------- efectos de cámara (puro) ----------------
     efectosCamara({tiempo, velocidad, velMax, choque 0..1, curva -1..1,
                    salto 0..1, intensidad=1})
     -> {fovExtra (rad), roll (rad), sacudida:[x,y], alturaExtra}
     Suma fovExtra al fov actual, roll al vector up, sacudida al ojo. */
  function efectosCamara(entrada) {
    var e = entrada || {};
    var t = e.tiempo || 0;
    var frac = clamp((e.velocidad || 0) / Math.max(1, e.velMax || 24), 0, 1.3);
    var choque = clamp(e.choque || 0, 0, 1);
    var k = e.intensidad == null ? 1 : e.intensidad;
    /* Respiración de mano: dos senos desfasados, casi imperceptible. */
    var manoX = Math.sin(t * 1.7) * 0.012 + Math.sin(t * 4.3) * 0.004;
    var manoY = Math.cos(t * 1.3) * 0.010 + Math.sin(t * 5.1) * 0.003;
    /* Vibración de velocidad + golpe: crece con el cuadrado. */
    var vib = (frac * frac * 0.02 + choque * choque * 0.22) * k;
    return {
      fovExtra: (frac * frac * 0.16 + choque * 0.05) * k,       // patada de FOV
      roll: clamp(-(e.curva || 0) * 0.06, -0.12, 0.12) * k,     // inclinación en curva
      sacudida: [
        manoX * k + Math.sin(t * 47) * vib,
        manoY * k + Math.cos(t * 53) * vib
      ],
      alturaExtra: clamp(e.salto || 0, 0, 1) * 0.35 * k        // la cámara "flota" en el salto
    };
  }

  /* Matriz de reflejo planar sobre el plano y = altura (charcos/agua).
     Pura. Multiplica la vista por ella y dibuja la escena espejada a un
     FBO de media resolución; el shader GLSL_REFLEJO la muestrea. */
  function matrizReflejo(altura) {
    var y = altura || 0;
    return [1, 0, 0, 0,  0, -1, 0, 0,  0, 0, 1, 0,  0, 2 * y, 0, 1];
  }

  /* ---------------- postproceso: parámetros ---------------- */
  var PRESETS_POST = {
    cine:   { exposicion: 1.05, bloom: 0.55, bloomUmbral: 0.85, dof: 0.6, dofFoco: 14, motionBlur: 0.35, vineta: 0.38, saturacion: 1.08, contraste: 1.04, temperatura: 0.04, aberracion: 0.0015 },
    dia:    { exposicion: 1.0,  bloom: 0.35, bloomUmbral: 1.0,  dof: 0.25, dofFoco: 18, motionBlur: 0.2,  vineta: 0.22, saturacion: 1.12, contraste: 1.02, temperatura: 0.0,  aberracion: 0.0008 },
    atardecer: { exposicion: 1.08, bloom: 0.7, bloomUmbral: 0.75, dof: 0.5, dofFoco: 12, motionBlur: 0.3, vineta: 0.45, saturacion: 1.15, contraste: 1.06, temperatura: 0.10, aberracion: 0.0012 },
    noche:  { exposicion: 1.15, bloom: 0.9,  bloomUmbral: 0.55, dof: 0.7, dofFoco: 10, motionBlur: 0.4,  vineta: 0.55, saturacion: 1.05, contraste: 1.08, temperatura: -0.06, aberracion: 0.002 },
    ligera: { exposicion: 1.0,  bloom: 0.0,  bloomUmbral: 1.0,  dof: 0.0, dofFoco: 14, motionBlur: 0.0,  vineta: 0.25, saturacion: 1.05, contraste: 1.02, temperatura: 0.0,  aberracion: 0.0 }
  };
  var LIMITES_POST = {
    exposicion: [0.2, 3], bloom: [0, 2], bloomUmbral: [0, 4], dof: [0, 1],
    dofFoco: [1, 200], motionBlur: [0, 1], vineta: [0, 1], saturacion: [0, 2],
    contraste: [0.5, 1.8], temperatura: [-0.5, 0.5], aberracion: [0, 0.01]
  };
  /* parametrosPost('cine', {bloom:0.8}) -> objeto completo y saneado. Pura. */
  function parametrosPost(preset, ajustes) {
    var base = PRESETS_POST[preset] || PRESETS_POST.cine;
    var salida = {}, clave;
    for (clave in base) salida[clave] = base[clave];
    if (ajustes) for (clave in ajustes) {
      if (clave in LIMITES_POST && isFinite(ajustes[clave])) salida[clave] = ajustes[clave];
    }
    for (clave in LIMITES_POST) {
      salida[clave] = clamp(salida[clave], LIMITES_POST[clave][0], LIMITES_POST[clave][1]);
    }
    return salida;
  }

  /* ---------------- GLSL (strings) ----------------
     Convención: shaders completos llevan #version 300 es; los fragmentos
     GLSL_* se pegan dentro del fragment shader existente de ultra.html. */

  /* Triángulo de pantalla completa: mismo VAO que ya usa el cielo
     (layout 0 = vec2, vértices -1,-1 / 3,-1 / -1,3). */
  var GLSL_POST_VERTEX = [
    '#version 300 es',
    'layout(location=0) in vec2 p;',
    'out vec2 vUv;',
    'void main(){ vUv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }'
  ].join('\n');

  /* Pase 1 de bloom: extrae lo que brilla sobre el umbral (rodilla suave). */
  var GLSL_BLOOM_BRILLO = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUv; uniform sampler2D uColor; uniform float uUmbral;',
    'out vec4 frag;',
    'void main(){',
    '  vec3 c = texture(uColor, vUv).rgb;',
    '  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));',
    '  float k = smoothstep(uUmbral, uUmbral + 0.6, lum);',
    '  frag = vec4(c * k, 1.0);',
    '}'
  ].join('\n');

  /* Pase 2 de bloom: desenfoque gaussiano separable de 9 muestras.
     Dibújalo dos veces (uDireccion = (1,0) y luego (0,1)) a media
     resolución, ping-pong entre dos FBOs. uTexel = 1/tamaño del FBO. */
  var GLSL_BLOOM_DIFUMINAR = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUv; uniform sampler2D uColor;',
    'uniform vec2 uDireccion; uniform vec2 uTexel;',
    'out vec4 frag;',
    'void main(){',
    '  float pesos[5] = float[](0.227027, 0.194595, 0.121622, 0.054054, 0.016216);',
    '  vec3 suma = texture(uColor, vUv).rgb * pesos[0];',
    '  for (int i = 1; i < 5; i++) {',
    '    vec2 d = uDireccion * uTexel * float(i);',
    '    suma += texture(uColor, vUv + d).rgb * pesos[i];',
    '    suma += texture(uColor, vUv - d).rgb * pesos[i];',
    '  }',
    '  frag = vec4(suma, 1.0);',
    '}'
  ].join('\n');

  /* Pase final: DOF + motion blur + bloom + ACES + color + viñeta.
     Entradas: uColor (escena HDR lineal, SIN tonemap), uBloom (ya
     difuminado; si no hay bloom, liga una textura negra y uBloomFuerza=0),
     uProfundidad (depth texture del FBO de escena).
     uVelocidadPantalla: desplazamiento de cámara por frame en UV
     (p.ej. vec2(laneVel*0.0015, -vel*0.0004)); 0 = sin motion blur.
     OJO: si se usa este pase, quitar el ACES del fragment de la escena
     para no aplicarlo dos veces. */
  var GLSL_POST_FINAL = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUv;',
    'uniform sampler2D uColor; uniform sampler2D uBloom; uniform sampler2D uProfundidad;',
    'uniform float uExposicion, uBloomFuerza, uDof, uDofFoco, uMotionBlur;',
    'uniform float uVineta, uSaturacion, uContraste, uTemperatura, uAberracion;',
    'uniform float uCerca, uLejos; uniform vec2 uVelocidadPantalla; uniform vec2 uTexel;',
    'out vec4 frag;',
    'vec3 aces(vec3 x){ return clamp(x*(2.51*x+0.03)/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }',
    'float distanciaReal(float d){',
    '  float z = d * 2.0 - 1.0;',
    '  return (2.0 * uCerca * uLejos) / (uLejos + uCerca - z * (uLejos - uCerca));',
    '}',
    'void main(){',
    '  vec2 centro = vUv - 0.5;',
    '  /* aberración cromática sutil hacia los bordes */',
    '  vec2 ab = centro * uAberracion * 8.0;',
    '  vec3 col;',
    '  col.r = texture(uColor, vUv + ab).r;',
    '  col.g = texture(uColor, vUv).g;',
    '  col.b = texture(uColor, vUv - ab).b;',
    '  /* DOF barato: 8 muestras en disco, radio según desenfoque */',
    '  float dist = distanciaReal(texture(uProfundidad, vUv).r);',
    '  float coc = clamp(abs(dist - uDofFoco) / max(uDofFoco, 1.0), 0.0, 1.0) * uDof;',
    '  if (coc > 0.003) {',
    '    vec3 suma = col; float radio = coc * 14.0;',
    '    for (int i = 0; i < 8; i++) {',
    '      float a = float(i) * 0.785398;',
    '      suma += texture(uColor, vUv + vec2(cos(a), sin(a)) * uTexel * radio).rgb;',
    '    }',
    '    col = mix(col, suma / 9.0, clamp(coc * 1.6, 0.0, 1.0));',
    '  }',
    '  /* motion blur direccional (velocidad de cámara) */',
    '  vec2 vel = uVelocidadPantalla * uMotionBlur;',
    '  if (dot(vel, vel) > 0.0000001) {',
    '    vec3 suma = col;',
    '    for (int i = 1; i <= 6; i++) {',
    '      float t = float(i) / 6.0 - 0.5;',
    '      suma += texture(uColor, vUv + vel * t).rgb;',
    '    }',
    '    col = suma / 7.0;',
    '  }',
    '  col += texture(uBloom, vUv).rgb * uBloomFuerza;',
    '  col *= uExposicion;',
    '  col.r *= 1.0 + uTemperatura; col.b *= 1.0 - uTemperatura;',
    '  col = aces(col);',
    '  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));',
    '  col = mix(vec3(lum), col, uSaturacion);',
    '  col = clamp((col - 0.5) * uContraste + 0.5, 0.0, 1.0);',
    '  float vin = 1.0 - uVineta * smoothstep(0.35, 1.05, length(centro) * 1.6);',
    '  col *= vin;',
    '  frag = vec4(pow(col, vec3(0.95)), 1.0);',
    '}'
  ].join('\n');

  /* Cielo dinámico completo (sustituye FS_CIELO). Rayo por píxel con la
     base de cámara: uFrente/uDerecha/uArriba = ejes de la vista,
     uAspecto = ancho/alto, uFovTan = tan(fov/2). Colores y sol salen de
     parametrosCielo(hora). Incluye disco solar, halo, nubes fBm baratas
     y estrellas con centelleo. */
  var GLSL_CIELO_VERTEX = GLSL_POST_VERTEX.replace('vUv = p * 0.5 + 0.5;', 'vUv = p;');
  var GLSL_CIELO = [
    '#version 300 es',
    'precision highp float;',
    'in vec2 vUv;',
    'uniform vec3 uFrente, uDerecha, uArriba;',
    'uniform vec3 uSolDir, uColorCenit, uColorHorizonte, uColorSol;',
    'uniform float uAspecto, uFovTan, uEstrellas, uNubes, uTiempo;',
    'out vec4 frag;',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float ruido(vec2 p){',
    '  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),',
    '             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);',
    '}',
    'void main(){',
    '  vec3 dir = normalize(uFrente + (uDerecha * vUv.x * uAspecto + uArriba * vUv.y) * uFovTan);',
    '  float t = clamp(dir.y * 1.6 + 0.12, 0.0, 1.0);',
    '  vec3 col = mix(uColorHorizonte, uColorCenit, pow(t, 0.75));',
    '  float haciaSol = max(dot(dir, normalize(uSolDir)), 0.0);',
    '  col += uColorSol * pow(haciaSol, 350.0) * 3.0;',          // disco
    '  col += uColorSol * pow(haciaSol, 8.0) * 0.35;',           // halo
    '  col += uColorSol * pow(haciaSol, 2.0) * 0.12 * (1.0 - t);', // resplandor horizonte
    '  if (dir.y > 0.015 && uNubes > 0.01) {',
    '    vec2 cuv = dir.xz / (dir.y + 0.18) * 1.4 + uTiempo * vec2(0.006, 0.002);',
    '    float n = ruido(cuv) * 0.55 + ruido(cuv * 2.3) * 0.30 + ruido(cuv * 5.1) * 0.15;',
    '    float nube = smoothstep(0.52, 0.78, n) * uNubes * smoothstep(0.015, 0.16, dir.y);',
    '    vec3 colorNube = mix(uColorHorizonte * 1.05, vec3(1.02), 0.55) + uColorSol * pow(haciaSol, 3.0) * 0.25;',
    '    col = mix(col, colorNube, nube * 0.85);',
    '  }',
    '  if (uEstrellas > 0.01 && dir.y > 0.0) {',
    '    vec2 celda = floor(dir.xz / max(dir.y, 0.12) * 40.0);',
    '    float estrella = step(0.997, hash(celda));',
    '    float centelleo = 0.6 + 0.4 * sin(uTiempo * 3.0 + hash(celda + 7.0) * 40.0);',
    '    col += vec3(0.9, 0.95, 1.0) * estrella * centelleo * uEstrellas * smoothstep(0.0, 0.25, dir.y);',
    '  }',
    '  frag = vec4(col, 1.0);',
    '}'
  ].join('\n');

  /* Fragmento para pegar en el FS de la escena: muestreo triplanar del
     atlas (sin UVs en la geometría: usa posición y normal de mundo, que
     ultra.html ya pasa como vW y vN). Requiere:
       uniform sampler2D uAtlas;  (y opcional uAtlasNormal)
       varying/atributo con el id de material (ver integración).
     Devuelve albedo; el normal map triplanar perturba la normal. */
  var GLSL_TRIPLANAR = [
    '/* --- BrakvoGraficos: triplanar sobre atlas 3x2 --- */',
    'vec2 uvCeldaAtlas(float id, vec2 uv) {',
    '  vec2 celda = vec2(mod(id, 3.0), floor(id / 3.0));',
    '  vec2 local = fract(uv);',
    '  /* margen de medio téxel para que no sangre la celda vecina */',
    '  local = local * (254.0 / 256.0) + (1.0 / 256.0);',
    '  return (celda + local) / vec2(3.0, 2.0);',
    '}',
    'vec3 pesosTriplanar(vec3 n) {',
    '  vec3 w = pow(abs(n), vec3(4.0));',
    '  return w / max(w.x + w.y + w.z, 0.0001);',
    '}',
    'vec3 albedoTriplanar(sampler2D atlas, float id, vec3 posMundo, vec3 normal, float escala) {',
    '  vec3 w = pesosTriplanar(normal);',
    '  vec3 cx = texture(atlas, uvCeldaAtlas(id, posMundo.zy * escala)).rgb;',
    '  vec3 cy = texture(atlas, uvCeldaAtlas(id, posMundo.xz * escala)).rgb;',
    '  vec3 cz = texture(atlas, uvCeldaAtlas(id, posMundo.xy * escala)).rgb;',
    '  return cx * w.x + cy * w.y + cz * w.z;',
    '}',
    '/* Perturba la normal con el atlas de normales (aprox. barata y estable). */',
    'vec3 normalTriplanar(sampler2D atlasN, float id, vec3 posMundo, vec3 normal, float escala, float fuerza) {',
    '  vec3 w = pesosTriplanar(normal);',
    '  vec3 nx = texture(atlasN, uvCeldaAtlas(id, posMundo.zy * escala)).rgb * 2.0 - 1.0;',
    '  vec3 ny = texture(atlasN, uvCeldaAtlas(id, posMundo.xz * escala)).rgb * 2.0 - 1.0;',
    '  vec3 nz = texture(atlasN, uvCeldaAtlas(id, posMundo.xy * escala)).rgb * 2.0 - 1.0;',
    '  vec3 detalle = vec3(0.0, nx.y, nx.x) * w.x',
    '    + vec3(ny.x, 0.0, ny.y) * w.y',
    '    + vec3(nz.x, nz.y, 0.0) * w.z;',
    '  return normalize(normal + detalle * fuerza);',
    '}'
  ].join('\n');

  /* Reflejo planar simple para charcos/agua (pegar en el FS de la escena).
     uReflejo = FBO con la escena espejada (matrizReflejo), uReflejoVp =
     vp espejada. Si no se renderiza el reflejo, liga el cielo como
     textura y funciona como reflejo ambiental falso igual de decente. */
  var GLSL_REFLEJO = [
    '/* --- BrakvoGraficos: reflejo planar + Fresnel --- */',
    'vec3 reflejoPlanar(sampler2D texReflejo, vec4 posReflejo, vec2 distorsion) {',
    '  vec2 uv = posReflejo.xy / max(posReflejo.w, 0.0001) * 0.5 + 0.5;',
    '  uv += distorsion;',
    '  return texture(texReflejo, clamp(uv, 0.001, 0.999)).rgb;',
    '}',
    'float fresnelSchlick(vec3 normal, vec3 vista, float f0) {',
    '  float c = clamp(dot(normal, vista), 0.0, 1.0);',
    '  return f0 + (1.0 - f0) * pow(1.0 - c, 5.0);',
    '}',
    '/* Uso típico en un charco:',
    '   vec3 refl = reflejoPlanar(uReflejo, vReflejo, n.xz * 0.03);',
    '   col = mix(col, refl, fresnelSchlick(n, v, 0.04) * 0.85); */'
  ].join('\n');

  /* Niebla volumétrica FALSA (sin raymarching): niebla de altura +
     dispersión hacia el sol (god-rays insinuados) + bancos de ruido
     animados que derivan. Sustituye la niebla plana actual del FS.
     Uniforms sugeridos: uNieblaColor, uNieblaDensidad, uNieblaAltura,
     uSolDir, uColorSol, uTiempo. */
  var GLSL_NIEBLA = [
    '/* --- BrakvoGraficos: niebla volumétrica falsa --- */',
    'float ruidoNiebla(vec2 p) {',
    '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
    '}',
    'float fbmNiebla(vec2 p) {',
    '  float s = 0.0, a = 0.5;',
    '  for (int i = 0; i < 3; i++) {',
    '    vec2 i2 = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '    s += a * mix(mix(ruidoNiebla(i2), ruidoNiebla(i2 + vec2(1, 0)), f.x),',
    '                 mix(ruidoNiebla(i2 + vec2(0, 1)), ruidoNiebla(i2 + vec2(1, 1)), f.x), f.y);',
    '    p *= 2.1; a *= 0.5;',
    '  }',
    '  return s;',
    '}',
    'vec3 aplicarNiebla(vec3 col, vec3 posMundo, vec3 cam, vec3 solDir,',
    '                   vec3 colorNiebla, vec3 colorSol, float densidad,',
    '                   float alturaBanco, float tiempo) {',
    '  vec3 rayo = posMundo - cam;',
    '  float dist = length(rayo);',
    '  vec3 dir = rayo / max(dist, 0.0001);',
    '  /* densidad cae con la altura: bancos bajos, cielo limpio arriba */',
    '  float factorAltura = exp(-max(posMundo.y - alturaBanco, 0.0) * 0.14);',
    '  float bancos = 0.65 + 0.7 * fbmNiebla(posMundo.xz * 0.035 + tiempo * vec2(0.014, 0.006));',
    '  float f = 1.0 - exp(-dist * densidad * factorAltura * bancos);',
    '  /* luz del sol dispersada dentro de la niebla (halo volumétrico) */',
    '  float haciaSol = pow(max(dot(dir, normalize(solDir)), 0.0), 6.0);',
    '  vec3 colorFinal = colorNiebla + colorSol * haciaSol * 0.55;',
    '  return mix(col, colorFinal, clamp(f, 0.0, 0.92));',
    '}'
  ].join('\n');

  /* Agua animada barata: normal ondulada por tiempo para charcos/río,
     sin textura. Combina con GLSL_REFLEJO. */
  var GLSL_AGUA = [
    '/* --- BrakvoGraficos: normal de agua animada --- */',
    'vec3 normalAgua(vec2 xz, float tiempo, float fuerza) {',
    '  vec2 d = vec2(0.0);',
    '  d.x += sin(xz.x * 3.1 + tiempo * 1.7) * 0.5 + sin(xz.y * 5.3 - tiempo * 2.3) * 0.3;',
    '  d.y += cos(xz.y * 2.7 + tiempo * 1.4) * 0.5 + cos(xz.x * 4.9 + tiempo * 1.9) * 0.3;',
    '  return normalize(vec3(d.x * fuerza, 1.0, d.y * fuerza));',
    '}'
  ].join('\n');

  /* ---------------- ayudantes WebGL (con efecto, aislados) ----------------
     crearTexturaGL(gl, fuente, {repetir=true, mipmaps=true})
     fuente = canvas de generarTextura/generarAtlas o {ancho,alto,datos}.
     Devuelve la textura lista para ligar. Repetir usa REPEAT (las
     texturas son tileables); el atlas debe ir con repetir=false porque
     el triplanar ya hace fract() dentro de cada celda. */
  function crearTexturaGL(gl, fuente, opciones) {
    var o = opciones || {};
    var tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    if (fuente && fuente.datos) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fuente.ancho, fuente.alto, 0,
        gl.RGBA, gl.UNSIGNED_BYTE, fuente.datos);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
    }
    var envoltura = o.repetir === false ? gl.CLAMP_TO_EDGE : gl.REPEAT;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, envoltura);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, envoltura);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (o.mipmaps !== false) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      var aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.bindTexture(gl.TEXTURE_2D, null);
    return tex;
  }

  /* crearDestinoPost(gl, ancho, alto) -> {fbo, color, profundidad, ancho, alto}
     FBO para renderizar la escena antes del postproceso. Intenta HDR
     (RGBA16F, necesita EXT_color_buffer_float); si no, RGBA8 y el bloom
     trabaja con umbral < 1. La profundidad se expone como textura para
     el DOF. Redimensiona recreándolo cuando cambie el canvas. */
  function crearDestinoPost(gl, ancho, alto) {
    var hdr = !!gl.getExtension('EXT_color_buffer_float');
    var color = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, color);
    if (hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, ancho, alto, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, ancho, alto, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var profundidad = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, profundidad);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, ancho, alto, 0,
      gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    var fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, profundidad, 0);
    var completo = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, null);
    if (!completo) throw new Error('FBO de postproceso incompleto en este equipo');
    return { fbo: fbo, color: color, profundidad: profundidad, ancho: ancho, alto: alto, hdr: hdr };
  }

  return {
    version: '1.0.0',
    TIPOS: TIPOS,
    MATERIALES: MATERIALES,
    generarTextura: generarTextura,
    generarTodas: generarTodas,
    generarAtlas: generarAtlas,
    idMaterial: idMaterial,
    parametrosCielo: parametrosCielo,
    efectosCamara: efectosCamara,
    matrizReflejo: matrizReflejo,
    PRESETS_POST: PRESETS_POST,
    parametrosPost: parametrosPost,
    GLSL_POST_VERTEX: GLSL_POST_VERTEX,
    GLSL_BLOOM_BRILLO: GLSL_BLOOM_BRILLO,
    GLSL_BLOOM_DIFUMINAR: GLSL_BLOOM_DIFUMINAR,
    GLSL_POST_FINAL: GLSL_POST_FINAL,
    GLSL_CIELO_VERTEX: GLSL_CIELO_VERTEX,
    GLSL_CIELO: GLSL_CIELO,
    GLSL_TRIPLANAR: GLSL_TRIPLANAR,
    GLSL_REFLEJO: GLSL_REFLEJO,
    GLSL_NIEBLA: GLSL_NIEBLA,
    GLSL_AGUA: GLSL_AGUA,
    crearTexturaGL: crearTexturaGL,
    crearDestinoPost: crearDestinoPost,
    /* expuestos para pruebas / uso fino */
    _hash2: hash2, _fbm: fbm, _ruidoPeriodico: ruidoPeriodico
  };
});

/* ============================================================================
   CÓMO INTEGRAR EN ultra.html ACTUAL (sin reescribir el motor)
   ----------------------------------------------------------------------------
   Estado actual leído: WebGL2 instanciado, atributos loc 0 pos, 1 nor,
   2-5 matriz, 6 color, 7 par(rough,metal,emis). NO hay UVs. ACES y niebla
   plana viven en el FS de la escena; cielo = FS_CIELO de pantalla; se
   dibuja directo al canvas (sin FBO de color).

   1) TEXTURAS (cambio mínimo, recomendado):
      - <script src="graficos.js"></script> antes del script principal.
      - const G=BrakvoGraficos;
        const texAtlas = G.crearTexturaGL(gl, G.generarAtlas({tam:256}), {repetir:false});
        const texAtlasN = G.crearTexturaGL(gl, G.generarAtlas({tam:256,mapa:'normal'}), {repetir:false});
      - Añadir UN atributo instanciado nuevo loc 8 vec2 `mat` = (idMaterial, escala)
        (stride pasa de 88 a 96 bytes; en pon() se añade al final de la fila).
        Objetos sin textura: id = -1 y el shader usa vC como hoy.
      - En el FS: pegar GLSL_TRIPLANAR, declarar uniform sampler2D uAtlas,
        uAtlasNormal; pasar vMat desde el VS; y donde hoy dice vC:
          vec3 albedo = vC;
          vec3 n = normalize(vN);
          if (vMat.x >= 0.0) {
            albedo *= albedoTriplanar(uAtlas, vMat.x, vW, n, vMat.y) * 1.6;
            n = normalTriplanar(uAtlasNormal, vMat.x, vW, n, vMat.y, 0.55);
          }
        (multiplicar por vC conserva los tintes actuales de la escena).
      - Al construir: suelo->hierba, tablones->madera, charcos->agua,
        tierra->lodo, montañas->piedra, carrocería/cromo->metal, usando
        G.idMaterial('hierba') y G.MATERIALES.hierba.escala, y el `par`
        sale de G.MATERIALES[tipo] (roughness/metalness).
      - Ligar uAtlas en TEXTURE1 y uAtlasNormal en TEXTURE2 (la 0 ya es sombra).

   2) CIELO DINÁMICO:
      - Sustituir FS_CIELO por G.GLSL_CIELO y VS_CIELO por G.GLSL_CIELO_VERTEX
        (mismo VAO de triángulo). Por frame:
          const cielo = G.parametrosCielo(horaDelJuego); // p.ej. 17.8 atardecer
          uniforms: uSolDir=cielo.solDir, uColorCenit, uColorHorizonte,
          uColorSol, uEstrellas=cielo.estrellas, uNubes=0.55, uTiempo,
          uAspecto=w/h, uFovTan=Math.tan(fov/2), y la base de cámara
          uFrente/uDerecha/uArriba desde cams.e/cams.c (norm/cross ya existen).
        Y reutilizar cielo.solDir/colorSol/intensidadLuz/colorNiebla para
        solDir/solCol/luz/niebla de la escena: una sola fuente de verdad.
        Los presets actuales mapean a hora: campo_atardecer=18.2,
        campo_dia=11.5, bambu=10, noche_neon=21.5.

   3) NIEBLA VOLUMÉTRICA FALSA:
      - Pegar G.GLSL_NIEBLA en el FS y reemplazar el bloque de niebla plana
        por aplicarNiebla(col, vW, cam, solDir, uNieblaColor, solCol,
        0.0055, 0.0, tiempo). Costo: 3 octavas de ruido por píxel; en
        nivel Ligera bajar densidad o saltar bancos (uniform de calidad).

   4) REFLEJO PLANAR (charcos):
      - Opción barata (recomendada primero): sin pase extra, mezclar el
        color del cielo con fresnelSchlick + normalAgua(vW.xz, tiempo, .12)
        para distorsionar el especular. Ya se ve "mojado cine".
      - Opción completa: FBO media resolución, dibujar listas con
        vpReflejo = vp * G.matrizReflejo(0.16) invirtiendo el culling
        (gl.frontFace(gl.CW) y restaurar), pasar vReflejo = vpReflejo*w
        en el VS y muestrear con reflejoPlanar(). Solo en nivel Alta/Ultra.

   5) POSTPROCESO (bloom/DOF/motion blur/viñeta/ACES):
      - Crear destino = G.crearDestinoPost(gl, w, h) al cambiar tamaño;
        dibujar cielo+escena+partículas ahí en vez de al canvas.
      - QUITAR el ACES (y el pow final) del FS de la escena: ahora lo hace
        GLSL_POST_FINAL una sola vez. El cielo ya sale lineal.
      - Bloom (solo Media+): pase GLSL_BLOOM_BRILLO a FBO w/2, luego
        GLSL_BLOOM_DIFUMINAR horizontal y vertical ping-pong.
      - Pase final al canvas con GLSL_POST_VERTEX + GLSL_POST_FINAL,
        uColor=destino.color, uProfundidad=destino.profundidad,
        uBloom=resultado o textura negra, uCerca=0.1, uLejos=320,
        uTexel=[1/w,1/h], uVelocidadPantalla=[laneVel*0.0015, -vel*0.00035],
        y el resto desde G.parametrosPost('atardecer') según preset.
        Calidad: Ligera -> preset 'ligera' y sin FBO de bloom (solo viñeta
        + ACES); el DOF se apaga solo con dof=0.
      - Ojo: las partículas hoy mezclan con alfa; dentro del FBO HDR se
        ven igual. El HUD es HTML, no le afecta nada.

   6) CÁMARA:
      - const fx = G.efectosCamara({tiempo:estado.tiempo, velocidad:estado.vel,
          velMax:estado.velMax, choque:estado.choque,
          curva:clamp(estado.laneVel/6,-1,1), salto:clamp(estado.y/2,0,1)});
        fov += fx.fovExtra; cams.e[0]+=fx.sacudida[0]; cams.e[1]+=fx.sacudida[1]+fx.alturaExtra;
        y el up de M.look pasa a [sin(fx.roll), cos(fx.roll), 0].
        Sustituye la sacudida actual por choque (ya viene incluida).
   ============================================================================ */
