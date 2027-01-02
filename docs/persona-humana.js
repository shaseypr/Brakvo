/* Brakvo Persona Humana v3: describes una persona en palabras y los
   números la materializan a puro código — cara con quijada, nariz,
   boca, ojos, cejas, pelo natural hebra a hebra, cuello con manzana
   de Adán, piel con poros/venas. Cero assets, cero fotos.
   Uso: BrakvoPersonaHumana.crear(canvas, "hombre trigueño, 42 años,
   ojos marrones, cabello negro corto ondulado, barba corta, cejas
   gruesas, quijada fuerte, manzana de Adán, sonrisa leve") */
(function (global) {
  'use strict';
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rngDe(semilla) { let a = semilla >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function describir(descripcion) {
    const d = norm(descripcion || 'persona trigueña, ojos marrones, cabello negro corto, sonrisa leve, 35 años');
    const tiene = (...ws) => ws.some(w => d.includes(w));
    const edadM = d.match(/(\d{1,3})\s*(anos|years|year)/);
    const piel = tiene('piel oscura', 'moreno oscuro', 'dark skin', 'negra', 'negro de piel') ? 'oscura'
      : tiene('triguen', 'moreno', 'morena', 'canela', 'brown skin', 'tan') ? 'trigueña'
      : tiene('piel clara', 'blanco', 'blanca', 'fair', 'light skin') ? 'clara' : 'trigueña';
    const ojos = tiene('ojos verdes', 'green eyes') ? 'verdes' : tiene('ojos azules', 'blue eyes') ? 'azules'
      : tiene('ojos grises', 'gray eyes', 'grey eyes') ? 'grises' : tiene('ojos miel', 'hazel') ? 'miel' : 'marrones';
    const cabelloColor = tiene('cabello rubio', 'pelo rubio', 'blond', 'blonde') ? 'rubio'
      : tiene('cabello castano', 'pelo castano', 'brown hair') ? 'castaño'
      : tiene('cabello rojo', 'pelirroj', 'red hair', 'rojo', 'roja', 'red') ? 'rojo'
      : tiene('cabello gris', 'canoso', 'canosa', 'gray hair', 'grey hair') ? 'gris' : 'negro';
    const cabelloLargo = tiene('cabello largo', 'pelo largo', 'long hair', 'largo', 'larga', 'long') ? 'largo'
      : tiene('cabello mediano', 'pelo mediano', 'medium hair', 'mediano', 'mediana', 'medium') ? 'mediano'
      : tiene('calvo', 'calva', 'bald') ? 'calvo' : 'corto';
    const cabelloTipo = tiene('rizado', 'rizada', 'curly', 'afro') ? 'rizado'
      : tiene('ondulado', 'ondulada', 'wavy') ? 'ondulado' : 'lacio';
    const genero = tiene('mujer', 'woman', 'female', 'ella') ? 'mujer' : 'hombre';
    return {
      descripcion: String(descripcion || ''), semilla: hash(d),
      genero, edad: edadM ? Math.max(5, Math.min(95, +edadM[1])) : 35,
      piel, ojos, cabelloColor, cabelloLargo, cabelloTipo,
      barba: tiene('barba', 'beard') && !tiene('sin barba', 'no beard'),
      bigote: tiene('bigote', 'mustache', 'moustache'),
      sonrisa: tiene('sonrisa amplia', 'sonriendo mucho', 'big smile') ? 'amplia'
        : tiene('serio', 'seria', 'serious') ? 'seria' : 'leve',
      pecas: tiene('pecas', 'freckles'), lunar: tiene('lunar', 'mole'),
      nariz: tiene('nariz ancha', 'wide nose') ? 'ancha' : tiene('nariz fina', 'nariz recta', 'straight nose') ? 'recta' : 'natural',
      labios: tiene('labios gruesos', 'labios llenos', 'full lips') ? 'gruesos' : tiene('labios finos', 'thin lips') ? 'finos' : 'naturales',
      cara: tiene('cara ancha', 'mandibula fuerte', 'quijada fuerte', 'quijada marcada', 'wide face', 'strong jaw') ? 'ancha'
        : tiene('cara fina', 'cara ovalada', 'oval face') ? 'ovalada' : 'natural',
      cejas: tiene('cejas gruesas', 'thick brows') ? 'gruesas' : tiene('cejas finas', 'thin brows') ? 'finas' : 'naturales',
      quijada: tiene('quijada suave', 'soft jaw') ? 'suave' : genero === 'hombre' ? 'marcada' : 'suave',
      manzanaAdam: genero === 'hombre' && !tiene('sin manzana', 'no adam'),
      cuello: tiene('cuello grueso', 'thick neck') ? 'grueso' : tiene('cuello fino', 'thin neck') ? 'fino' : 'natural',
      detalle: 'quijada, nariz, boca, ojos, cejas, pelo natural, cuello y manzana de Adán',
      assets: 0, hechoDe: 'números'
    };
  }
  const PIEL = {
    clara: ['#f6d2ae', '#ecbb93', '#d29a6e', '#a57147', '#7d5230'],
    'trigueña': ['#e2aa7c', '#cd8f5f', '#ab7147', '#7f4f2e', '#5d371d'],
    oscura: ['#a06c46', '#86552f', '#653d20', '#452813', '#2e1a0d']
  };
  const OJOS = { marrones: ['#9a6530', '#5f3a1a', '#2a1709'], miel: ['#c9964a', '#7d4e22', '#38220f'], verdes: ['#86b56e', '#406b38', '#1a3016'], azules: ['#86aecb', '#3d6288', '#14263a'], grises: ['#aeb8be', '#626f77', '#222b31'] };
  const PELO = { negro: ['#5a4030', '#2a1a10', '#140b06'], 'castaño': ['#855a34', '#4e3018', '#261407'], rubio: ['#e8c984', '#bd9448', '#7d5c24'], rojo: ['#d17340', '#8f411e', '#4a1f0e'], gris: ['#dedede', '#9e9e9e', '#5c5c5c'] };

  function crear(canvas, descripcion) {
    const p = describir(descripcion), r = rngDe(p.semilla), x = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height, cx = W / 2, s = W / 1000;
    const piel = PIEL[p.piel], pelo = PELO[p.cabelloColor], iris = OJOS[p.ojos];
    const edadK = Math.max(0, Math.min(1, (p.edad - 25) / 55));
    const hombre = p.genero === 'hombre';
    /* Anatomía (lienzo 1000×1250): tercios reales de la cara */
    const fw = (p.cara === 'ancha' ? 244 : p.cara === 'ovalada' ? 214 : 228) * s;   // medio ancho pómulos
    const jawW = fw * (hombre ? (p.quijada === 'marcada' ? .84 : .76) : .70);        // ángulo de quijada
    const chinW = fw * (hombre ? .46 : .38);
    const hairTop = 104 * s, hairline = 282 * s, browY = 428 * s, eyeY = 478 * s;
    const noseTip = 608 * s, noseBase = 632 * s, mouthY = 708 * s, chinY = 828 * s;
    const neckW = (p.cuello === 'grueso' ? 104 : p.cuello === 'fino' ? 78 : 92) * s;
    const asim = (r() - .5) * 6 * s;
    /* Lotes: miles de poros/hebras agrupados por color, un solo trazo */
    const colaP = new Map(), colaC = new Map();
    function vaciarP() { for (const [k, v] of colaP) { const i = k.lastIndexOf('|'); x.globalAlpha = +k.slice(i + 1); x.fillStyle = k.slice(0, i); x.beginPath(); for (let j = 0; j < v.length; j += 4) x.rect(v[j] - v[j + 2], v[j + 1] - v[j + 3], v[j + 2] * 2, v[j + 3] * 2); x.fill(); } colaP.clear(); x.globalAlpha = 1; }
    function vaciarC() { for (const [k, v] of colaC) { const a = k.split('|'); x.globalAlpha = +a[2]; x.strokeStyle = a[0]; x.lineWidth = +a[1]; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); for (const pts of v) { x.moveTo(pts[0], pts[1]); if (pts.length === 4) x.lineTo(pts[2], pts[3]); else for (let i = 2; i < pts.length - 2; i += 2) x.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2); if (pts.length > 4) x.lineTo(pts[pts.length - 2], pts[pts.length - 1]); } x.stroke(); } colaC.clear(); x.globalAlpha = 1; }
    function el(ex, ey, rx, ry, color, alpha) {
      if (typeof color === 'string' && rx < 2.4 * s && ry < 2.4 * s) { const k = color + '|' + Math.round((alpha == null ? 1 : alpha) * 20) / 20; let v = colaP.get(k); if (!v) colaP.set(k, v = []); v.push(ex, ey, rx, ry); return; }
      x.globalAlpha = alpha == null ? 1 : alpha; x.fillStyle = color; x.beginPath(); x.ellipse(ex, ey, rx, ry, 0, 0, 7); x.fill(); x.globalAlpha = 1;
    }
    function suave(ex, ey, rx, ry, color, alpha) {
      const n = parseInt(color.slice(1), 16), rr = n >> 16 & 255, gg = n >> 8 & 255, bb = n & 255;
      x.save(); x.translate(ex, ey); x.scale(1, ry / rx);
      const gr = x.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, 'rgba(' + rr + ',' + gg + ',' + bb + ',' + alpha + ')');
      gr.addColorStop(.65, 'rgba(' + rr + ',' + gg + ',' + bb + ',' + alpha * .5 + ')');
      gr.addColorStop(1, 'rgba(' + rr + ',' + gg + ',' + bb + ',0)');
      x.fillStyle = gr; x.beginPath(); x.arc(0, 0, rx, 0, 7); x.fill(); x.restore();
    }
    function curva(pts, color, w, alpha) {
      if (w <= 1.8 * s) { const k = color + '|' + w.toFixed(2) + '|' + Math.round((alpha == null ? 1 : alpha) * 20) / 20; let v = colaC.get(k); if (!v) colaC.set(k, v = []); v.push(pts); return; }
      x.globalAlpha = alpha == null ? 1 : alpha; x.strokeStyle = color; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round';
      x.beginPath(); x.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length - 2; i += 2) x.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2);
      x.lineTo(pts[pts.length - 2], pts[pts.length - 1]); x.stroke(); x.globalAlpha = 1;
    }
    function vena(x0, y0, ang, largo, w, prof) { if (prof <= 0 || w < .4) return; let px = x0, py = y0; const pts = [px, py]; for (let i = 0; i < 5; i++) { ang += (r() - .5) * .45; px += Math.cos(ang) * largo / 5; py += Math.sin(ang) * largo / 5; pts.push(px, py); } curva(pts, '#5b7fa6', w, .10); vena(px, py, ang - .55, largo * .58, w * .6, prof - 1); vena(px, py, ang + .5, largo * .54, w * .56, prof - 1); }

    /* fondo estudio */
    let g = x.createRadialGradient(cx, H * .36, W * .06, cx, H * .5, W * .88);
    g.addColorStop(0, '#554a3c'); g.addColorStop(.55, '#2e2820'); g.addColorStop(1, '#14110e');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    suave(cx - W * .32, H * .2, W * .36, H * .3, '#9a764e', .20);
    suave(cx + W * .36, H * .32, W * .3, H * .36, '#3d4e63', .22);

    /* cabello largo detrás */
    if (p.cabelloLargo !== 'calvo' && p.cabelloLargo !== 'corto') {
      const largo = (p.cabelloLargo === 'largo' ? 1010 : 760) * s;
      g = x.createLinearGradient(0, hairTop, 0, largo); g.addColorStop(0, pelo[0]); g.addColorStop(.45, pelo[1]); g.addColorStop(1, pelo[2]);
      x.fillStyle = g; x.beginPath();
      x.moveTo(cx - fw * 1.22, largo);
      x.bezierCurveTo(cx - fw * 1.34, 420 * s, cx - fw * .95, hairTop, cx, hairTop - 12 * s);
      x.bezierCurveTo(cx + fw * .95, hairTop, cx + fw * 1.34, 420 * s, cx + fw * 1.22, largo);
      x.bezierCurveTo(cx + fw * .6, largo - 70 * s, cx - fw * .6, largo - 70 * s, cx - fw * 1.22, largo); x.fill();
    }

    /* CUELLO: trapecios, esternocleidomastoideos, manzana de Adán */
    g = x.createLinearGradient(cx - neckW, 0, cx + neckW, 0);
    g.addColorStop(0, piel[3]); g.addColorStop(.32, piel[1]); g.addColorStop(.62, piel[2]); g.addColorStop(1, piel[4]);
    x.fillStyle = g; x.beginPath();
    x.moveTo(cx - neckW * .92, 740 * s);
    x.bezierCurveTo(cx - neckW, 860 * s, cx - neckW * 1.02, 940 * s, cx - neckW * 1.55, 1006 * s);
    x.lineTo(cx + neckW * 1.55, 1006 * s);
    x.bezierCurveTo(cx + neckW * 1.02, 940 * s, cx + neckW, 860 * s, cx + neckW * .92, 740 * s);
    x.quadraticCurveTo(cx, 800 * s, cx - neckW * .92, 740 * s); x.closePath(); x.fill();
    suave(cx, 812 * s, neckW * 1.05, 46 * s, piel[4], .55);                 /* sombra bajo quijada */
    /* músculos diagonales del cuello */
    curva([cx - neckW * .78, 800 * s, cx - neckW * .42, 900 * s, cx - 16 * s, 992 * s], piel[3], 20 * s, .20);
    curva([cx + neckW * .78, 800 * s, cx + neckW * .42, 900 * s, cx + 16 * s, 992 * s], piel[4], 20 * s, .22);
    curva([cx - neckW * .62, 812 * s, cx - neckW * .3, 902 * s, cx - 8 * s, 986 * s], piel[0], 9 * s, .14);
    curva([cx + neckW * .62, 812 * s, cx + neckW * .3, 902 * s, cx + 8 * s, 986 * s], piel[0], 9 * s, .10);
    if (p.manzanaAdam) {
      const ay = 902 * s;
      suave(cx, ay + 14 * s, 30 * s, 26 * s, piel[4], .34);                  /* sombra bajo la manzana */
      x.beginPath();                                                          /* cartílago tiroides */
      x.moveTo(cx - 24 * s, ay - 22 * s);
      x.bezierCurveTo(cx - 27 * s, ay - 2 * s, cx - 17 * s, ay + 10 * s, cx, ay + 16 * s);
      x.bezierCurveTo(cx + 17 * s, ay + 10 * s, cx + 27 * s, ay - 2 * s, cx + 24 * s, ay - 22 * s);
      x.bezierCurveTo(cx + 11 * s, ay - 30 * s, cx - 11 * s, ay - 30 * s, cx - 24 * s, ay - 22 * s);
      x.closePath();
      g = x.createLinearGradient(cx - 32 * s, 0, cx + 32 * s, 0);
      g.addColorStop(0, piel[2]); g.addColorStop(.42, piel[1]); g.addColorStop(1, piel[3]);
      x.fillStyle = g; x.fill();
      curva([cx - 20 * s, ay - 15 * s, cx, ay - 7 * s, cx + 20 * s, ay - 15 * s], piel[4], 2.6 * s, .18);
      suave(cx - 9 * s, ay - 5 * s, 14 * s, 10 * s, piel[0], .28);
    }
    vena(cx - neckW * .55, 842 * s, 1.25, 96 * s, 2.6 * s, 2);
    vena(cx + neckW * .58, 838 * s, 1.9, 90 * s, 2.4 * s, 2);
    vaciarC();
    /* clavículas y ropa */
    curva([cx - 30 * s, 1002 * s, cx - 150 * s, 986 * s, cx - 258 * s, 1018 * s], piel[3], 7 * s, .35);
    curva([cx + 30 * s, 1002 * s, cx + 150 * s, 986 * s, cx + 258 * s, 1018 * s], piel[4], 7 * s, .35);
    g = x.createLinearGradient(0, 990 * s, 0, H); g.addColorStop(0, '#364c66'); g.addColorStop(1, '#141f2c');
    x.fillStyle = g; x.beginPath();
    x.moveTo(40 * s, H); x.bezierCurveTo(90 * s, 1060 * s, cx - 250 * s, 1006 * s, cx - neckW * 1.28, 1002 * s);
    x.quadraticCurveTo(cx, 1078 * s, cx + neckW * 1.28, 1002 * s);
    x.bezierCurveTo(cx + 250 * s, 1006 * s, 910 * s, 1060 * s, 960 * s, H); x.closePath(); x.fill();
    for (let i = 0; i < 2200; i++) el(r() * W, 1030 * s + r() * (H - 1030 * s), 1.1 * s, 1.1 * s, r() < .5 ? '#4d647f' : '#0e1722', .16);
    vaciarP();
    curva([cx - neckW * 1.28, 1002 * s, cx, 1078 * s, cx + neckW * 1.28, 1002 * s], '#86a6c2', 5 * s, .6);
    curva([cx - neckW * 1.2, 1018 * s, cx, 1092 * s, cx + neckW * 1.2, 1018 * s], '#0e1722', 4 * s, .5);

    /* OREJAS a la altura ojos–nariz, con hélix y lóbulo */
    function oreja(dir) {
      const ex = cx + dir * fw * .99, ey = 545 * s;
      g = x.createLinearGradient(ex - dir * 30 * s, 0, ex + dir * 30 * s, 0);
      g.addColorStop(0, piel[2]); g.addColorStop(1, piel[3]);
      x.fillStyle = g; x.beginPath();
      x.moveTo(ex - dir * 6 * s, ey - 72 * s);
      x.bezierCurveTo(ex + dir * 34 * s, ey - 78 * s, ex + dir * 42 * s, ey - 20 * s, ex + dir * 34 * s, ey + 38 * s);
      x.bezierCurveTo(ex + dir * 28 * s, ey + 78 * s, ex + dir * 8 * s, ey + 96 * s, ex - dir * 4 * s, ey + 92 * s);
      x.bezierCurveTo(ex - dir * 16 * s, ey + 60 * s, ex - dir * 14 * s, ey - 40 * s, ex - dir * 6 * s, ey - 72 * s);
      x.closePath(); x.fill();
      curva([ex + dir * 2 * s, ey - 58 * s, ex + dir * 28 * s, ey - 44 * s, ex + dir * 26 * s, ey + 18 * s, ex + dir * 12 * s, ey + 52 * s], piel[4], 5 * s, .5);
      curva([ex + dir * 8 * s, ey - 30 * s, ex + dir * 20 * s, ey - 6 * s, ex + dir * 10 * s, ey + 26 * s], piel[4], 4 * s, .45);
      suave(ex + dir * 10 * s, ey + 8 * s, 15 * s, 26 * s, piel[4], .5);
      el(ex + dir * 4 * s, ey + 80 * s, 10 * s, 14 * s, piel[2], .95);
      vena(ex - dir * 2 * s, ey - 52 * s, 1.5 + dir * .3, 70 * s, 1.7 * s, 2);
    }
    oreja(-1); oreja(1); vaciarC();

    /* CARA: frente, pómulos, quijada angular, mentón */
    function rostroPath() {
      x.beginPath();
      x.moveTo(cx + asim, hairline - 34 * s);
      x.bezierCurveTo(cx + fw * .62, hairline - 40 * s, cx + fw * .88, 330 * s, cx + fw * .94, 430 * s);
      x.bezierCurveTo(cx + fw, 505 * s, cx + fw * .97, 575 * s, cx + fw * .90, 640 * s);
      x.bezierCurveTo(cx + jawW * 1.04, 688 * s, cx + jawW, 716 * s, cx + jawW * .88, 748 * s);
      x.bezierCurveTo(cx + chinW * 1.25, 798 * s, cx + chinW, 818 * s, cx + asim * .5, chinY);
      x.bezierCurveTo(cx - chinW, 818 * s, cx - chinW * 1.25, 798 * s, cx - jawW * .88, 748 * s);
      x.bezierCurveTo(cx - jawW, 716 * s, cx - jawW * 1.04, 688 * s, cx - fw * .90, 640 * s);
      x.bezierCurveTo(cx - fw * .97, 575 * s, cx - fw, 505 * s, cx - fw * .94, 430 * s);
      x.bezierCurveTo(cx - fw * .88, 330 * s, cx - fw * .62, hairline - 40 * s, cx + asim, hairline - 34 * s);
      x.closePath();
    }
    g = x.createRadialGradient(cx - fw * .38, 360 * s, 40 * s, cx, 560 * s, fw * 1.72);
    g.addColorStop(0, piel[0]); g.addColorStop(.5, piel[1]); g.addColorStop(.85, piel[2]); g.addColorStop(1, piel[3]);
    rostroPath(); x.fillStyle = g; x.fill();
    x.save(); rostroPath(); x.clip();
    /* planos de luz: frente, sienes, pómulos, mejillas, quijada */
    suave(cx - fw * .18, 330 * s, fw * .66, 78 * s, piel[0], .40);
    suave(cx - fw * .86, 440 * s, fw * .3, 130 * s, piel[3], .34);
    suave(cx + fw * .88, 440 * s, fw * .3, 130 * s, piel[4], .38);
    suave(cx - fw * .58, 560 * s, fw * .4, 52 * s, piel[0], .36);
    suave(cx + fw * .6, 560 * s, fw * .4, 52 * s, piel[0], .28);
    suave(cx - fw * .6, 638 * s, fw * .38, 62 * s, '#c96a4a', .15);
    suave(cx + fw * .62, 638 * s, fw * .38, 62 * s, '#c96a4a', .13);
    suave(cx - fw * .72, 706 * s, fw * .36, 92 * s, piel[3], .30);
    suave(cx + fw * .74, 706 * s, fw * .36, 92 * s, piel[4], .34);
    suave(cx, chinY - 34 * s, chinW * 1.1, 36 * s, piel[0], .26);
    suave(cx - 104 * s, eyeY + 30 * s, 72 * s, 34 * s, piel[3], .22);
    suave(cx + 108 * s, eyeY + 30 * s, 72 * s, 34 * s, piel[3], .24);
    suave(cx, browY - 26 * s, fw * .62, 30 * s, piel[0], .22);
    for (let i = 0; i < 70; i++) suave(cx + (r() * 2 - 1) * fw * .8, 260 * s + r() * 540 * s, (26 + r() * 58) * s, (18 + r() * 42) * s, r() < .5 ? piel[0] : piel[3], .05 + r() * .06);
    suave(cx + fw * .8, 540 * s, fw * .34, 260 * s, piel[4], .18);
    /* poros finísimos por zona, sin ensuciar la piel */
    for (let i = 0; i < 20000; i++) {
      const px = cx + (r() * 2 - 1) * fw, py = (240 + r() * 580) * s;
      const dx = (px - cx) / fw, dy = (py - 530 * s) / (310 * s); if (dx * dx + dy * dy > 1) continue;
      const nariz = Math.abs(px - cx) < 46 * s && py > 500 * s && py < 650 * s;
      const mejilla = Math.abs(Math.abs(px - cx) - fw * .55) < 56 * s && py > 540 * s && py < 680 * s;
      if (r() > (nariz ? .92 : mejilla ? .6 : .3)) continue;
      el(px, py, (.55 + r() * .7) * s, (.55 + r() * .7) * s, r() < .72 ? piel[3] : piel[0], .07 + r() * .1);
    }
    if (p.pecas) for (let i = 0; i < 110; i++) el(cx + (r() * 2 - 1) * fw * .7, (545 + r() * 130) * s, (.8 + r() * 1.6) * s, (.8 + r() * 1.4) * s, piel[4], .16 + r() * .22);
    if (p.lunar) el(cx + fw * .52, 668 * s, 3.6 * s, 3.2 * s, piel[4], .9);
    vena(cx - fw * .8, 392 * s, .35, 76 * s, 1.9 * s, 2);
    vena(cx + fw * .8, 392 * s, 2.8, 76 * s, 1.9 * s, 2);
    const arrugas = Math.round(edadK * 3);
    for (let i = 0; i < arrugas; i++) curva([cx - fw * .46, (352 + i * 20) * s, cx, (344 + i * 20) * s, cx + fw * .46, (352 + i * 20) * s], piel[3], 1.6 * s, .14 + edadK * .2);
    curva([cx - 13 * s, 402 * s, cx - 15 * s, 436 * s], piel[3], 2.2 * s, .18 + edadK * .3);
    curva([cx + 13 * s, 402 * s, cx + 15 * s, 436 * s], piel[3], 2.2 * s, .18 + edadK * .3);

    /* NARIZ: puente, punta, alas y fosas */
    const nw = (p.nariz === 'ancha' ? 58 : p.nariz === 'recta' ? 43 : 50) * s;
    suave(cx - nw * .78, 545 * s, nw * .52, 82 * s, piel[3], .36);
    suave(cx + nw * .8, 545 * s, nw * .52, 82 * s, piel[4], .38);
    suave(cx - 6 * s, 535 * s, nw * .4, 88 * s, piel[0], .46);
    suave(cx, noseTip - 12 * s, nw * .66, 28 * s, piel[0], .52);
    el(cx - nw * .82, noseBase - 8 * s, nw * .46, 17 * s, piel[1]);
    el(cx + nw * .82, noseBase - 8 * s, nw * .46, 17 * s, piel[2]);
    suave(cx - nw * .82, noseBase - 14 * s, nw * .4, 12 * s, piel[0], .4);
    el(cx - nw * .5, noseBase - 2 * s, nw * .21, 6 * s, piel[4], .92);
    el(cx + nw * .5, noseBase - 2 * s, nw * .21, 6 * s, piel[4], .92);
    curva([cx - nw * 1.06, noseBase - 16 * s, cx - nw * .4, noseBase + 13 * s, cx + nw * .4, noseBase + 13 * s, cx + nw * 1.06, noseBase - 16 * s], piel[3], 2.8 * s, .5);
    curva([cx - nw * .98, noseBase - 24 * s, cx - nw * 1.12, noseBase - 2 * s, cx - nw * .92, noseBase + 8 * s], piel[4], 2.6 * s, .42);
    curva([cx + nw * .98, noseBase - 24 * s, cx + nw * 1.12, noseBase - 2 * s, cx + nw * .92, noseBase + 8 * s], piel[4], 2.6 * s, .42);
    for (let i = 0; i < 520; i++) el(cx + (r() * 2 - 1) * nw, (540 + r() * 82) * s, .7 * s, .7 * s, piel[4], .2);
    curva([cx - nw * 1.3, noseBase + 4 * s, cx - 86 * s, 668 * s, cx - 74 * s, mouthY + 16 * s], piel[3], 2.8 * s, .2 + edadK * .26);
    curva([cx + nw * 1.3, noseBase + 4 * s, cx + 86 * s, 668 * s, cx + 74 * s, mouthY + 16 * s], piel[3], 2.8 * s, .2 + edadK * .26);
    vaciarP(); vaciarC();

    /* BOCA: arco de cupido, volumen, comisuras */
    const mw = (p.sonrisa === 'amplia' ? 88 : 79) * s;
    const labio = p.labios === 'gruesos' ? 1.3 : p.labios === 'finos' ? .72 : 1;
    const subida = (p.sonrisa === 'amplia' ? 13 : p.sonrisa === 'leve' ? 6 : -2) * s;
    suave(cx, mouthY + 40 * s, mw * .74, 20 * s, piel[3], .3);
    suave(cx, mouthY - 52 * s, 15 * s, 17 * s, piel[3], .3);                    /* filtrum */
    curva([cx - 11 * s, mouthY - 62 * s, cx - 9 * s, mouthY - 34 * s], piel[3], 2.4 * s, .3);
    curva([cx + 11 * s, mouthY - 62 * s, cx + 9 * s, mouthY - 34 * s], piel[3], 2.4 * s, .3);
    x.beginPath();
    x.moveTo(cx - mw, mouthY - subida);
    x.bezierCurveTo(cx - mw * .62, mouthY - 24 * s * labio, cx - mw * .3, mouthY - 25 * s * labio, cx - 13 * s, mouthY - 17 * s * labio);
    x.quadraticCurveTo(cx, mouthY - 10 * s * labio, cx + 13 * s, mouthY - 17 * s * labio);
    x.bezierCurveTo(cx + mw * .3, mouthY - 25 * s * labio, cx + mw * .62, mouthY - 24 * s * labio, cx + mw, mouthY - subida);
    x.bezierCurveTo(cx + mw * .6, mouthY + 36 * s * labio, cx - mw * .6, mouthY + 36 * s * labio, cx - mw, mouthY - subida);
    x.closePath();
    g = x.createLinearGradient(0, mouthY - 28 * s, 0, mouthY + 40 * s);
    g.addColorStop(0, '#8a4f45'); g.addColorStop(.42, '#a26a5c'); g.addColorStop(1, '#71403a');
    x.fillStyle = g; x.fill(); x.save(); x.clip();
    suave(cx, mouthY - 12 * s * labio, mw * .8, 13 * s, '#6e352e', .55);
    suave(cx, mouthY + 20 * s * labio, mw * .6, 15 * s, '#d29a86', .5);
    if (p.sonrisa === 'amplia') { x.fillStyle = '#f7efe2'; x.beginPath(); x.ellipse(cx, mouthY + 2 * s, mw * .7, 15 * s, 0, 0, Math.PI); x.fill(); }
    for (let i = 0; i < 80; i++) { const px = cx + (r() * 2 - 1) * mw * .92; curva([px, mouthY - 15 * s, px + (r() - .5) * 5 * s, mouthY + 8 * s, px + (r() - .5) * 7 * s, mouthY + 27 * s * labio], '#77322b', 1 * s, .26); }
    x.restore(); vaciarC();
    curva([cx - mw, mouthY - subida, cx - mw * .42, mouthY + 3 * s, cx, mouthY + 1 * s, cx + mw * .42, mouthY + 3 * s, cx + mw, mouthY - subida], '#5a2620', 3.4 * s, .85);
    el(cx - mw, mouthY - subida, 3.6 * s, 2.8 * s, piel[4], .55);
    el(cx + mw, mouthY - subida, 3.6 * s, 2.8 * s, piel[4], .55);

    /* BARBA siguiendo la quijada + bigote conectado */
    if (p.barba || p.bigote) {
      if (p.barba) {
        x.beginPath();
        x.moveTo(cx - fw * .96, 548 * s);
        x.bezierCurveTo(cx - fw * .94, 660 * s, cx - jawW * 1.02, 724 * s, cx - jawW * .86, 756 * s);
        x.bezierCurveTo(cx - chinW * 1.3, 806 * s, cx - chinW, chinY - 2 * s, cx, chinY + 4 * s);
        x.bezierCurveTo(cx + chinW, chinY - 2 * s, cx + chinW * 1.3, 806 * s, cx + jawW * .86, 756 * s);
        x.bezierCurveTo(cx + jawW * 1.02, 724 * s, cx + fw * .94, 660 * s, cx + fw * .96, 548 * s);
        x.bezierCurveTo(cx + fw * .8, 640 * s, cx + mw * 1.35, 676 * s, cx + mw * 1.08, mouthY + 44 * s);
        x.bezierCurveTo(cx + mw * .5, mouthY + 62 * s, cx - mw * .5, mouthY + 62 * s, cx - mw * 1.08, mouthY + 44 * s);
        x.bezierCurveTo(cx - mw * 1.35, 676 * s, cx - fw * .8, 640 * s, cx - fw * .96, 548 * s);
        x.closePath();
        g = x.createLinearGradient(0, 560 * s, 0, chinY);
        g.addColorStop(0, 'rgba(20,11,6,.42)'); g.addColorStop(.55, 'rgba(20,11,6,.62)'); g.addColorStop(1, 'rgba(20,11,6,.78)');
        x.fillStyle = g; x.fill();
      }
      const densidad = p.barba ? 16000 : 2800;
      for (let i = 0; i < densidad; i++) {
        let px, py;
        if (p.barba && r() < .87) {
          const a = Math.PI * (.05 + r() * .9), rad = .86 + r() * .15;
          px = cx + Math.cos(a) * fw * .95 * rad; py = 512 * s + Math.sin(a) * 308 * s * rad;
          if (py < 575 * s) continue;
          if (Math.abs(px - cx) < mw * 1.14 && py > mouthY - 46 * s && py < mouthY + 58 * s) continue;
        } else {
          const u = r() * 2 - 1;
          px = cx + u * mw * .86; py = mouthY - 42 * s + Math.abs(u) * 13 * s + r() * 14 * s;
          if (Math.abs(px - cx) < 9 * s) continue;
        }
        const gris = r() < edadK * .32;
        curva([px, py, px + (r() - .5) * 5 * s, py + (5 + r() * 7) * s], gris ? '#b8b0a4' : pelo[1], 1.15 * s, .4 + r() * .32);
      }
      for (let i = 0; i < 3600; i++) { const u = r() * 2 - 1; if (Math.abs(u) < .07) continue;
        const px = cx + u * mw * .92, py = mouthY - 44 * s + Math.abs(u) * 15 * s + r() * 16 * s;
        curva([px, py, px + u * 5 * s, py + (6 + r() * 7) * s], r() < edadK * .3 ? '#b8b0a4' : pelo[2], 1.25 * s, .62); }
      if (p.barba) for (let i = 0; i < 2600; i++) { const dir = r() < .5 ? -1 : 1, tt = r();
        const px = cx + dir * (mw * 1.15 + tt * fw * .62), py = mouthY + 38 * s - tt * 118 * s + (r() - .5) * 34 * s;
        curva([px, py, px + (r() - .5) * 5 * s, py + (5 + r() * 7) * s], pelo[1], 1.1 * s, .3); }
      vaciarC();
    }

    /* OJOS almendra + CEJAS perfectas hebra a hebra */
    function ojo(dir) {
      const ex = cx + dir * 106 * s, ey = eyeY + (dir > 0 ? asim * .3 : -asim * .2);
      const ew = 47 * s, eh = 15.5 * s;
      suave(ex, ey - eh * 1.15, ew * 1.08, eh * 1.3, piel[3], .32);
      x.beginPath();
      x.moveTo(ex - ew, ey + eh * .18);
      x.bezierCurveTo(ex - ew * .5, ey - eh * 1.28, ex + ew * .42, ey - eh * 1.34, ex + ew, ey - eh * .12);
      x.bezierCurveTo(ex + ew * .44, ey + eh * .92, ex - ew * .46, ey + eh, ex - ew, ey + eh * .18);
      x.closePath();
      g = x.createRadialGradient(ex, ey, 3 * s, ex, ey, ew);
      g.addColorStop(0, '#fffaf2'); g.addColorStop(.7, '#f0e4d4'); g.addColorStop(1, '#c8ad94');
      x.fillStyle = g; x.fill(); x.save(); x.clip();
      suave(ex - ew * .74, ey, ew * .34, eh, '#c98a7a', .34);
      suave(ex + ew * .74, ey, ew * .34, eh, '#c98a7a', .34);
      for (let i = 0; i < 7; i++) { const sx = ex + (r() < .5 ? -ew : ew); curva([sx, ey + (r() - .5) * eh, ex + (r() - .5) * ew, ey + (r() - .5) * eh * .7], '#b84f4f', .9 * s, .34); }
      const ix = ex + dir * 2 * s, iy = ey - eh * .06, ir = eh * 1.02;
      g = x.createRadialGradient(ix, iy, 1, ix, iy, ir); g.addColorStop(0, iris[0]); g.addColorStop(.58, iris[1]); g.addColorStop(1, iris[2]);
      el(ix, iy, ir, ir, g);
      for (let i = 0; i < 420; i++) { const a = r() * 6.283, l1 = ir * (.3 + r() * .2), l2 = ir * (.7 + r() * .28); curva([ix + Math.cos(a) * l1, iy + Math.sin(a) * l1, ix + Math.cos(a) * l2, iy + Math.sin(a) * l2], r() < .5 ? iris[0] : iris[2], .8 * s, .55); }
      vaciarC();
      x.strokeStyle = iris[2]; x.lineWidth = 2.4 * s; x.beginPath(); x.arc(ix, iy, ir * .98, 0, 7); x.stroke();
      el(ix, iy, ir * .42, ir * .42, '#070403');
      el(ix - ir * .34, iy - ir * .38, ir * .16, ir * .16, '#ffffff', .96);
      el(ix + ir * .36, iy + ir * .34, ir * .08, ir * .08, '#ffffff', .5);
      x.restore();
      curva([ex - ew, ey + eh * .18, ex - ew * .42, ey - eh * 1.24, ex + ew * .44, ey - eh * 1.3, ex + ew, ey - eh * .12], '#38200f', 3.8 * s, .94);
      curva([ex - ew * .84, ey - eh * .8, ex, ey - eh * 1.78, ex + ew * .84, ey - eh * .8], piel[3], 2 * s, .44);
      curva([ex - ew * .86, ey + eh * .46, ex, ey + eh * 1.06, ex + ew * .86, ey + eh * .34], piel[3], 1.8 * s, .46);
      for (let i = 0; i < 44; i++) { const t = i / 43, px = ex - ew + t * ew * 2, py = ey - Math.sin(t * Math.PI) * eh * 1.26; curva([px, py, px + (t - .5) * 9 * s, py - (3.5 + r() * 4.5) * s], '#160d08', 1.35 * s, .84); }
      for (let i = 0; i < 20; i++) { const t = i / 19, px = ex - ew * .8 + t * ew * 1.6, py = ey + eh * .58 + Math.sin(t * Math.PI) * eh * .42; curva([px, py, px + (t - .5) * 6 * s, py + 4 * s], '#2a1a10', 1 * s, .52); }
      el(ex - dir * ew * .94, ey + eh * .2, ew * .09, eh * .24, '#d98a7a', .85);
      curva([ex - ew * .72, ey + eh * 1.6, ex, ey + eh * 2.1, ex + ew * .72, ey + eh * 1.6], piel[3], 3 * s, .16 + edadK * .2);
      /* ceja: forma ahusada perfecta, pelos en dirección natural */
      const grosor = p.cejas === 'gruesas' ? 1 : p.cejas === 'finas' ? .55 : .86;
      const bx0 = ex - dir * ew * 1.02, bx1 = ex + dir * ew * 1.22;   /* interior→exterior */
      for (let i = 0; i < 1900 * grosor; i++) {
        const t = Math.pow(r(), .92);
        const px = bx0 + (bx1 - bx0) * t;
        const arco = Math.sin(Math.min(1, t * 1.12) * Math.PI * .78);
        const py = browY - arco * 17 * s + (r() - .5) * 15 * s * grosor * (1 - t * .45);
        const largo = (15 - t * 6) * s;
        const ang = dir * (-.62 + t * .95);
        curva([px, py, px + Math.cos(ang) * largo * dir * dir, py + Math.sin(ang) * largo * .55 - 2 * s],
          r() < edadK * .1 ? '#8a7c6c' : pelo[2], 1.65 * s, .74);
      }
      vaciarC();
    }
    ojo(-1); ojo(1); vaciarP(); vaciarC();
    x.restore();

    /* PELO natural: volumen, nacimiento irregular, flujo y patillas */
    if (p.cabelloLargo !== 'calvo') {
      const sideY = p.cabelloLargo === 'corto' ? 560 * s : 640 * s;
      function peloPath() {
        x.beginPath();
        x.moveTo(cx - fw * 1.06, sideY);
        x.bezierCurveTo(cx - fw * 1.12, 340 * s, cx - fw * .98, hairTop + 58 * s, cx - fw * .5, hairTop + 8 * s);
        x.bezierCurveTo(cx - fw * .16, hairTop - 12 * s, cx + fw * .28, hairTop - 8 * s, cx + fw * .56, hairTop + 20 * s);
        x.bezierCurveTo(cx + fw * .96, hairTop + 62 * s, cx + fw * 1.1, 340 * s, cx + fw * 1.06, sideY);
        x.bezierCurveTo(cx + fw * 1.0, 470 * s, cx + fw * .94, 372 * s, cx + fw * .8, 318 * s);
        x.bezierCurveTo(cx + fw * .62, 272 * s, cx + fw * .34, hairline - 6 * s, cx + 8 * s, hairline + 8 * s);
        x.bezierCurveTo(cx - fw * .3, hairline - 12 * s, cx - fw * .6, 268 * s, cx - fw * .78, 314 * s);
        x.bezierCurveTo(cx - fw * .94, 370 * s, cx - fw * 1.0, 470 * s, cx - fw * 1.06, sideY);
        x.closePath();
      }
      peloPath();
      g = x.createLinearGradient(0, hairTop, 0, sideY);
      g.addColorStop(0, pelo[1]); g.addColorStop(.5, pelo[1]); g.addColorStop(1, pelo[2]);
      x.fillStyle = g; x.fill(); x.save(); peloPath(); x.clip();
      suave(cx - fw * .34, 190 * s, fw * .58, 74 * s, pelo[0], .34);
      suave(cx + fw * .55, 250 * s, fw * .42, 110 * s, pelo[2], .4);
      const hebras = p.cabelloTipo === 'rizado' ? 15000 : 20000;
      for (let i = 0; i < hebras; i++) {
        const lado = r() < .5 ? -1 : 1, u = Math.pow(r(), .62);
        const px = cx + lado * u * fw * 1.02;
        const py = hairTop + 26 * s + Math.abs(px - cx) * .3 + Math.pow(r(), 1.25) * (p.cabelloLargo === 'corto' ? 215 : 400) * s;
        const sube = (34 + r() * 62) * s;
        const onda = p.cabelloTipo === 'rizado' ? (r() - .5) * 40 * s
          : p.cabelloTipo === 'ondulado' ? lado * (8 + r() * 22) * s : lado * (3 + r() * 11) * s;
        const gris = r() < edadK * .24;
        curva([px, py, px + onda * .45, py - sube * .55, px + onda - lado * 6 * s, py - sube],
          gris ? '#c9c2b8' : (r() < .72 ? pelo[2] : r() < .78 ? pelo[1] : pelo[0]), 1.05 * s, .46);
      }
      vaciarC(); x.restore();
      /* nacimiento: pelitos cortos e irregulares, sin línea de casco */
      for (let i = 0; i < 1100; i++) {
        const t = r(), px = cx - fw * .82 + t * fw * 1.64;
        const py = hairline + 6 * s - Math.sin(t * Math.PI) * 26 * s + (r() - .5) * 9 * s;
        curva([px, py - 8 * s, px + (r() - .5) * 7 * s, py + (4 + r() * 8) * s], pelo[1], 1.05 * s, .52);
      }
      for (let i = 0; i < 150; i++) { const px = cx + (r() * 2 - 1) * fw * .92, py = hairTop + r() * 130 * s; curva([px, py, px + (r() - .5) * 28 * s, py + (20 + r() * 36) * s], pelo[0], 1.3 * s, .22); }
      /* patillas que conectan con la barba */
      if (hombre) for (const dir of [-1, 1]) for (let i = 0; i < 700; i++) {
        const px = cx + dir * fw * (.93 + r() * .07), py = (470 + r() * 120) * s;
        curva([px, py, px + dir * (r() - .5) * 6 * s, py + (8 + r() * 10) * s], pelo[1], 1.1 * s, .55);
      }
      vaciarC();
    } else {
      suave(cx, 250 * s, fw * .62, 52 * s, piel[0], .34);
      for (let i = 0; i < 600; i++) { const px = cx + (r() * 2 - 1) * fw * .9, py = 230 * s + r() * 180 * s; curva([px, py, px + (r() - .5) * 4 * s, py + 3 * s], pelo[1], .9 * s, .26); }
      vaciarC();
    }
    vaciarP(); vaciarC();
    g = x.createRadialGradient(cx, H * .42, W * .3, cx, H * .52, W * .8);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.4)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    return p;
  }
  global.BrakvoPersonaHumana = { describir, describe: describir, crear, create: crear, version: '3.0.0' };
})(typeof window !== 'undefined' ? window : globalThis);
