/* Brakvo — pintor del módulo lienzo/canvas (Nivel 1).
   Toma la lista de comandos que devuelve BrakvoPlayground.runBrakvo y la
   pinta en un <canvas>. Un solo pintor para todos los hosts: carcasa del
   APK, editor, facil y paginas de ejemplo.
   Coordenadas logicas 0..ancho, 0..alto (por defecto 360x640); el host
   decide el tamano en CSS y aqui se escala para que quepa. */
(function () {
  var COLOR_FONDO = '#0b0f14';

  function ajustar(canvas, ancho, alto, modo) {
    var caja = canvas.getBoundingClientRect();
    var cw = Math.max(1, Math.round(caja.width || canvas.width || ancho));
    var ch = Math.max(1, Math.round(caja.height || canvas.height || alto));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    var sx = cw / ancho, sy = ch / alto;
    var escala = modo === 'cubrir' ? Math.max(sx, sy) : Math.min(sx, sy);
    var dx = (cw - ancho * escala) / 2, dy = (ch - alto * escala) / 2;
    var g = canvas.getContext('2d');
    g.setTransform(dpr * escala, 0, 0, dpr * escala, dpr * dx, dpr * dy);
    return { g: g, escala: escala, dx: dx, dy: dy, ancho: ancho, alto: alto, css: { ancho: cw, alto: ch } };
  }

  function marcoRedondo(g, x, y, w, h, r) {
    var radio = Math.max(0, Math.min(r, Math.min(w, h) / 2));
    g.beginPath();
    g.moveTo(x + radio, y);
    g.lineTo(x + w - radio, y); g.quadraticCurveTo(x + w, y, x + w, y + radio);
    g.lineTo(x + w, y + h - radio); g.quadraticCurveTo(x + w, y + h, x + w - radio, y + h);
    g.lineTo(x + radio, y + h); g.quadraticCurveTo(x, y + h, x, y + h - radio);
    g.lineTo(x, y + radio); g.quadraticCurveTo(x, y, x + radio, y);
    g.closePath();
  }

  // parsear convierte la salida del binario (líneas @DIBUJO|..., @SPRITE|...)
  // en lo mismo que devuelve BrakvoPlayground.runBrakvo: comandos, sprites,
  // fondo y texto suelto. Así un host pinta la salida de la CLI con este
  // mismo pintor, sprites incluidos.
  function parsear(texto) {
    var dibujos = [], sprites = {}, fondo = COLOR_FONDO, lineas = [];
    var crudas = String(texto == null ? '' : texto).split(/\r?\n/);
    for (var i = 0; i < crudas.length; i++) {
      var linea = crudas[i];
      if (linea.indexOf('@SPRITE|') === 0) {
        var d = linea.split('|');
        if (d.length >= 6) {
          sprites[d[1]] = { colores: d[4].split(','), filas: d[5].split(',') };
          dibujos.push(['D', d[1], d[4].split(','), d[5].split(',')]);
        }
        continue;
      }
      if (linea.indexOf('@DIBUJO|') !== 0) {
        if (linea.charAt(0) !== '@') lineas.push(linea);
        continue;
      }
      var p = linea.split('|');
      var t = p[1];
      if (t === 'LIMPIAR') { dibujos.length = 0; fondo = p[2] || COLOR_FONDO; continue; }
      if (t === 'FONDO') { fondo = p[2] || fondo; continue; }
      if (t === 'D' && p.length >= 7) {
        sprites[p[2]] = { colores: p[5].split(','), filas: p[6].split(',') };
        dibujos.push(['D', p[2], p[5].split(','), p[6].split(',')]);
        continue;
      }
      var n = function (v) { return parseFloat(v); };
      switch (t) {
        case 'R': dibujos.push(['R', n(p[2]), n(p[3]), n(p[4]), n(p[5]), p[6]]); break;
        case 'p': dibujos.push(['p', n(p[2]), n(p[3]), p[4]]); break;
        case 'r': dibujos.push(['r', n(p[2]), n(p[3]), n(p[4]), n(p[5]), p[6], n(p[7])]); break;
        case 'l': dibujos.push(['l', n(p[2]), n(p[3]), n(p[4]), n(p[5]), p[6], n(p[7])]); break;
        case 'c': dibujos.push(['c', n(p[2]), n(p[3]), n(p[4]), p[5], n(p[6])]); break;
        case 'C': dibujos.push(['C', n(p[2]), n(p[3]), n(p[4]), p[5]]); break;
        case 'm': dibujos.push(['m', n(p[2]), n(p[3]), n(p[4]), n(p[5]), n(p[6]), p[7], n(p[8])]); break;
        case 'e': dibujos.push(['e', n(p[2]), n(p[3]), n(p[4]), n(p[5]), p[6], n(p[7])]); break;
        case 'E': dibujos.push(['E', n(p[2]), n(p[3]), n(p[4]), n(p[5]), p[6]]); break;
        case 'Q': dibujos.push(['Q', n(p[2]), n(p[3]), n(p[4]), n(p[5]), n(p[6]), p[7]]); break;
        case 'S': dibujos.push(['S', p[2], n(p[3]), n(p[4]), n(p[5]), n(p[6])]); break;
        case 'P': {
          var plano = [];
          var pts = String(p[2] || '').split(';');
          for (var k = 0; k < pts.length; k++) {
            var xy = pts[k].split(',');
            plano.push(n(xy[0]), n(xy[1]));
          }
          dibujos.push(['P', plano, p[3]]);
          break;
        }
        case 't': {
          var col = p[p.length - 3], tam = n(p[p.length - 2]), ali = p[p.length - 1];
          var contenido = p.slice(4, p.length - 3).join('|');
          dibujos.push(['t', n(p[2]), n(p[3]), contenido, col, tam, ali]);
          break;
        }
        default: break;
      }
    }
    return { dibujos: dibujos, sprites: sprites, fondo: fondo, texto: lineas.join('\n') };
  }

  function pintar(canvas, dibujos, fondo, opciones) {
    var ancho = (opciones && opciones.ancho) || 360;
    var alto = (opciones && opciones.alto) || 640;
    var mapa = ajustar(canvas, ancho, alto, opciones && opciones.modo);
    var g = mapa.g;
    var sprites = (opciones && opciones.sprites) || {};
    var lista = dibujos || [];
    if (typeof dibujos === 'string') {
      var parsed = parsear(dibujos);
      lista = parsed.dibujos;
      fondo = parsed.fondo;
      sprites = Object.assign({}, parsed.sprites, sprites);
    }
    g.fillStyle = fondo || COLOR_FONDO;
    g.fillRect(0, 0, ancho, alto);
    for (var i = 0; i < lista.length; i++) {
      var c = lista[i];
      switch (c[0]) {
        case 'D':
          sprites[c[1]] = { colores: c[2], filas: c[3] };
          break;
        case 'R':
          g.fillStyle = c[5]; g.fillRect(c[1], c[2], c[3], c[4]); break;
        case 'p':
          g.fillStyle = c[3]; g.fillRect(c[1], c[2], 1, 1); break;
        case 'r':
          g.strokeStyle = c[5]; g.lineWidth = c[6] || 1;
          g.strokeRect(c[1], c[2], c[3], c[4]); break;
        case 'l':
          g.strokeStyle = c[5]; g.lineWidth = c[6] || 1; g.lineCap = 'round';
          g.beginPath(); g.moveTo(c[1], c[2]); g.lineTo(c[3], c[4]); g.stroke(); break;
        case 'c':
          g.strokeStyle = c[4]; g.lineWidth = c[5] || 1;
          g.beginPath(); g.arc(c[1], c[2], Math.max(0, c[3]), 0, Math.PI * 2); g.stroke(); break;
        case 'C':
          g.fillStyle = c[4];
          g.beginPath(); g.arc(c[1], c[2], Math.max(0, c[3]), 0, Math.PI * 2); g.fill(); break;
        case 'm':
          g.strokeStyle = c[6]; g.lineWidth = c[7] || 1;
          marcoRedondo(g, c[1], c[2], c[3], c[4], c[5]); g.stroke(); break;
        case 'e':
          g.strokeStyle = c[5]; g.lineWidth = c[6] || 1;
          g.beginPath(); g.ellipse(c[1], c[2], Math.max(0, c[3]), Math.max(0, c[4]), 0, 0, Math.PI * 2); g.stroke(); break;
        case 'E':
          g.fillStyle = c[5];
          g.beginPath(); g.ellipse(c[1], c[2], Math.max(0, c[3]), Math.max(0, c[4]), 0, 0, Math.PI * 2); g.fill(); break;
        case 'Q':
          g.fillStyle = c[6];
          marcoRedondo(g, c[1], c[2], c[3], c[4], c[5]); g.fill(); break;
        case 'S':
          var sp = sprites[c[1]];
          if (!sp) break;
          var esc = c[4] || 1, volt = c[5] === 1;
          for (var fy = 0; fy < sp.filas.length; fy++) {
            var fila = sp.filas[fy];
            for (var fx = 0; fx < fila.length; fx++) {
              var ch = fila.charAt(fx);
              if (ch === '.') continue;
              var idx = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(ch.toUpperCase());
              if (idx < 0 || idx >= sp.colores.length) continue;
              g.fillStyle = sp.colores[idx];
              var px = volt ? (fila.length - 1 - fx) : fx;
              g.fillRect(c[2] + px * esc, c[3] + fy * esc, esc, esc);
            }
          }
          break;
        case 'P':
          var plano = c[1];
          g.fillStyle = c[2];
          g.beginPath(); g.moveTo(plano[0], plano[1]);
          for (var k = 2; k < plano.length; k += 2) g.lineTo(plano[k], plano[k + 1]);
          g.closePath(); g.fill(); break;
        case 't':
          g.fillStyle = c[4];
          g.font = '600 ' + c[5] + 'px system-ui, -apple-system, Segoe UI, sans-serif';
          g.textAlign = c[6] === 'center' ? 'center' : (c[6] === 'right' ? 'right' : 'left');
          g.textBaseline = 'top';
          g.fillText(c[3], c[1], c[2]);
          break;
        default: break;
      }
    }
    return { comandos: lista.length, escala: mapa.escala, dx: mapa.dx, dy: mapa.dy, ancho: ancho, alto: alto };
  }

  globalThis.BrakvoLienzo = { pintar: pintar, parsear: parsear };
})();
