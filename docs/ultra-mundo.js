/* Brakvo Ultra — mundo vivo + animación/física ($0, sin dependencias)
   Determinista: misma semilla + mismos dt/entradas = mismo resultado.
   No usa Math.random ni Date. Compatible navegador (global BrakvoMundo)
   y Node (module.exports). Pensado pa' integrarse con ultra.html:
   dibujar(pon, {...}) emite instancias con la MISMA firma de pon() de Ultra:
     pon(geo,x,y,z,rx,ry,rz,sx,sy,sz,col,rough,metal,emis)
   geo: 'caja' | 'cil' | 'esf'. Entidades (cajas, criaturas, partículas,
   vehículo) viven en coordenadas de escena como pon(): x lateral,
   z negativo al frente, y arriba. Terreno/hierba/agua hacen scroll
   determinista con opts.mundoZ (= estado.dist en Ultra). */
(function (raiz) {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const suave = t => t * t * (3 - 2 * t);
const mezclaCol = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/* RNG con semilla (mulberry32) + hash 2D entero: base de todo lo procedural */
function rngDe(semilla) {
  let s = (semilla | 0) || 1;
  return function () {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash2(x, z, semilla) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(semilla | 0, 974711);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/* ruido de valor bilineal + fbm 3 octavas: alturas suaves y repetibles */
function ruido(x, z, semilla) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = suave(x - xi), zf = suave(z - zi);
  const a = hash2(xi, zi, semilla), b = hash2(xi + 1, zi, semilla);
  const c = hash2(xi, zi + 1, semilla), d = hash2(xi + 1, zi + 1, semilla);
  return lerp(lerp(a, b, xf), lerp(c, d, xf), zf) * 2 - 1;
}
function fbm(x, z, semilla) {
  return ruido(x, z, semilla) * 0.55 + ruido(x * 2.13, z * 2.13, semilla + 7) * 0.3
       + ruido(x * 4.41, z * 4.41, semilla + 13) * 0.15;
}

const CALIDADES = {
  baja:  { pasoTerreno: 5, pasoHierba: 2.7, hierbaMax: 260, climaMax: 140, particulasMax: 220 },
  media: { pasoTerreno: 4, pasoHierba: 1.9, hierbaMax: 620, climaMax: 320, particulasMax: 420 },
  alta:  { pasoTerreno: 3, pasoHierba: 1.35, hierbaMax: 1200, climaMax: 560, particulasMax: 700 }
};
CALIDADES.low = CALIDADES.baja; CALIDADES.medium = CALIDADES.media; CALIDADES.high = CALIDADES.alta;

const CLIMAS = { despejado: 'despejado', clear: 'despejado', lluvia: 'lluvia', rain: 'lluvia',
  polvo: 'polvo', dust: 'polvo', niebla: 'niebla', fog: 'niebla' };

/* paleta día/noche: [hora, solCol, luz, atardecer] — atardecer alimenta el
   uniform homónimo del shader de cielo de Ultra; noche = factor 0..1 extra */
const PALETA = [
  [0,    [0.35, 0.45, 0.75], 0.32, 0.25], [5,    [0.40, 0.48, 0.78], 0.38, 0.35],
  [6.5,  [1.00, 0.55, 0.30], 0.85, 1.00], [8.5,  [1.00, 0.85, 0.62], 1.25, 0.25],
  [12,   [1.00, 0.96, 0.86], 1.40, 0.00], [16.5, [1.00, 0.88, 0.66], 1.28, 0.20],
  [18.5, [1.00, 0.52, 0.28], 0.90, 1.00], [20,   [0.45, 0.50, 0.80], 0.45, 0.45],
  [24,   [0.35, 0.45, 0.75], 0.32, 0.25]
];

function crearMundo(op) {
  op = op || {};
  const semilla = (op.semilla != null ? op.semilla : op.seed != null ? op.seed : 20261226) | 0;
  let cal = CALIDADES[op.calidad || op.quality || 'media'] || CALIDADES.media;
  const rng = rngDe(semilla);
  const M = {
    semilla, tiempo: 0, hora: op.hora != null ? op.hora : (op.hour != null ? op.hour : 17.6),
    velocidadDia: op.velocidadDia != null ? op.velocidadDia : 0, /* horas/seg; 0 = fijo */
    amplitud: op.amplitud != null ? op.amplitud : 2.6,            /* altura máx. terreno */
    escala: op.escala != null ? op.escala : 0.035,                /* frecuencia terreno */
    nivelAgua: op.nivelAgua != null ? op.nivelAgua : (op.waterLevel != null ? op.waterLevel : -0.55),
    clima: 'despejado', intensidad: 0, viento: [0.6, 0.15], vientoFuerza: 1,
    centroX: 0, centroZ: -30, mundoZ: 0, planoX: null, anchoPlano: 7,
    cajas: [], pedazos: [], criaturas: [], vehiculo: null, _rng: rng, _cal: cal,
    _part: [], _acumClima: 0
  };
  for (let i = 0; i < cal.particulasMax; i++)
    M._part.push({ viva: false, tipo: '', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
                   vida: 0, max: 1, tam: 1, col: [1, 1, 1], grav: 0, giro: 0 });
  M.poner_calidad = function (nombre) { /* mapea con Calidad Auto de Ultra */
    cal = CALIDADES[nombre] || cal; M._cal = cal;
    while (M._part.length < cal.particulasMax)
      M._part.push({ viva: false, tipo: '', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
                     vida: 0, max: 1, tam: 1, col: [1, 1, 1], grav: 0, giro: 0 });
    return nombre;
  };
  M.setQuality = M.poner_calidad;

  /* ---------- terreno procedural ---------- */
  M.altura = function (x, z) { /* altura mundo (sin aplanar carril) */
    return fbm(x * M.escala, z * M.escala, semilla) * M.amplitud
         + ruido(x * 0.012 + 40, z * 0.012, semilla + 31) * M.amplitud * 0.7 + 0.75;
  };
  M.heightAt = M.altura;
  /* altura lista pa' escena: wz = mundoZ - zLocal; aplana cerca del carril */
  M.alturaEscena = function (x, zLocal) {
    let h = M.altura(x, M.mundoZ - zLocal);
    if (M.planoX != null) {
      const d = Math.abs(x - M.planoX), a = M.anchoPlano;
      if (d < a + 5) h = lerp(-0.55, h, suave(clamp((d - a) / 5, 0, 1)));
    }
    return h;
  };
  M.pendiente = function (x, z) { const e = 0.6;
    return [(M.altura(x + e, z) - M.altura(x - e, z)) / (2 * e),
            (M.altura(x, z + e) - M.altura(x, z - e)) / (2 * e)]; };
  M.slope = M.pendiente;
  M.sueloEn = function (x, zLocal) { return Math.max(M.alturaEscena(x, zLocal), M.nivelAgua); };

  /* ---------- cielo / ciclo día-noche ---------- */
  M.poner_hora = function (h) { M.hora = ((h % 24) + 24) % 24; return M.hora; };
  M.setTimeOfDay = M.poner_hora;
  M.cielo = function () {
    const h = M.hora; let i = 0;
    while (i < PALETA.length - 2 && PALETA[i + 1][0] < h) i++;
    const A = PALETA[i], B = PALETA[i + 1], t = clamp((h - A[0]) / (B[0] - A[0] || 1), 0, 1);
    const ang = (h - 6.5) / 12 * Math.PI; /* 6:30 sale, 18:30 se pone */
    let dir = [-Math.cos(ang) * 0.75, Math.sin(ang), 0.38];
    const noche = clamp(-dir[1] * 2.2, 0, 1);
    if (dir[1] < -0.08) dir = [0.45, 0.55, -0.35]; /* luna: luz fría tenue */
    else dir[1] = Math.max(dir[1], 0.04); /* sol rasante al amanecer/atardecer */
    const l = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const solDir = [dir[0] / l, dir[1] / l, dir[2] / l];
    const solCol = mezclaCol(A[1], B[1], t), luz = lerp(A[2], B[2], t);
    const atardecer = lerp(A[3], B[3], t);
    return { hora: h, solDir, sunDir: solDir, solCol, sunColor: solCol,
             luz, light: luz, atardecer, sunset: atardecer, noche, night: noche,
             niebla: M.clima === 'niebla' ? 0.55 * M.intensidad + 0.2
                   : M.clima === 'lluvia' ? 0.3 * M.intensidad : 0.08 };
  };
  M.sky = M.cielo;

  /* ---------- clima / viento / agua ---------- */
  M.poner_clima = function (tipo, intensidad) {
    M.clima = CLIMAS[String(tipo || 'despejado').toLowerCase()] || 'despejado';
    M.intensidad = M.clima === 'despejado' ? 0 : clamp(intensidad == null ? 0.8 : intensidad, 0, 1);
    return M.clima;
  };
  M.setWeather = M.poner_clima;
  M.poner_viento = function (x, z, fuerza) {
    M.viento = [x || 0, z || 0]; if (fuerza != null) M.vientoFuerza = fuerza; return M.viento;
  };
  M.setWind = M.poner_viento;
  M.poner_agua = function (nivel) { M.nivelAgua = nivel; return nivel; };
  M.setWater = M.poner_agua;
  M.agarre = function () { /* pa' la física del vehículo */
    return M.clima === 'lluvia' ? 1 - 0.38 * M.intensidad
         : M.clima === 'polvo' ? 1 - 0.15 * M.intensidad : 1;
  };
  M.grip = M.agarre;

  /* ---------- partículas (pool fijo, sin asignar en caliente) ---------- */
  function nacer(tipo, x, y, z, vx, vy, vz, vida, tam, col, grav) {
    for (let i = 0; i < M._part.length; i++) { const p = M._part[i];
      if (!p.viva) { p.viva = true; p.tipo = tipo; p.x = x; p.y = y; p.z = z;
        p.vx = vx; p.vy = vy; p.vz = vz; p.vida = p.max = vida; p.tam = tam;
        p.col = col; p.grav = grav || 0; p.giro = rng() * 6.28; return p; } }
    return null;
  }
  M.estallar = function (x, y, z, n, col, fuerza) { /* burst: chispas/polvo de choque */
    n = n || 14; col = col || [1, 0.8, 0.4]; fuerza = fuerza || 4;
    for (let i = 0; i < n; i++) { const a = rng() * 6.283, r = (0.3 + rng() * 0.7) * fuerza;
      nacer('chispa', x, y, z, Math.cos(a) * r, rng() * fuerza * 0.9, Math.sin(a) * r,
            0.45 + rng() * 0.6, 0.5 + rng(), col, 9); }
  };
  M.burst = M.estallar;
  function climaPaso(dt) {
    if (M.intensidad <= 0) return;
    const objetivo = Math.round(cal.climaMax * M.intensidad);
    let vivas = 0; for (const p of M._part) if (p.viva && p.tipo === M.clima) vivas++;
    M._acumClima += dt * objetivo * 1.4;
    while (M._acumClima >= 1 && vivas < objetivo) { M._acumClima -= 1; vivas++;
      const x = M.centroX + (rng() - 0.5) * 56, z = M.centroZ + (rng() - 0.5) * 86;
      if (M.clima === 'lluvia')
        nacer('lluvia', x, 11 + rng() * 4, z, M.viento[0] * 3, -17 - rng() * 6,
              M.viento[1] * 3, 1.1, 1, [0.65, 0.8, 1], 0);
      else if (M.clima === 'polvo')
        nacer('polvo', x, 0.3 + rng() * 2.6, z, M.viento[0] * (2.5 + rng() * 3),
              0.25 + rng() * 0.5, M.viento[1] * 2.5, 2.2 + rng() * 2, 1.6 + rng() * 2.2,
              [0.82, 0.7, 0.5], -0.15);
      else if (M.clima === 'niebla')
        nacer('niebla', x, 0.6 + rng() * 2.2, z, M.viento[0] * 0.7, 0.03,
              M.viento[1] * 0.7, 4 + rng() * 3, 4 + rng() * 4, [0.85, 0.9, 0.95], 0);
    }
    if (M._acumClima > 4) M._acumClima = 4;
  }

  /* ---------- cajas destruibles ---------- */
  M.crear_caja = function (x, y, z, tam, salud) {
    const c = { x, y: y == null ? M.sueloEn(x, z) + (tam || 1.1) / 2 : y, z,
                tam: tam || 1.1, salud: salud || 30, saludMax: salud || 30, viva: true,
                giro: (hash2(Math.round(x * 10), Math.round(z * 10), semilla) - 0.5) * 0.5 };
    M.cajas.push(c); return c;
  };
  M.addCrate = M.crear_caja;
  M.romper_caja = function (c, dirX, dirZ, fuerza) {
    if (!c || !c.viva) return false; c.viva = false; fuerza = fuerza || 5;
    const n = 9 + Math.round(c.tam * 5);
    for (let i = 0; i < n; i++) { const a = rng() * 6.283, r = rng() * fuerza * 0.55;
      M.pedazos.push({ x: c.x + (rng() - 0.5) * c.tam * 0.7, y: c.y + (rng() - 0.5) * c.tam * 0.7,
        z: c.z + (rng() - 0.5) * c.tam * 0.7,
        vx: Math.cos(a) * r + (dirX || 0) * fuerza * 0.5, vy: 2.5 + rng() * fuerza * 0.8,
        vz: Math.sin(a) * r + (dirZ || 0) * fuerza * 0.5,
        rx: rng() * 3, ry: rng() * 3, rz: rng() * 3,
        wx: (rng() - 0.5) * 11, wy: (rng() - 0.5) * 11, wz: (rng() - 0.5) * 11,
        tam: c.tam * (0.16 + rng() * 0.24), vida: 2.6 + rng() * 1.6,
        col: mezclaCol([0.42, 0.29, 0.17], [0.62, 0.45, 0.27], rng()) }); }
    M.estallar(c.x, c.y, c.z, 10, [0.75, 0.6, 0.4], 3.2);
    return true;
  };
  M.breakCrate = M.romper_caja;
  M.golpear = function (x, y, z, radio, dano, dirX, dirZ) { /* hitAt: daño en esfera */
    let rotas = 0;
    for (const c of M.cajas) { if (!c.viva) continue;
      const d = Math.hypot(c.x - x, c.y - y, c.z - z);
      if (d < (radio || 1.6) + c.tam * 0.6) { c.salud -= dano || 30;
        if (c.salud <= 0 && M.romper_caja(c, dirX, dirZ, 4 + (dano || 30) * 0.08)) rotas++; } }
    return rotas;
  };
  M.hitAt = M.golpear;

  /* ---------- criatura / personaje procedural ---------- */
  M.crear_criatura = function (x, z, opC) {
    opC = opC || {};
    const c = { x: x || 0, z: z == null ? -18 : z, y: 0, rumbo: rng() * 6.283,
      fase: rng() * 6.283, vel: 0, velMax: opC.velocidad || opC.speed || 1.15,
      escala: opC.escala || opC.scale || 1, tipo: opC.tipo || opC.type || 'criatura',
      col: opC.color || [0.93, 0.9, 0.85], col2: opC.color2 || [0.25, 0.18, 0.14],
      destino: null, espera: rng() * 2, radio: opC.radio || 16, casaX: x || 0, casaZ: z == null ? -18 : z };
    c.y = M.sueloEn(c.x, c.z); M.criaturas.push(c); return c;
  };
  M.addCreature = M.crear_criatura;
  function criaturaPaso(c, dt) {
    if (!c.destino) { c.espera -= dt; c.vel = lerp(c.vel, 0, dt * 4);
      if (c.espera <= 0) { const a = rng() * 6.283, r = rng() * c.radio;
        c.destino = [c.casaX + Math.cos(a) * r, c.casaZ + Math.sin(a) * r * 0.7]; } }
    else {
      const dx = c.destino[0] - c.x, dz = c.destino[1] - c.z, d = Math.hypot(dx, dz);
      if (d < 0.7) { c.destino = null; c.espera = 1.2 + rng() * 3.2; }
      else { /* rumbo = rotación Y de pon(): frente = [-sin, -cos] */
        let deseado = Math.atan2(-dx, -dz), dif = deseado - c.rumbo;
        while (dif > Math.PI) dif -= 6.283; while (dif < -Math.PI) dif += 6.283;
        c.rumbo += clamp(dif, -dt * 2.4, dt * 2.4);
        c.vel = lerp(c.vel, c.velMax * clamp(1 - Math.abs(dif), 0.15, 1), dt * 3);
        c.x += -Math.sin(c.rumbo) * c.vel * dt; c.z += -Math.cos(c.rumbo) * c.vel * dt;
      }
    }
    c.fase += dt * (2.2 + c.vel * 4.6) * (c.vel > 0.05 ? 1 : 0.22);
    c.y = M.sueloEn(c.x, c.z);
  }

  /* ---------- vehículo: aceleración/freno/dirección/salto/AABB ---------- */
  M.crear_vehiculo = function (opV) {
    opV = opV || {};
    const v = { x: opV.x || 0, y: opV.y || 0, z: opV.z || 0, vx: 0, vy: 0, vz: 0,
      vel: 0, rumbo: opV.rumbo || 0, enSuelo: true, giroRueda: 0,
      inclinacion: 0, cabeceo: 0, choque: 0, eventos: [],
      velMax: opV.velMax || opV.maxSpeed || 24, reversaMax: 8,
      aceleracion: opV.aceleracion || 13, frenada: opV.frenada || 26,
      giro: opV.giro || 1.9, saltoFuerza: opV.saltoFuerza || 7.2, gravedad: 19,
      mitad: opV.mitad || [0.8, 0.45, 1.35], suelo: opV.suelo, terreno: !!opV.terreno };
    M.vehiculo = v; return v;
  };
  M.createVehicle = M.crear_vehiculo;
  function sueloVehiculo(v) {
    if (typeof v.suelo === 'function') return v.suelo(v.x, v.z);
    if (typeof v.suelo === 'number') return v.suelo;
    return v.terreno ? M.altura(v.x, v.z) : 0;
  }
  function aabbDe(o) { /* acepta {x,y,z,sx,sy,sz}|{x,y,z,tam}|{minX..maxZ} */
    if (o.minX != null) return o;
    const sx = o.sx || o.tam || 1, sy = o.sy || o.tam || 1, sz = o.sz || o.tam || 1;
    return { minX: o.x - sx / 2, maxX: o.x + sx / 2, minY: o.y - sy / 2, maxY: o.y + sy / 2,
             minZ: o.z - sz / 2, maxZ: o.z + sz / 2 };
  }
  M.aabb = aabbDe;
  M.solapa = function (a, b) { const A = aabbDe(a), B = aabbDe(b);
    return A.minX < B.maxX && A.maxX > B.minX && A.minY < B.maxY && A.maxY > B.minY
        && A.minZ < B.maxZ && A.maxZ > B.minZ; };
  M.overlaps = M.solapa;

  M.paso_vehiculo = function (v, entrada, dt, obstaculos) {
    v = v || M.vehiculo; if (!v) return null;
    entrada = entrada || {}; dt = clamp(dt || 0.016, 0, 0.05);
    v.eventos.length = 0;
    const gas = entrada.gas || entrada.acelerar || entrada.accelerate ? 1 : 0;
    const freno = entrada.freno || entrada.brake ? 1 : 0;
    let dir = entrada.direccion != null ? entrada.direccion
            : entrada.steer != null ? entrada.steer
            : (entrada.der || entrada.right ? 1 : 0) - (entrada.izq || entrada.left ? 1 : 0);
    dir = clamp(dir, -1, 1);
    const agarre = M.agarre();
    if (gas) v.vel += (v.vel < 0 ? v.frenada : v.aceleracion) * dt;
    else if (freno) v.vel -= (v.vel > 0.4 ? v.frenada : v.aceleracion * 0.55) * dt;
    else v.vel -= v.vel * 0.55 * dt; /* arrastre / rodadura */
    v.vel = clamp(v.vel, -v.reversaMax, v.velMax);
    if (Math.abs(v.vel) < 0.02 && !gas && !freno) v.vel = 0;
    /* dirección: más giro a velocidad media, menos a tope; der = rumbo baja
       porque frente=[-sin(rumbo),-cos(rumbo)] como la rotación Y de pon() */
    const factorGiro = clamp(Math.abs(v.vel) / 7, 0, 1) * (1 - clamp(Math.abs(v.vel) / v.velMax, 0, 1) * 0.45);
    v.rumbo -= dir * v.giro * factorGiro * Math.sign(v.vel || 1) * agarre * dt;
    const fx = -Math.sin(v.rumbo), fz = -Math.cos(v.rumbo);
    v.vx = fx * v.vel; v.vz = fz * v.vel;
    v.x += v.vx * dt; v.z += v.vz * dt;
    const suelo = sueloVehiculo(v) + v.mitad[1];
    if ((entrada.salto || entrada.jump) && v.enSuelo) {
      v.vy = v.saltoFuerza; v.enSuelo = false; v.eventos.push('salto'); }
    if (!v.enSuelo || v.y > suelo + 0.001) {
      v.vy -= v.gravedad * dt; v.y += v.vy * dt;
      if (v.y <= suelo) { v.y = suelo;
        if (!v.enSuelo && v.vy < -3) { v.eventos.push('aterrizaje');
          M.estallar(v.x, suelo - v.mitad[1] + 0.15, v.z, 8, [0.8, 0.72, 0.55], 2.4); }
        v.vy = 0; v.enSuelo = true; }
    } else { v.y = suelo; v.vy = 0; v.enSuelo = true; }
    /* colisión AABB: obstáculos dados + cajas vivas del mundo */
    const lista = obstaculos ? obstaculos.slice() : [];
    for (const c of M.cajas) if (c.viva) lista.push(c);
    for (const o of lista) {
      const b = aabbDe(o), m = v.mitad;
      if (!(v.x + m[0] > b.minX && v.x - m[0] < b.maxX && v.y + m[1] > b.minY
         && v.y - m[1] < b.maxY && v.z + m[2] > b.minZ && v.z - m[2] < b.maxZ)) continue;
      const impacto = Math.abs(v.vel);
      if (o.viva !== undefined && o.salud !== undefined && impacto > 4.2) {
        if (M.romper_caja(o, fx, fz, 3 + impacto * 0.45)) {
          v.eventos.push('caja_rota'); v.vel *= 0.82; continue; } }
      /* aterrizar encima si venía cayendo sobre el techo */
      if (v.vy <= 0 && v.y - m[1] > b.maxY - 0.65) {
        v.y = b.maxY + m[1]; v.vy = 0; v.enSuelo = true; continue; }
      const px = Math.min(v.x + m[0] - b.minX, b.maxX - (v.x - m[0]));
      const pz = Math.min(v.z + m[2] - b.minZ, b.maxZ - (v.z - m[2]));
      if (px < pz) v.x += (v.x < (b.minX + b.maxX) / 2 ? -px : px);
      else v.z += (v.z < (b.minZ + b.maxZ) / 2 ? -pz : pz);
      if (impacto > 2.5) { v.eventos.push('choque'); v.choque = 1;
        M.estallar(v.x + fx, v.y, v.z + fz, 10, [1, 0.75, 0.35], 3.4); }
      v.vel *= impacto > 2.5 ? 0.32 : 0.7;
    }
    v.giroRueda += v.vel * dt * 2.2;
    v.inclinacion = lerp(v.inclinacion, clamp(dir * Math.abs(v.vel) * 0.012, -0.3, 0.3), dt * 7);
    v.cabeceo = lerp(v.cabeceo, clamp(-v.vy * 0.02 + (gas ? -0.035 : freno ? 0.05 : 0), -0.3, 0.35), dt * 7);
    v.choque = Math.max(0, v.choque - dt * 2);
    return v;
  };
  M.stepVehicle = M.paso_vehiculo;

  /* ---------- actualizar todo ---------- */
  M.actualizar = function (dt, opU) {
    dt = clamp(dt || 0.016, 0, 0.05); opU = opU || {};
    M.tiempo += dt;
    if (M.velocidadDia) M.poner_hora(M.hora + M.velocidadDia * dt);
    if (opU.centroX != null) M.centroX = opU.centroX;
    if (opU.centroZ != null) M.centroZ = opU.centroZ;
    if (opU.mundoZ != null) M.mundoZ = opU.mundoZ;
    if (opU.planoX !== undefined) M.planoX = opU.planoX;
    climaPaso(dt);
    for (const p of M._part) { if (!p.viva) continue;
      p.vida -= dt; if (p.vida <= 0) { p.viva = false; continue; }
      p.vy -= p.grav * dt;
      if (p.tipo === 'polvo' || p.tipo === 'niebla') { p.vx += Math.sin(M.tiempo * 1.7 + p.giro) * dt * 0.7; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.tipo === 'lluvia' && p.y < M.sueloEn(p.x, p.z) + 0.1) {
        if (rng() < 0.12) nacer('chispa', p.x, p.y + 0.06, p.z, (rng() - 0.5) * 1.4,
                                1 + rng(), (rng() - 0.5) * 1.4, 0.28, 0.4, [0.7, 0.85, 1], 9);
        p.viva = false; }
      if (p.y < -2) p.viva = false;
    }
    for (let i = M.pedazos.length - 1; i >= 0; i--) { const d = M.pedazos[i];
      d.vida -= dt; if (d.vida <= 0) { M.pedazos.splice(i, 1); continue; }
      d.vy -= 17 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      d.rx += d.wx * dt; d.ry += d.wy * dt; d.rz += d.wz * dt;
      const s = M.sueloEn(d.x, d.z) + d.tam / 2;
      if (d.y < s) { d.y = s; d.vy = Math.abs(d.vy) > 1.6 ? -d.vy * 0.42 : 0;
        d.vx *= 0.72; d.vz *= 0.72; d.wx *= 0.6; d.wy *= 0.6; d.wz *= 0.6; } }
    for (const c of M.criaturas) criaturaPaso(c, dt);
    if (opU.entrada && M.vehiculo) M.paso_vehiculo(M.vehiculo, opU.entrada, dt, opU.obstaculos);
    return M;
  };
  M.update = M.actualizar;

  /* datos pa'l shader de puntos de Ultra: [x,y,z,tam] por partícula viva */
  M.datos_particulas = function (salida) {
    salida = salida || new Float32Array(cal.particulasMax * 4); let n = 0;
    for (const p of M._part) { if (!p.viva || p.tipo === 'lluvia') continue;
      salida[n * 4] = p.x; salida[n * 4 + 1] = p.y; salida[n * 4 + 2] = p.z;
      salida[n * 4 + 3] = p.tam * clamp(p.vida / p.max * 2, 0, 1); n++; }
    return { datos: salida, cantidad: n, data: salida, count: n };
  };
  M.particleData = M.datos_particulas;

  /* ---------- dibujar: emite instancias vía pon() de Ultra ---------- */
  const COL = { arena: [0.76, 0.66, 0.45], hierba: [0.17, 0.4, 0.15], hierba2: [0.3, 0.55, 0.2],
    roca: [0.42, 0.44, 0.48], nieve: [0.94, 0.96, 1], agua: [0.16, 0.42, 0.72],
    flor: [0.95, 0.72, 0.85], madera: [0.5, 0.36, 0.2], madera2: [0.38, 0.26, 0.14] };
  M.dibujar = function (pon, opD) {
    opD = opD || {};
    if (opD.mundoZ != null) M.mundoZ = opD.mundoZ;
    if (opD.dist != null) M.mundoZ = opD.dist;
    if (opD.centroX != null) M.centroX = opD.centroX;
    if (opD.planoX !== undefined) M.planoX = opD.planoX;
    if (opD.anchoPlano != null) M.anchoPlano = opD.anchoPlano;
    const cx = M.centroX, radioX = opD.radioX || 30, prof = opD.profundidad || 96;
    const zMin = -(prof), zMax = opD.zMax != null ? opD.zMax : 8;
    const t = M.tiempo, stats = { terreno: 0, hierba: 0, agua: 0, particulas: 0,
                                  cajas: 0, pedazos: 0, criaturas: 0, instancias: 0 };
    const P = function () { stats.instancias++; pon.apply(null, arguments); };

    if (opD.terreno !== false) {
      const paso = cal.pasoTerreno;
      /* rejilla alineada al mundo: no "nada" al avanzar el scroll */
      const wz0 = Math.floor((M.mundoZ - zMax) / paso) * paso;
      for (let wz = wz0; wz < M.mundoZ - zMin + paso; wz += paso) {
        const z = -(wz - M.mundoZ);
        for (let gx = Math.floor((cx - radioX) / paso) * paso; gx < cx + radioX; gx += paso) {
          const h = M.alturaEscena(gx + paso / 2, z - paso / 2);
          const hum = hash2(Math.round(gx / paso), Math.round(wz / paso), semilla + 51);
          let col = h < M.nivelAgua + 0.35 ? COL.arena
                  : h > M.amplitud * 0.95 ? COL.nieve
                  : h > M.amplitud * 0.55 ? COL.roca
                  : mezclaCol(COL.hierba, COL.hierba2, hum);
          const grosor = Math.max(1.2, h + 2.2);
          P('caja', gx + paso / 2, h - grosor / 2, z - paso / 2, 0, 0, 0,
            paso + 0.06, grosor, paso + 0.06, col, 0.95, 0, 0);
          stats.terreno++;
          if (opD.agua !== false && h < M.nivelAgua + 0.12
              && !(M.planoX != null && Math.abs(gx + paso / 2 - M.planoX) < M.anchoPlano)) {
            /* agua animada: ola suave + brillo especular (rough bajo, metal) */
            const ola = Math.sin(t * 1.9 + gx * 0.45 + wz * 0.38) * 0.045
                      + Math.sin(t * 3.1 + wz * 0.9) * 0.02;
            P('caja', gx + paso / 2, M.nivelAgua + ola, z - paso / 2, 0, 0, 0,
              paso + 0.06, 0.09, paso + 0.06,
              mezclaCol(COL.agua, [0.45, 0.75, 0.95], 0.5 + ola * 6), 0.06, 0.35, 0.05);
            stats.agua++;
          }
        }
      }
    }
    if (opD.hierba !== false) {
      const paso = cal.pasoHierba, viento = 0.14 + M.vientoFuerza * 0.1
        + (M.clima === 'lluvia' || M.clima === 'polvo' ? M.intensidad * 0.22 : 0);
      const wz0 = Math.floor((M.mundoZ - zMax) / paso) * paso;
      let puestas = 0;
      for (let wz = wz0; wz < M.mundoZ - zMin && puestas < cal.hierbaMax; wz += paso) {
        const z = -(wz - M.mundoZ);
        for (let gx = Math.floor((cx - radioX) / paso) * paso; gx < cx + radioX && puestas < cal.hierbaMax; gx += paso) {
          const celdaX = Math.round(gx / paso), celdaZ = Math.round(wz / paso);
          const h1 = hash2(celdaX, celdaZ, semilla + 77);
          if (h1 > 0.52) continue;
          const x = gx + h1 * paso, zz = z - hash2(celdaZ, celdaX, semilla + 78) * paso;
          if (M.planoX != null && Math.abs(x - M.planoX) < M.anchoPlano - 0.4) continue;
          const suelo = M.alturaEscena(x, zz);
          if (suelo < M.nivelAgua + 0.08) continue;
          const alto = 0.42 + h1 * 0.55;
          /* viento: ola viajera por posición + ráfaga por tiempo */
          const mecida = Math.sin(t * 2.3 + x * 0.55 + wz * 0.42) * viento
                       + Math.sin(t * 0.7 + wz * 0.08) * viento * 0.6;
          const col = h1 > 0.47 ? COL.flor : mezclaCol(COL.hierba, COL.hierba2, h1 * 2);
          P('caja', x + mecida * alto * 0.4, suelo + alto / 2, zz,
            mecida * 0.35, h1 * 3.14, mecida, 0.07, alto, 0.07, col, 0.9, 0, 0);
          puestas++; stats.hierba++;
        }
      }
    }
    if (opD.cajas !== false) for (const c of M.cajas) { if (!c.viva) continue;
      const dano = 1 - c.salud / c.saludMax;
      const col = mezclaCol(COL.madera, [0.3, 0.2, 0.12], dano * 0.7);
      P('caja', c.x, c.y, c.z, 0, c.giro, 0, c.tam, c.tam, c.tam, col, 0.85, 0, 0);
      const f = c.tam / 2 + 0.03; /* cruz de tablones al frente */
      P('caja', c.x, c.y, c.z + f, 0, c.giro, 0.78, c.tam * 1.25, c.tam * 0.16, 0.05, COL.madera2, 0.85, 0, 0);
      P('caja', c.x, c.y, c.z + f, 0, c.giro, -0.78, c.tam * 1.25, c.tam * 0.16, 0.05, COL.madera2, 0.85, 0, 0);
      P('caja', c.x, c.y + f, c.z, 0, c.giro, 0, c.tam * 1.04, 0.06, c.tam * 0.3, COL.madera2, 0.85, 0, 0);
      stats.cajas++;
    }
    for (const d of M.pedazos) {
      const esc = d.tam * clamp(d.vida, 0, 1);
      P('caja', d.x, d.y, d.z, d.rx, d.ry, d.rz, esc, esc * 0.7, esc, d.col, 0.9, 0, 0);
      stats.pedazos++;
    }
    if (opD.criaturas !== false) for (const c of M.criaturas) {
      dibujarCriatura(P, c, t); stats.criaturas++;
    }
    if (opD.particulas !== false) for (const p of M._part) { if (!p.viva) continue;
      const vidaT = clamp(p.vida / p.max * 2.2, 0, 1);
      if (p.tipo === 'lluvia') /* gota = raya fina inclinada por viento */
        P('caja', p.x, p.y, p.z, 0, 0, clamp(M.viento[0] * 0.16, -0.5, 0.5),
          0.035, 0.55, 0.035, p.col, 0.1, 0.2, 0.25);
      else if (p.tipo === 'polvo') /* niebla va por datos_particulas (puntos con alfa) */
        P('esf', p.x, p.y, p.z, 0, p.giro + t * 0.4, 0,
          p.tam * 0.55 * vidaT, p.tam * 0.24 * vidaT, p.tam * 0.55 * vidaT, p.col, 1, 0, 0);
      else if (p.tipo === 'niebla') continue;
      else /* chispa */
        P('caja', p.x, p.y, p.z, p.giro + t * 9, p.giro, 0,
          0.09 * p.tam, 0.09 * p.tam, 0.09 * p.tam, p.col, 0.4, 0, 0.9 * vidaT);
      stats.particulas++;
    }
    return stats;
  };
  M.draw = M.dibujar;

  function dibujarCriatura(P, c, t) {
    const s = c.escala, andar = clamp(c.vel / (c.velMax || 1), 0, 1);
    const rebote = Math.abs(Math.sin(c.fase)) * 0.07 * andar * s;
    const cos = Math.cos(c.rumbo), sin = Math.sin(c.rumbo);
    /* local (dx derecha, dz atrás) -> escena, igual que la rotación Y de pon() */
    const L = (dx, dz) => [c.x + (dx * cos + dz * sin) * s, c.z + (-dx * sin + dz * cos) * s];
    const parte = (geo, dx, dy, dz, rx, ry, rz, sx, sy, sz, col, rough, emis) => {
      const p = L(dx, dz);
      P(geo, p[0], c.y + dy * s + rebote, p[1], rx, c.rumbo + (ry || 0), rz || 0,
        sx * s, sy * s, sz * s, col, rough == null ? 0.85 : rough, 0, emis || 0);
    };
    if (c.tipo === 'persona' || c.tipo === 'person') {
      const swing = Math.sin(c.fase) * 0.65 * andar;
      parte('caja', 0, 1.02, 0, 0.06 * andar, 0, 0, 0.52, 0.72, 0.3, c.col2);       /* torso */
      parte('esf', 0, 1.62 + Math.sin(c.fase * 2) * 0.02, -0.02,
            Math.sin(t * 0.9 + c.fase) * 0.08, Math.sin(t * 0.6 + c.fase) * 0.35 * (1 - andar),
            0, 0.42, 0.46, 0.42, [0.85, 0.62, 0.45]);                               /* cabeza mira */
      parte('caja', 0, 1.84, 0.02, 0, 0, 0, 0.46, 0.16, 0.46, c.col);               /* gorra */
      for (const lado of [-1, 1]) {
        parte('cil', lado * 0.36, 1.0, Math.sin(c.fase + (lado > 0 ? Math.PI : 0)) * 0.2 * andar,
              swing * lado, 0, lado * 0.12, 0.16, 0.66, 0.16, c.col2);             /* brazos */
        parte('cil', lado * 0.16, 0.36, Math.sin(c.fase + (lado > 0 ? 0 : Math.PI)) * 0.24 * andar,
              -swing * lado, 0, 0, 0.2, 0.72, 0.2, [0.16, 0.18, 0.3]);             /* piernas */
      }
      return;
    }
    /* criatura cuadrúpeda: patas en diagonal, cabeza pasta/mira, cola menea */
    const pasta = (1 - andar) * (0.5 + 0.5 * Math.sin(t * 0.55 + c.fase));
    parte('esf', 0, 0.92, 0, 0, 0, Math.sin(c.fase) * 0.045 * andar, 0.95, 0.82, 1.65, c.col);
    parte('esf', 0.18, 1.05, 0.25, 0, 0, 0, 0.55, 0.45, 0.7, c.col2);              /* mancha */
    const cabezaY = 1.18 - pasta * 0.42, cabezaZ = -1.02 - pasta * 0.22;
    parte('caja', 0, cabezaY, cabezaZ, 0.25 + pasta * 0.55, Math.sin(t * 0.8 + c.fase) * 0.22 * (1 - andar),
          0, 0.52, 0.52, 0.58, c.col);                                              /* cabeza */
    parte('caja', 0, cabezaY - 0.14 - pasta * 0.1, cabezaZ - 0.38, pasta * 0.4, 0, 0,
          0.36, 0.3, 0.34, [0.9, 0.65, 0.65]);                                      /* hocico */
    for (const lado of [-1, 1]) {
      parte('caja', lado * 0.34, cabezaY + 0.3, cabezaZ + 0.08, 0, 0,
            lado * (0.5 + Math.sin(t * 3.1 + lado) * 0.14), 0.3, 0.12, 0.16, c.col); /* orejas */
      parte('esf', lado * 0.2, cabezaY + 0.1, cabezaZ - 0.3, 0, 0, 0,
            0.09, 0.09, 0.05, [0.05, 0.05, 0.06], 0.3, 0.2);                        /* ojos */
    }
    const patas = [[-0.32, -0.58, 0], [0.32, -0.58, Math.PI], [-0.32, 0.58, Math.PI], [0.32, 0.58, 0]];
    for (const [lx, lz, desfase] of patas) {
      const swing = Math.sin(c.fase + desfase) * andar;
      parte('cil', lx, 0.36, lz + swing * 0.26, swing * 0.55, 0, 0, 0.2, 0.74, 0.2, c.col);
      parte('caja', lx, 0.05 + Math.max(0, Math.cos(c.fase + desfase)) * 0.12 * andar,
            lz + swing * 0.34, 0, 0, 0, 0.22, 0.1, 0.3, c.col2);                    /* pezuña */
    }
    parte('cil', Math.sin(t * 4.2 + c.fase) * 0.16, 1.05, 0.95,
          0.7, 0, Math.sin(t * 4.2 + c.fase) * 0.55, 0.11, 0.85, 0.11, c.col);     /* cola */
  }
  return M;
}

const API = { crearMundo, createWorld: crearMundo, rngDe, hash2, ruido, fbm,
              CALIDADES, version: '1.0.0' };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
raiz.BrakvoMundo = API; raiz.BrakvoWorld = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
