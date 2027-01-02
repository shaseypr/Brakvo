/* Brakvo — pintado por GPU (WebGL2).

   Las caras que el motor 3D arma por código se suben UNA vez a la tarjeta.
   A partir de ahí el cuadro cuesta unos pocos uniforms y una llamada de
   dibujo: el procesador del teléfono queda libre para la lógica del juego.

   Todo sigue saliendo de código Brakvo: aquí no hay ni una imagen ni un
   archivo de modelo. Esto solo cambia dónde se pinta. */
(function () {
  'use strict';

  var VS = [
    '#version 300 es',
    'in vec3 aPos;',
    'in vec3 aNrm;',
    'in vec3 aCol;',
    'uniform mat4 uProj;',
    'uniform mat4 uVista;',
    'uniform mat4 uModelo;',
    'uniform vec3 uLuz1;',
    'uniform vec3 uLuz2;',
    'uniform vec3 uAmbiente;',
    'uniform vec3 uOjo;',
    'uniform vec3 uFondo;',
    'uniform float uNiebla;',
    'uniform float uPerfil;',
    'out vec3 vColor;',
    'void main() {',
    '  vec4 mundo = uModelo * vec4(aPos, 1.0);',
    '  vec4 vista = uVista * mundo;',
    '  gl_Position = uProj * vista;',
    '  vec3 n = normalize(mat3(uModelo) * aNrm);',
    '  float d1 = max(dot(n, normalize(uLuz1)), 0.0);',
    '  float d2 = max(dot(n, normalize(uLuz2)), 0.0);',
    '  vec3 base = aCol;',
    '  vec3 col = base * (uAmbiente + d1 * 1.05) + base * d2 * 0.28;',
    '  col += base * max(-n.y, 0.0) * 0.20;',
    '  vec3 haciaOjo = normalize(uOjo - mundo.xyz);',
    '  float filo = pow(1.0 - max(dot(n, haciaOjo), 0.0), 2.5);',
    '  col += vec3(0.72, 0.84, 1.0) * filo * uPerfil;',
    '  float prof = max(0.0, -vista.z);',
    '  float f = 1.0 - exp(-uNiebla * prof);',
    '  col = mix(col, uFondo, f);',
    '  vColor = col;',
    '}'
  ].join('\n');

  var FS = [
    '#version 300 es',
    'precision highp float;',
    'in vec3 vColor;',
    'out vec4 oColor;',
    'void main() { oColor = vec4(vColor, 1.0); }'
  ].join('\n');

  /* ---- matrices (columna mayor, como espera WebGL) ---- */
  function multiplicar(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) {
      for (var r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  /* foco en píxeles, igual que tresd.camara: x*foco/z cae en el ancho del lienzo */
  function perspectiva(foco, ancho, alto, cerca, lejos) {
    var o = new Float32Array(16);
    o[0] = 2 * foco / ancho;
    o[5] = 2 * foco / alto;
    o[10] = (lejos + cerca) / (cerca - lejos);
    o[11] = -1;
    o[14] = (2 * lejos * cerca) / (cerca - lejos);
    return o;
  }
  function mirarHacia(ojo, mira, arriba) {
    var zx = ojo[0] - mira[0], zy = ojo[1] - mira[1], zz = ojo[2] - mira[2];
    var l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    var xx = arriba[1] * zz - arriba[2] * zy, xy = arriba[2] * zx - arriba[0] * zz, xz = arriba[0] * zy - arriba[1] * zx;
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xy /= l; xz /= l;
    var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    var m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = zx;
    m[4] = xy; m[5] = yy; m[6] = zy;
    m[8] = xz; m[9] = yz; m[10] = zz;
    m[12] = -(xx * ojo[0] + xy * ojo[1] + xz * ojo[2]);
    m[13] = -(yx * ojo[0] + yy * ojo[1] + yz * ojo[2]);
    m[14] = -(zx * ojo[0] + zy * ojo[1] + zz * ojo[2]);
    m[15] = 1;
    return m;
  }
  function modelo(x, y, z, giroY, escala) {
    var c = Math.cos(giroY || 0), s = Math.sin(giroY || 0), e = escala == null ? 1 : escala;
    var m = new Float32Array(16);
    m[0] = c * e; m[1] = 0; m[2] = -s * e;
    m[4] = 0; m[5] = e; m[6] = 0;
    m[8] = s * e; m[9] = 0; m[10] = c * e;
    m[12] = x || 0; m[13] = y || 0; m[14] = z || 0; m[15] = 1;
    return m;
  }

  function hexARgb(hex) {
    var h = String(hex || '#808080').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h.slice(0, 6), 16);
    if (isNaN(n)) n = 0x808080;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  /* Compila las caras que guardó el motor (tresd.modelo) a un búfer plano:
     triángulos con posición, normal y color. Se hace UNA vez. */
  function compilar(caras) {
    var tris = 0;
    for (var i = 0; i < caras.length; i++) tris += Math.max(0, caras[i].p.length - 2);
    var datos = new Float32Array(tris * 3 * 9);
    var k = 0;
    for (var j = 0; j < caras.length; j++) {
      var cara = caras[j];
      var pts = cara.p;
      if (!pts || pts.length < 3) continue;
      var col = hexARgb(cara.c);
      /* normal de la cara, si el motor no trajo una por vértice */
      var nx = 0, ny = 0, nz = 0;
      if (cara.n && cara.n.length) {
        for (var q = 0; q < cara.n.length; q++) { nx += cara.n[q][0]; ny += cara.n[q][1]; nz += cara.n[q][2]; }
      } else {
        var a = pts[0], b = pts[1], c2 = pts[2];
        var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
        var vx = c2[0] - a[0], vy = c2[1] - a[1], vz = c2[2] - a[2];
        nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx;
      }
      var nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      for (var t = 1; t < pts.length - 1; t++) {
        var trio = [pts[0], pts[t], pts[t + 1]];
        for (var v = 0; v < 3; v++) {
          datos[k++] = trio[v][0]; datos[k++] = trio[v][1]; datos[k++] = trio[v][2];
          datos[k++] = nx; datos[k++] = ny; datos[k++] = nz;
          datos[k++] = col[0]; datos[k++] = col[1]; datos[k++] = col[2];
        }
      }
    }
    return { datos: datos, triangulos: tris, vertices: k / 9 };
  }

  function crear(canvas, opciones) {
    var opts = opciones || {};
    var gl = canvas.getContext('webgl2', {
      antialias: true, alpha: false, depth: true, stencil: false,
      powerPreference: 'high-performance', preserveDrawingBuffer: false
    });
    if (!gl) return null;
    function shader(tipo, fuente) {
      var s = gl.createShader(tipo);
      gl.shaderSource(s, fuente); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        throw new Error('shader: ' + gl.getShaderInfoLog(s));
      }
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link: ' + gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    var u = {};
    ['uProj', 'uVista', 'uModelo', 'uLuz1', 'uLuz2', 'uAmbiente', 'uOjo', 'uFondo', 'uNiebla', 'uPerfil'].forEach(function (n) {
      u[n] = gl.getUniformLocation(prog, n);
    });
    var aPos = gl.getAttribLocation(prog, 'aPos');
    var aNrm = gl.getAttribLocation(prog, 'aNrm');
    var aCol = gl.getAttribLocation(prog, 'aCol');
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);

    var modelos = {};

    return {
      gl: gl,
      subir: function (nombre, compilado) {
        var vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        var vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, compilado.datos, gl.STATIC_DRAW);
        var paso = 9 * 4;
        gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, paso, 0);
        gl.enableVertexAttribArray(aNrm); gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, paso, 12);
        gl.enableVertexAttribArray(aCol); gl.vertexAttribPointer(aCol, 3, gl.FLOAT, false, paso, 24);
        gl.bindVertexArray(null);
        modelos[nombre] = { vao: vao, triangulos: compilado.triangulos, vertices: compilado.vertices };
        return modelos[nombre];
      },
      /* Un cuadro. instancias: [{modelo, x, y, z, giro, escala}] */
      pintar: function (cuadro) {
        var ancho = canvas.width, alto = canvas.height;
        var fondo = hexARgb(cuadro.fondo || '#0b1119');
        gl.viewport(0, 0, ancho, alto);
        gl.clearColor(fondo[0], fondo[1], fondo[2], 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        var cam = cuadro.camara || {};
        var dist = cam.dist == null ? 4.9 : cam.dist;
        var inclinacion = (cam.inclinacion || 0) * Math.PI / 180;
        var giro = (cam.giro || 0) * Math.PI / 180;
        var mira = cam.mira || [0, -0.12, 0];
        var ojo = [
          mira[0] + dist * Math.sin(giro) * Math.cos(inclinacion),
          mira[1] + dist * Math.sin(inclinacion),
          mira[2] + dist * Math.cos(giro) * Math.cos(inclinacion)
        ];
        var proj = perspectiva(cam.foco == null ? 1320 : cam.foco, ancho, alto, 0.05, 60);
        var vista = mirarHacia(ojo, mira, [0, 1, 0]);
        gl.useProgram(prog);
        gl.uniformMatrix4fv(u.uProj, false, proj);
        gl.uniformMatrix4fv(u.uVista, false, vista);
        gl.uniform3fv(u.uLuz1, cam.luz1 || [-0.4, -0.66, 0.64]);
        gl.uniform3fv(u.uLuz2, cam.luz2 || [0.7, 0.2, -0.5]);
        var amb = cam.ambiente == null ? 0.62 : cam.ambiente;
        gl.uniform3f(u.uAmbiente, amb, amb * 1.0, amb * 1.02);
        gl.uniform3fv(u.uOjo, ojo);
        gl.uniform3fv(u.uFondo, fondo);
        gl.uniform1f(u.uNiebla, cam.niebla == null ? 0.10 : cam.niebla);
        gl.uniform1f(u.uPerfil, cam.perfil == null ? 0.20 : cam.perfil);
        var tri = 0;
        var lista = cuadro.instancias || [];
        for (var i = 0; i < lista.length; i++) {
          var inst = lista[i];
          var m = modelos[inst.modelo];
          if (!m) continue;
          gl.uniformMatrix4fv(u.uModelo, false, modelo(inst.x, inst.y, inst.z, inst.giro, inst.escala));
          gl.bindVertexArray(m.vao);
          gl.drawArrays(gl.TRIANGLES, 0, m.vertices);
          tri += m.triangulos;
        }
        gl.bindVertexArray(null);
        return { triangulos: tri, llamadas: lista.length };
      }
    };
  }

  globalThis.BrakvoGpu = { crear: crear, compilar: compilar };
})();
