/* Brakvo — el guion de la figura de la malla, compartido con la pagina de tiempo real. */
(function () {
  var ANCHO = 520, ALTO = 700;
  function cabeza(lineas, orbitar) {
    lineas.push('usar "lienzo"', 'usar "tresd"');
    lineas.push('sea ANCHO = lienzo.ancho()', 'sea ALTO = lienzo.alto()');
    lineas.push('sea FOCO = minimo(2900, 1320 * ANCHO / 412)');
    lineas.push('lienzo.rect_lleno(0, 0, ANCHO, ALTO, "#0b1119")');
    lineas.push('tresd.camara(4.9, FOCO)', 'tresd.inclinar(4)', 'tresd.mirar(0, -0.12, 0)');
    if (orbitar) lineas.push('tresd.orbitar(' + orbitar + ')');
    lineas.push('tresd.ambiente(0.56)', 'tresd.brillo(0.05, 36)', 'tresd.luz(-0.4, -0.66, 0.64)');
    /* la luz que vuelve del piso: sin esto lo que mira para abajo se apaga */
    lineas.push('tresd.rebote(0.13, 0.45)');
    /* luz de contra: recorta la silueta contra el fondo */
    lineas.push('tresd.perfil(0.38, "#9dc4ff")');
    /* aire: lo que queda lejos se va al fondo, como en una calle de noche */
    lineas.push('tresd.niebla(0.10, "#0b1119")');
    lineas.push('tresd.luz2(0.7, 0.2, -0.5, "#6fa8ff", 0.8)', 'tresd.calidad(3)');
    lineas.push('tresd.ordenar(verdadero)');
    lineas.push('tresd.piso(-1.2, 12, "#2b3644", 8, "#33404f")', 'tresd.sombra(0, 0, 0.9, 0.5, -1.2)');
  }
  function programaPiezas() {
    var l = []; cabeza(l);
    l.push('tresd.personaje(0, -1.2, 0, 1.0, "#4a6fa8", 0, "#d9a06b", "#241a12", 0)');
    l.push('tresd.volcar()');
    return l.join('\n');
  }
  /* el cuerpo de malla: cada tramo es un tubo entre dos puntos y puede
     doblarse alrededor de su articulación (pivote). Los anillos del hombro,
     el codo, la cadera y la rodilla quedan cosidos, así que al caminar la
     malla se dobla sin abrirse. */
  function cuerpoMalla(l, paso, dx, seg, barato, calCuerpo) {
    var ROPA = '#232b38', PIEL = '#e8c6b2', PANT = '#1d2430', ZAP = '#d6dbe0', GUANTE = '#dfb492';
    /* los tenis van claros y los guantes de cuero claro: contra el pantalon
       oscuro lo oscuro desaparece a tamano de figura entera. */
    var ESC = 0.76, y = -0.2576;
    /* correr: desplaza la figura en el plano de la cámara, no en el mundo,
       así las cuatro poses quedan en fila aunque la cámara esté orbitada */
    var correr = dx || 0, hondo = -correr * 0.675;
    /* la cabeza va en su propio espacio: con enCabeza encendido, todo lo que se
       dibuje se encoge hacia el centro del craneo. Asi el personaje deja de ser
       cabezon y saca la proporcion de VIGILIA (6 cabezas de alto, no 4). */
    var enCabeza = false, kCab = 0.78, CABC = [0, 0.895, 0];
    function pt(p) {
      var px = p[0], py = p[1], pz = p[2];
      if (enCabeza) {
        px = px * kCab;
        py = CABC[1] + (py - CABC[1]) * kCab;
        pz = pz * kCab;
      }
      return [px * ESC + correr, py * ESC + y, pz * ESC + hondo];
    }
    /* costura o arruga: una línea que oscurece lo que pasa cerca */
    function raya(a, b, ancho, fuerza) {
      var A = pt(a), B = pt(b);
      l.push('tresd.raya(' + A[0] + ', ' + A[1] + ', ' + A[2] + ', ' + B[0] + ', ' + B[1] + ', ' + B[2] + ', ' + (ancho * ESC) + ', ' + fuerza + ')');
    }
    /* dedo: tubo de pocos lados, que la mano es chica y no aguanta 24 lados */
    function dedoTubo(a, b, r0, r1, c, giro, pivote) {
      var A = pt(a), B = pt(b);
      var extra = ', 8';
      if (giro && (giro[0] || giro[1] || giro[2])) {
        var P = pt(pivote);
        extra += ', ' + giro[0] + ', ' + giro[1] + ', ' + giro[2] + ', ' + P[0] + ', ' + P[1] + ', ' + P[2];
      }
      l.push('tresd.tubo(' + A[0] + ', ' + A[1] + ', ' + A[2] + ', ' + B[0] + ', ' + B[1] + ', ' + B[2] + ', ' + (r0 * ESC) + ', ' + (r1 * ESC) + ', "' + c + '"' + extra + ')');
    }
    /* desgaste: aclara y ensucia la zona donde roza */
    function gaste(p, radio, fuerza) {
      var P = pt(p);
      l.push('tresd.gaste(' + P[0] + ', ' + P[1] + ', ' + P[2] + ', ' + (radio * ESC) + ', ' + fuerza + ')');
    }
    function tubo(a, b, r0, r1, c, giro, pivote) {
      /* dentro de la cabeza los radios tambien se encogen con ella */
      if (enCabeza) { r0 = r0 * kCab; r1 = r1 * kCab; }
      /* la ropa lleva pliegues de tela; la piel va lisa */
      if (c === PIEL) l.push('tresd.tela(2, 0)');
      /* pliegues finos: más olas y más anillos donde se ve de cerca; en el
         panel de cuatro poses se queda la versión barata para no pasar el tope */
      else if (c === ROPA || c === PANT) l.push(barato ? 'tresd.tela(5, 0.11, 2, 0.05)' : 'tresd.tela(6, 0.065, 4, 0.06)');
      var A = pt(a), B = pt(b);
      var extra = ', ' + (barato ? 10 : 20);
      if (giro && (giro[0] || giro[1] || giro[2])) {
        var P = pt(pivote);
        extra += ', ' + giro[0] + ', ' + giro[1] + ', ' + giro[2] + ', ' + P[0] + ', ' + P[1] + ', ' + P[2];
      }
      l.push('tresd.tubo(' + A[0] + ', ' + A[1] + ', ' + A[2] + ', ' + B[0] + ', ' + B[1] + ', ' + B[2] + ', ' + (r0 * ESC) + ', ' + (r1 * ESC) + ', "' + c + '"' + extra + ')');
    }
    var vaiven = Math.sin(paso * Math.PI / 180);
    var brazo = -vaiven * 26, codo = Math.max(0, vaiven) * 20;
    var pierna = vaiven * 24, rodilla = Math.max(0, -vaiven) * 30;
    /* postura de pie: el cuerpo no está en cruz. Los brazos caen con un poco
       de doblez en el codo, las rodillas quedan blandas y el peso se va a una
       pierna, así la figura se ve apoyada y no de maniquí. */
    if (!vaiven) {
      brazo = -3;
      codo = 9;
      pierna = 2;
      rodilla = 5;
    }
    // ropa con desgaste: una textura suave de manchas deterministas
    l.push('tresd.textura(0.06)');
    // los tramos van cosidos uno tras otro: las tapas de las puntas sobran
    l.push('tresd.tapas(falso)');
    /* la piel no tiene color parejo: variación de tono antes de la ropa */
    l.push('tresd.tono(0.55)');
    /* sombra propia: bultos que tapan la luz. La cabeza ensombrece el cuello y
       los hombros, el torso ensombrece el costado bajo el brazo, la cadera
       ensombrece el arranque del muslo. */
    function oclusor(p, r, f) {
      var q = pt(p);
      l.push('tresd.oclusor(' + q[0] + ', ' + q[1] + ', ' + q[2] + ', ' + (r * ESC) + ', ' + f + ')');
    }
    oclusor([0, 0.80, 0], 0.18, 0.8);
    oclusor([0, 0.60, 0], 0.13, 0.85);
    oclusor([0, -0.34, 0], 0.17, 0.65);
    oclusor([0, -0.56, 0], 0.15, 0.5);
    for (var oc = -1; oc <= 1; oc += 2) {
      oclusor([oc * 0.21, 0.34, 0], 0.11, 0.55);
      oclusor([oc * 0.26, 0.12, 0], 0.10, 0.45);
    }
    /* resolución adaptativa: más caras donde el tubo se ve grande */
    l.push('tresd.detalle(0.6)');
    l.push('tresd.arruga(7, 0.45)');
    l.push('tresd.grano(0.20, 30)');
    l.push('tresd.tono(0.16)');
    // torso: cadera, cintura y pecho en tramos cosidos
    tubo([0, -0.36, 0], [0, -0.10, 0], 0.196, 0.178, PANT);
    tubo([0, -0.10, 0], [0, 0.20, 0], 0.17, 0.215, ROPA);
    tubo([0, 0.20, 0], [0, 0.56, 0], 0.215, 0.262, ROPA);
    /* chaqueta pegada, como la de VIGILIA: el bajo cae recto sobre la cadera */
    tubo([0, 0.22, 0], [0, -0.06, 0], 0.232, 0.248, ROPA);
    tubo([0, -0.06, 0], [0, -0.13, 0], 0.248, 0.222, ROPA);
    /* hombrera: cierra la boca del torso para que no se vea el hueco */
    tubo([0, 0.50, 0], [0, 0.585, 0], 0.250, 0.118, ROPA);
    tubo([0, 0.56, 0], [0, 0.70, 0], 0.082, 0.078, PIEL);
    /* chaqueta: cuello alto, solapas y dos tiras cruzadas con hebilla */
    if (!barato) {

    tubo([0, 0.54, 0], [0, 0.60, 0], 0.232, 0.148, '#2b3543');
    /* piezas de union: se dibujan con menos anillos, que son remates */
    l.push('tresd.detalle(1)');
    /* el cuello sube hasta tapar la union con la piel: nada de escalon */
    tubo([0, 0.59, 0], [0, 0.655, 0], 0.132, 0.113, '#2b3543');
    tubo([0, 0.652, 0], [0, 0.668, 0], 0.116, 0.104, '#263d5a');
    for (var lp = -1; lp <= 1; lp += 2) {
      tubo([lp * 0.055, 0.56, 0.175], [lp * 0.115, 0.34, 0.205], 0.034, 0.026, '#2b3543');
      /* trapecio: la linea del hombro baja del cuello al brazo, sin escalon */
      l.push('tresd.detalle(1)');
      tubo([lp * 0.045, 0.545, -0.02], [lp * 0.185, 0.455, 0.01], 0.078, 0.096, ROPA);
      l.push('tresd.detalle(0.42)');
      /* hombro: casquete que tapa la union del brazo con el torso */
      var hm = pt([lp * 0.195, 0.44, 0.02]);
      l.push('tresd.esfera(' + hm[0] + ', ' + hm[1] + ', ' + hm[2] + ', ' + (0.110 * ESC) + ', "' + ROPA + '")');
      tubo([lp * 0.12, 0.47, 0.02], [lp * 0.222, 0.40, 0.02], 0.118, 0.106, ROPA);
    }
    tubo([-0.11, 0.50, 0.195], [0.02, 0.06, 0.225], 0.024, 0.022, '#1b2431');
    tubo([0.11, 0.50, 0.195], [-0.02, 0.06, 0.225], 0.024, 0.022, '#1b2431');
    l.push('tresd.metal(0.9)');
    var hc = pt([0, 0.26, 0.235]);
    l.push('tresd.esfera(' + hc[0] + ', ' + hc[1] + ', ' + hc[2] + ', ' + (0.022 * ESC) + ', "#cfd8e2")');
    l.push('tresd.metal(0)');
    /* costuras del costado y arrugas donde la ropa dobla */
    for (var cs = -1; cs <= 1; cs += 2) {
      raya([cs * 0.19, 0.50, 0.02], [cs * 0.16, -0.10, 0.04], 0.055, 0.5);
      raya([cs * 0.13, -0.13, 0.05], [cs * 0.02, -0.16, 0.10], 0.04, 0.45);
    }
    raya([-0.16, 0.10, 0.08], [0.16, 0.10, 0.08], 0.05, 0.4);
    /* costura del cuero: dos hilos a lo largo del cinturon y las tiras */
    raya([-0.15, -0.075, 0.135], [0.15, -0.075, 0.135], 0.035, 0.55);
    raya([-0.15, -0.125, 0.135], [0.15, -0.125, 0.135], 0.035, 0.55);
    raya([-0.105, 0.48, 0.20], [0.015, 0.075, 0.228], 0.03, 0.5);
    raya([0.105, 0.48, 0.20], [-0.015, 0.075, 0.228], 0.03, 0.5);
    l.push('tresd.detalle(0.6)');
    }
    /* el cinturón de la cintura: metal, con su hebilla al frente */
    l.push('tresd.metal(0.85)');
    l.push('tresd.rayon(0.35, 26)');
    tubo([0, -0.12, 0], [0, -0.08, 0], 0.155, 0.157, '#9aa6b4');
    var hb = pt([0, -0.10, 0.215]);
    l.push('tresd.esfera(' + hb[0] + ', ' + hb[1] + ', ' + hb[2] + ', ' + (0.030 * ESC) + ', "#cfd8e2")');
    /* remaches del cinturon, a los lados de la hebilla */
    if (!barato) {
      l.push('tresd.detalle(1)');
      for (var rv = 1; rv <= 1; rv++) {
        for (var sg = -1; sg <= 1; sg += 2) {
          var rp = pt([sg * 0.055 * rv, -0.10, 0.145 - 0.006 * rv * rv]);
          l.push('tresd.esfera(' + rp[0] + ', ' + rp[1] + ', ' + rp[2] + ', ' + (0.012 * ESC) + ', "#cfd8e2")');
        }
      }
      l.push('tresd.detalle(0.6)');
    }
    l.push('tresd.rayon(0, 1)');
    l.push('tresd.metal(0)');
    l.push('tresd.tono(0.55)');
    // cuello cosido al torso y a la cabeza
    if (!barato) {
      /* tendones del cuello: dos lineas de piel de la nuca al hombro */
      l.push('tresd.detalle(1)');
      for (var tn = -1; tn <= 1; tn += 2) {
        tubo([tn * 0.045, 0.66, -0.03], [tn * 0.075, 0.565, 0.02], 0.020, 0.026, PIEL);
      }
      l.push('tresd.detalle(0.6)');
    }
    tubo([0, 0.56, 0], [0, 0.66, 0], 0.10, 0.085, PIEL);
    tubo([0, 0.66, 0], [0, 0.74, 0], 0.085, 0.09, PIEL);
    /* la cara se dibuja fina aunque el cuerpo vaya a calidad 2 */
    if (calCuerpo) l.push('tresd.calidad(3)');
    enCabeza = true;
    var cab = pt([0, 0.895, 0]);
    /* cabeza alargada, como la de VIGILIA: 1.35 de alto. Los rasgos se
       estiran con ella, no se deforman. */
    l.push('tresd.cara(' + cab[0] + ', ' + cab[1] + ', ' + cab[2] + ', ' + (0.205 * kCab * ESC) + ', "' + PIEL + '", "#241a12", "#5c2a25", ' + (seg || 128) + ', 1.42)');
    /* nariz con volumen: un tubo corto que sale de la cara. Antes era solo
       pintura; ahora la luz le hace sombra propia y la cara deja de ser plana. */
    var narA = pt([0, 0.880, 0.150]), narB = pt([0, 0.845, 0.208]);
    l.push('tresd.tubo(' + narA[0] + ', ' + narA[1] + ', ' + narA[2] + ', ' + narB[0] + ', ' + narB[1] + ', ' + narB[2] + ', ' + (0.034 * ESC) + ', ' + (0.018 * ESC) + ', "' + PIEL + '", 8)');
    /* labios: dos tubos finos con la sombra de la boca entre ellos */
    for (var lab = -1; lab <= 1; lab += 2) {
      var labY = 0.818 + (lab < 0 ? 0.006 : -0.005);
      var laA = pt([-0.030, labY, 0.186]), laB = pt([0.030, labY, 0.186]);
      l.push('tresd.tubo(' + laA[0] + ', ' + laA[1] + ', ' + laA[2] + ', ' + laB[0] + ', ' + laB[1] + ', ' + laB[2] + ', ' + (0.0085 * ESC) + ', ' + (0.0075 * ESC) + ', "#7a3f3b", 6)');
    }
    /* casco: cúpula sobre la nuca, banda de la frente y orejeras. Va detrás
       del pelo hacia atrás, así la cara pintada queda a la vista. */
    var domo = pt([0, 0.995, -0.078]);
    if (!barato) {
    l.push('tresd.metal(0.3)');
    l.push('tresd.esfera(' + domo[0] + ', ' + domo[1] + ', ' + domo[2] + ', ' + (0.216 * kCab * ESC) + ', "#22354f")');
    l.push('tresd.metal(0)');
    tubo([0, 0.985, -0.025], [0, 1.02, -0.025], 0.198, 0.186, '#2b3543');
    /* aro de la base del casco: lo asienta en la cabeza */
    l.push('tresd.detalle(1)');
    l.push('tresd.metal(0.25)');
    tubo([0, 0.815, -0.055], [0, 0.855, -0.055], 0.215, 0.212, '#1b2b42');
    l.push('tresd.metal(0)');
    l.push('tresd.detalle(0.6)');
    for (var ore = -1; ore <= 1; ore += 2) {
      /* oreja humana: helice de la sien al lobulo, concha en sombra, trago y
         lobulo de carne. Antes era un bulto oscuro del color del casco. */
      var ex = ore * 0.196;
      l.push('tresd.detalle(0.22)');
      /* helice de la oreja, de la sien al lobulo */
      tubo([ex, 0.934, -0.034], [ex, 0.900, -0.004], 0.015, 0.025, PIEL);
      /* concha y lobulo en una sola pieza: el hueco va en sombra y el lobulo
         engorda al final, que es lo que hace que se lea como oreja */
      tubo([ex - ore * 0.013, 0.898, -0.002], [ex, 0.822, -0.012], 0.012, 0.023, '#dcaa92');
      l.push('tresd.detalle(0.6)');
    }
    }
    enCabeza = false;
    if (calCuerpo) l.push('tresd.calidad(' + calCuerpo + ')');
    for (var lado = -1; lado <= 1; lado += 2) {
      /* hombro: tubo inclinado que nace dentro del torso y una bola de
         deltoides encima, así no queda tablita pegada al costado */
      var hy = 0.50, hx = lado * 0.198;
      var codoP = [lado * 0.305, 0.16, 0.02], munecaP = [lado * 0.322, -0.235, 0.04];
      tubo([lado * 0.05, hy - 0.04, 0], [hx, hy, 0], 0.185, 0.112, ROPA, [brazo, 0, 0], [lado * 0.10, hy - 0.02, 0]);
      var delt = pt([hx, hy, 0]);
      l.push('tresd.esfera(' + delt[0] + ', ' + delt[1] + ', ' + delt[2] + ', ' + (0.108 * ESC) + ', "' + ROPA + '")');
      tubo([hx, hy, 0], codoP, 0.128, 0.090, ROPA, [brazo, 0, 0], [lado * 0.10, hy - 0.02, 0]);
      tubo(codoP, munecaP, 0.098, 0.062, ROPA, [brazo + codo, 0, 0], codoP);
      tubo([lado * 0.30, 0.10, 0.02], [lado * 0.303, 0.13, 0.02], 0.112, 0.114, '#2f3a49', [brazo, 0, 0], [lado * 0.12, hy, 0]);
      tubo([lado * 0.13, -0.61, 0.01], [lado * 0.13, -0.585, 0.01], 0.093, 0.095, '#2b3543', [pierna * lado, 0, 0], [lado * 0.10, -0.34, 0]);
      // arruga diagonal detras de la rodilla
      tubo([lado * 0.10, -0.70, -0.05], [lado * 0.16, -0.62, -0.04], 0.022, 0.02, '#1a2230', [pierna * lado, 0, 0], [lado * 0.10, -0.34, 0]);
      if (!barato) {
        /* costuras de la chaqueta: hombro, costado y bajo de la manga */
        raya([lado * 0.09, 0.40, 0.12], [lado * 0.20, 0.31, 0.09], 0.05, 0.6);
        raya([lado * 0.19, 0.26, 0.06], [lado * 0.17, -0.02, 0.07], 0.05, 0.55);
        raya([lado * 0.30, 0.09, 0.05], [lado * 0.29, 0.02, 0.05], 0.06, 0.65);
        raya([lado * 0.05, 0.30, 0.11], [lado * 0.05, 0.10, 0.13], 0.045, 0.5);
        gaste([lado * 0.13, -0.80, 0.07], 0.10, 0.75);      /* rodilla */
        gaste([lado * 0.29, 0.18, 0.05], 0.08, 0.65);       /* codo */
        /* pliegues donde la tela dobla: la rodilla y el codo */
        var pRod = pt([lado * 0.13, -0.80, 0.07]), pCod = pt([lado * 0.29, 0.18, 0.05]);
        l.push('tresd.pliegues(' + pRod.join(', ') + ', 0.075, 6, 0.45)');
        l.push('tresd.pliegues(' + pCod.join(', ') + ', 0.070, 7, 0.45)');
        gaste([lado * 0.20, 0.30, 0.06], 0.09, 0.55);       /* hombro */
        gaste([lado * 0.13, -1.24, 0.12], 0.08, 0.8);       /* puntera de la bota */
        gaste([lado * 0.31, -0.35, 0.10], 0.05, 0.7);       /* nudillos del guante */
        raya([lado * 0.24, 0.20, -0.05], [lado * 0.30, 0.14, -0.04], 0.045, 0.55);
        raya([lado * 0.10, -0.74, 0.02], [lado * 0.16, -0.80, 0.01], 0.045, 0.5);
      }
      // arruga diagonal en el codo
      tubo([lado * 0.245, 0.22, -0.04], [lado * 0.30, 0.16, -0.03], 0.018, 0.016, '#2f3a49', [brazo, 0, 0], [lado * 0.12, hy, 0]);
      tubo(munecaP, [lado * 0.31, -0.375, 0.05], 0.052, 0.045, ROPA, [brazo + codo, 0, 0], codoP);
      /* la mano: palma, cuatro dedos y pulgar, todo por código */
      var manoGiro = [brazo + codo, 0, 0], manoPiv = codoP;
      /* la mano es chica: aquí se baja el detalle para que quepa en el tope */
      if (!barato) l.push('tresd.detalle(1)');
      /* guante: la mano va de cuero oscuro, con su puño y su correa */
      if (!barato) {
        tubo([lado * 0.31, -0.367, 0.05], [lado * 0.31, -0.393, 0.05], 0.055, 0.060, '#c49b7d', manoGiro, manoPiv);
        /* correa del puño con su hebilla, para que la muñeca tenga remate */
        tubo([lado * 0.31, -0.377, 0.05], [lado * 0.31, -0.384, 0.05], 0.055, 0.055, '#11161f', manoGiro, manoPiv);
        l.push('tresd.metal(0.9)');
        l.push('tresd.esfera(' + (lado * 0.31 * ESC + correr) + ', ' + (-0.3805 * ESC + y) + ', ' + (0.05 * ESC + hondo) + ', ' + (0.014 * ESC) + ', "#cfd8e2")');
        l.push('tresd.metal(0)');
      } else {
        tubo([lado * 0.31, -0.367, 0.05], [lado * 0.31, -0.39, 0.05], 0.055, 0.058, '#c49b7d', manoGiro, manoPiv);
      }
      /* la palma: dorso y monte del pulgar, con los nudillos marcados */
      tubo([lado * 0.310, -0.393, 0.050], [lado * 0.312, -0.427, 0.056], 0.076, 0.072, GUANTE, manoGiro, manoPiv);
      if (!barato) {
        for (var nud = 0; nud < 4; nud++) {
          var nudX = lado * (0.312 + (nud - 1.5) * 0.034);
          var nudP = pt([nudX, -0.429, 0.072]);
          l.push('tresd.esfera(' + nudP[0] + ', ' + nudP[1] + ', ' + nudP[2] + ', ' + (0.013 * ESC) + ', "' + GUANTE + '")');
        }
      }
      /* cuatro dedos repartidos a lo ancho: antes iban uno detras de otro y la
         mano se veia como una manopla a tamano telefono */
      for (var dedo = 0; dedo < (barato ? 1 : 4); dedo++) {
        var largo = dedo === 0 ? 0.86 : (dedo === 1 ? 1.0 : (dedo === 2 ? 0.96 : 0.80));
        var sep = (dedo - 1.5) * 0.034;
        var x0 = lado * (0.312 + sep), z0 = 0.060;
        var p1 = [x0, -0.433, z0];
        var p2 = [x0 + lado * sep * 0.18, -0.433 - 0.042 * largo, z0 + 0.012];
        var p3 = [x0 + lado * sep * 0.34, -0.433 - 0.074 * largo, z0 + 0.026];
        var p4 = [x0 + lado * sep * 0.50, -0.433 - 0.100 * largo, z0 + 0.038];
        if (barato) {
          dedoTubo(p1, p4, 0.021, 0.014, GUANTE, manoGiro, manoPiv);
        } else {
          dedoTubo(p1, p2, 0.021, 0.019, GUANTE, manoGiro, manoPiv);
          dedoTubo(p2, p3, 0.019, 0.016, GUANTE, manoGiro, manoPiv);
          dedoTubo(p3, p4, 0.016, 0.012, GUANTE, manoGiro, manoPiv);
        }
      }
      /* el pulgar: grueso y largo, sale del canto de la palma hacia adelante y
         abajo, apartado de los dedos para que se lea solo */
      var pulA = [lado * 0.282, -0.389, 0.036];
      var pulB = [lado * 0.330, -0.423, 0.064];
      var pulC = [lado * 0.370, -0.463, 0.086];
      dedoTubo(pulA, pulB, 0.034, 0.030, GUANTE, manoGiro, manoPiv);
      if (!barato) {
        dedoTubo(pulB, pulC, 0.030, 0.022, GUANTE, manoGiro, manoPiv);
        var pulP = pt(pulC);
        l.push('tresd.esfera(' + pulP[0] + ', ' + pulP[1] + ', ' + pulP[2] + ', ' + (0.022 * ESC) + ', "' + GUANTE + '")');
        l.push('tresd.detalle(0.6)');
      }
      var rodillaP = [lado * 0.13, -0.78, 0.01];
      tubo([lado * 0.05, -0.33, 0], [lado * 0.12, -0.40, 0], 0.145, 0.125, PANT, [pierna * lado, 0, 0], [lado * 0.10, -0.34, 0]);
      tubo([lado * 0.12, -0.38, 0], rodillaP, 0.125, 0.095, PANT, [pierna * lado, 0, 0], [lado * 0.10, -0.34, 0]);
      tubo(rodillaP, [lado * 0.13, -1.16, 0], 0.095, 0.072, PANT, [pierna * lado - rodilla * lado, 0, 0], rodillaP);
      if (!barato) {
        /* la rodilla: bulto de la rotula y pliegues que se abren al doblar */
        l.push('tresd.detalle(1)');
        var rot = pt([lado * 0.125, -0.775, 0.062]);
        l.push('tresd.esfera(' + rot[0] + ', ' + rot[1] + ', ' + rot[2] + ', ' + (0.052 * ESC) + ', "' + PANT + '")');
        /* el bajo del pantalon cae sobre la bota, con vuelo */
        tubo([lado * 0.13, -1.03, 0.005], [lado * 0.135, -1.10, 0.01], 0.078, 0.086, PANT, pieGiro, rodillaP);
        l.push('tresd.detalle(0.6)');
        raya([lado * 0.07, -0.80, 0.055], [lado * 0.03, -0.72, 0.045], 0.045, 0.5);
        raya([lado * 0.19, -0.80, 0.05], [lado * 0.23, -0.72, 0.04], 0.045, 0.5);
        raya([lado * 0.13, -1.11, 0.03], [lado * 0.13, -1.06, 0.06], 0.05, 0.55);
      }
      /* el pie: empeine, puntera y talón */
      var pieGiro = [pierna * lado - rodilla * lado, 0, 0];
      /* caña de la bota hasta media pantorrilla */
      if (!barato) tubo([lado * 0.13, -1.02, 0], [lado * 0.13, -1.16, 0], 0.082, 0.072, '#8b939b', pieGiro, rodillaP);
      tubo([lado * 0.13, -1.16, 0], [lado * 0.13, -1.255, 0.02], 0.072, 0.062, ZAP, pieGiro, rodillaP);
      /* suela */
      if (!barato) tubo([lado * 0.13, -1.30, -0.02], [lado * 0.13, -1.30, 0.15], 0.040, 0.032, '#8a939c', pieGiro, rodillaP);
      tubo([lado * 0.13, -1.255, 0.02], [lado * 0.13, -1.285, 0.115], 0.062, 0.045, ZAP, pieGiro, rodillaP);
      tubo([lado * 0.13, -1.285, 0.115], [lado * 0.13, -1.292, 0.155], 0.045, 0.032, ZAP, pieGiro, rodillaP);
      tubo([lado * 0.13, -1.24, -0.035], [lado * 0.13, -1.275, -0.010], 0.045, 0.038, ZAP, pieGiro, rodillaP);
      if (!barato) {
        l.push('tresd.detalle(1)');
        /* cordones: cuatro tramos cruzados sobre el empeine, con sus ojales */
        for (var cd = 0; cd < 4; cd++) {
          var cy = -1.145 - cd * 0.038;
          tubo([lado * 0.095, cy, 0.062], [lado * 0.165, cy - 0.030, 0.058], 0.010, 0.009, '#3f4854', pieGiro, rodillaP);
          tubo([lado * 0.165, cy, 0.062], [lado * 0.095, cy - 0.030, 0.058], 0.010, 0.009, '#3f4854', pieGiro, rodillaP);
        }
        /* suela con dibujo: tres travesanos gruesos debajo */
        for (var sd = 0; sd < 3; sd++) {
          var sz = -0.01 + sd * 0.055;
          tubo([lado * 0.085, -1.315, sz], [lado * 0.175, -1.315, sz], 0.016, 0.016, '#6f7780', pieGiro, rodillaP);
        }
        l.push('tresd.detalle(0.6)');
        /* desgaste en el canto: puntera y talon rozados */
        gaste([lado * 0.13, -1.30, 0.16], 0.06, 0.85);
        gaste([lado * 0.13, -1.27, -0.05], 0.055, 0.7);
        gaste([lado * 0.20, -1.20, 0.02], 0.045, 0.6);
      }
    }
  }

  function programaMalla(paso, orbitar, dx) {
    var l = []; cabeza(l, orbitar);
    /* la figura llena el cuadro como en el juego: a 5.5 quedaba chica y a
       tamaño teléfono no se leían ni las manos ni los tenis */
    l.push('tresd.camara(3.4, FOCO * 0.95)', 'tresd.mirar(0, -0.24, 0)');
    /* 96 segmentos en la cara basta a tamaño de figura; el primer plano
       (panel "cara") sigue a 128 */
    cuerpoMalla(l, paso, dx, 88, false, 2);
    /* contorno: filo de luz frío en la silueta, para despegar la figura del fondo */
    l.push('tresd.contorno(0.34, "#9dc4ff")');
    l.push('tresd.volcar()');
    return l.join('\n');
  }

  function programaCara() {
    var l = [];
    l.push('usar "lienzo"', 'usar "tresd"');
    l.push('sea ANCHO = lienzo.ancho()', 'sea ALTO = lienzo.alto()');
    l.push('lienzo.rect_lleno(0, 0, ANCHO, ALTO, "#0b1119")');
    l.push('tresd.camara(4.9, 900)', 'tresd.mirar(0, -0.10, 0)');
    l.push('tresd.ambiente(0.58)', 'tresd.brillo(0.06, 40)', 'tresd.luz(-0.4, -0.66, 0.64)');
    l.push('tresd.luz2(0.7, 0.2, -0.5, "#6fa8ff", 0.8)', 'tresd.calidad(3)');
    l.push('tresd.ordenar(verdadero)');
    l.push('tresd.contorno(0.28, "#9dc4ff")');
    l.push('tresd.tono(0.6)');
    l.push('tresd.cara(0, 0, 0, 0.95, "#d9a06b", "#241a12", "#5c2a25", 176, 1.42)');
    /* encima de la cara pintada van las piezas con volumen: cejas, pestañas,
       labios y el brillo del ojo. Las medidas van en el mundo, no en la cara:
       la cara mide 0.95 de radio y esta estirada 1.04*1.42 en alto, así que
       cada rasgo pintado cae en y = fy * 1.403 y z = 0.95 * raiz(1 - fy^2). */
    l.push('tresd.detalle(0.7)');
    for (var eo = -1; eo <= 1; eo += 2) {
      /* ceja: dos tramos por encima del ojo, el de fuera mas bajo */
      l.push('tresd.tubo(' + (eo * 0.11) + ', 0.520, 0.870, ' + (eo * 0.31) + ', 0.548, 0.840, 0.028, 0.024, "#241a12", 12)');
      l.push('tresd.tubo(' + (eo * 0.31) + ', 0.548, 0.840, ' + (eo * 0.47) + ', 0.500, 0.785, 0.024, 0.016, "#241a12", 12)');
      /* pestañas: el borde de arriba del ojo, justo sobre la esclerotica */
      l.push('tresd.tubo(' + (eo * 0.13) + ', 0.428, 0.898, ' + (eo * 0.44) + ', 0.412, 0.800, 0.017, 0.013, "#1a1210", 12)');
      /* brillo del ojo: una chispa arriba y adentro del iris */
      l.push('tresd.esfera(' + (eo * 0.245) + ', 0.288, 0.900, 0.032, "#eef4ff")');
    }
    /* la boca va solo pintada: los labios de tubo se montaban encima de la
       boca pintada y se veian dos bocas */

    l.push('tresd.detalle(0.5)');
    l.push('tresd.volcar()');
    return l.join('\n');
  }

  function programaRetrato() {
    var l = [];
    l.push('usar "lienzo"', 'usar "tresd"');
    l.push('sea ANCHO = lienzo.ancho()', 'sea ALTO = lienzo.alto()');
    l.push('lienzo.rect_lleno(0, 0, ANCHO, ALTO, "#0b1119")');
    l.push('tresd.camara(2.9, 900)', 'tresd.mirar(0, 0.36, 0)', 'tresd.inclinar(2)');
    l.push('tresd.ambiente(0.56)', 'tresd.brillo(0.06, 40)', 'tresd.luz(-0.4, -0.66, 0.64)');
    l.push('tresd.luz2(0.7, 0.2, -0.5, "#6fa8ff", 0.8)', 'tresd.calidad(3)');
    l.push('tresd.ordenar(verdadero)');
    l.push('tresd.textura(0.06)');
    l.push('tresd.tela(6, 0.065, 4, 0.06)');
    /* la tela del uniforme lleva trama: sin esto el color sale plano */
    l.push('tresd.tejido(0.26, 32)');
    l.push('tresd.detalle(0.5)');
    l.push('tresd.tubo(0, -0.55, 0, 0, 0.05, 0, 0.185, 0.205, "#4a6fa8", 30)');
    l.push('tresd.tubo(0, 0.05, 0, 0, 0.29, 0, 0.205, 0.175, "#4a6fa8", 28)');
    l.push('tresd.tubo(0, 0.29, 0, 0, 0.35, 0, 0.145, 0.108, "#4a6fa8", 28)');
    l.push('tresd.tejido(0, 40)');
    l.push('tresd.tubo(0, 0.35, 0, 0, 0.52, 0, 0.098, 0.082, "#d9a06b", 26)');
    l.push('tresd.tejido(0.26, 32)');
    l.push('tresd.metal(0.85)');
    l.push('tresd.tubo(0, -0.02, 0, 0, 0.02, 0, 0.215, 0.218, "#9aa6b4", 28)');
    l.push('tresd.esfera(0, 0, 0.225, 0.045, "#cfd8e2")');
    /* remaches del cinturon: los remates de metal que lo sujetan */
    l.push('tresd.remaches(-0.175, 0.0, 0.212, 0.175, 0.0, 0.212, 9, 0.018, "#c9ccd4")');
    l.push('tresd.metal(0)');
    l.push('tresd.tubo(0, 0.22, 0, 0, 0.26, 0, 0.205, 0.21, "#3a5a86", 28)');
    /* cierre del pecho: la cinta y sus dientes, alternados, siguiendo la
       curva del torso */
    l.push('tresd.metal(0.7)');
    l.push('tresd.cremallera(0, 0.295, 0.192, 0, 0.02, 0.228, 14, 0.048, "#9aa6b4")');
    l.push('tresd.metal(0)');
    /* botones del delantero, al lado del cierre */
    for (var bt = 0; bt < 3; bt++) {
      var by = 0.235 - bt * 0.085, bz = 0.196 + bt * 0.008;
      l.push('tresd.boton(-0.082, ' + by + ', ' + bz + ', 0.024, "#b9c2cc")');
      /* el ojal del otro lado del delantero, enfrente del boton */
      l.push('tresd.ojal(-0.028, ' + by + ', ' + (bz + 0.004) + ', 0.052, 0.011, 0, "#1b130c")');
    }
    /* costuras con puntadas: el hombro y el costado, que es donde una prenda
       de verdad lleva hilo y no una raya seguida */
    for (var cs = -1; cs <= 1; cs += 2) {
      l.push('tresd.costura(' + (cs * 0.05) + ', 0.325, 0.145, ' + (cs * 0.175) + ', 0.235, 0.145, 6, 0.055, 0.9)');
      l.push('tresd.costura(' + (cs * 0.185) + ', 0.215, 0.115, ' + (cs * 0.180) + ', -0.235, 0.120, 9, 0.050, 0.85)');
    }
    /* bolsillo de pecho: panel, tapeta y boton, con su costura a los lados */
    l.push('tresd.bolsillo(0.098, 0.165, 0.205, 0.085, 0.095, 0.022, 0, "#3a5a86")');
    for (var lado = -1; lado <= 1; lado += 2) {
      l.push('tresd.tubo(' + (lado * 0.04) + ', 0.24, 0, ' + (lado * 0.185) + ', 0.20, 0, 0.155, 0.098, "#4a6fa8", 28)');
      l.push('tresd.esfera(' + (lado * 0.185) + ', 0.20, 0, 0.098, "#4a6fa8")');
      l.push('tresd.tubo(' + (lado * 0.185) + ', 0.20, 0, ' + (lado * 0.235) + ', -0.12, 0.01, 0.098, 0.072, "#4a6fa8", 28)');
      l.push('tresd.tejido(0, 40)');
      l.push('tresd.tubo(' + (lado * 0.235) + ', -0.12, 0.01, ' + (lado * 0.255) + ', -0.42, 0.03, 0.070, 0.055, "#d9a06b", 24)');
      l.push('tresd.tejido(0.26, 32)');
    }
    l.push('tresd.contorno(0.34, "#9dc4ff")');
    l.push('tresd.tono(0.55)');
    /* pliegues donde la tela dobla: el hombro y el codo del busto */
    for (var pz = -1; pz <= 1; pz += 2) {
      l.push('tresd.pliegues(' + (pz * 0.20) + ', 0.19, 0.03, 0.075, 6, 0.42)');
      l.push('tresd.pliegues(' + (pz * 0.24) + ', -0.11, 0.02, 0.070, 7, 0.45)');
    }
    /* costuras y arrugas del busto: banda ancha, que a este tamano es lo unico
       que se lee; la costura marca el costado y la arruga corta la cintura */
    l.push('tresd.raya(-0.105, 0.25, 0.18, -0.105, 0.02, 0.18, 0.30, 0.65)');
    l.push('tresd.raya(0.105, 0.25, 0.18, 0.105, 0.02, 0.18, 0.30, 0.65)');
    l.push('tresd.raya(-0.12, 0.06, 0.20, 0.12, 0.06, 0.20, 0.18, 0.5)');
    l.push('tresd.raya(-0.185, 0.29, 0.09, -0.185, 0.11, 0.09, 0.16, 0.6)');
    l.push('tresd.raya(0.185, 0.29, 0.09, 0.185, 0.11, 0.09, 0.16, 0.6)');
    l.push('tresd.tejido(0, 40)');
    /* visera del casco: banda oscura sobre la frente, con su brillo */
    l.push('tresd.metal(0.35)');
    l.push('tresd.tubo(-0.168, 0.775, 0.085, 0.168, 0.775, 0.085, 0.036, 0.036, "#1b2b42", 20)');
    l.push('tresd.tubo(-0.160, 0.766, 0.100, 0.160, 0.766, 0.100, 0.022, 0.022, "#2f4a6d", 18)');
    l.push('tresd.metal(0)');
    /* pelo: la melena sale de debajo del casco, del costado derecho a la nuca
       y al izquierdo, y las patillas bajan por delante de la oreja */
    l.push('tresd.pelo(0, 0.812, -0.01, 0.174, 20, 0.155, "#1c130d", 0.030, 12)');
    /* segunda capa mas corta y un pelo mas afuera: los mechones no acaban
       todos a la misma altura, asi el borde del pelo no es una linea recta */
    l.push('tresd.pelo(0, 0.818, 0.005, 0.182, 13, 0.085, "#2b1d13", 0.024, 12)');
    for (var pat = -1; pat <= 1; pat += 2) {
      l.push('tresd.tubo(' + (pat * 0.175) + ', 0.73, 0.06, ' + (pat * 0.155) + ', 0.635, 0.10, 0.030, 0.018, "#241a12", 10)');
      l.push('tresd.tubo(' + (pat * 0.10) + ', 0.755, 0.145, ' + (pat * 0.085) + ', 0.705, 0.175, 0.024, 0.014, "#241a12", 10)');
    }
    l.push('tresd.cara(0, 0.655, 0, 0.205, "#d9a06b", "#241a12", "#5c2a25", 128, 1.42)');
    l.push('tresd.volcar()');
    return l.join('\n');
  }


  function programaManos() {
    /* la mano sola, de cerca: es la pieza que más se mira y la que tenía
       menos trabajo. Palma con nudillos, cuatro dedos de tres falanges cada
       uno, pulgar de dos, muñeca con correa y hebilla. */
    var l = [];
    cabeza(l, 22);
    l.push('tresd.camara(1.75, FOCO * 0.42)', 'tresd.mirar(0, 0.10, 0)');
    l.push('tresd.grano(0.38, 34)');
    /* el guante tambien es cuero, con la celda mas chica porque se mira de cerca */
    l.push('tresd.cuero(0.34, 34)');
    l.push('tresd.detalle(0.5)');
    l.push('tresd.tono(0.5)');
    l.push('tresd.contorno(0.32, "#9dc4ff")');
    /* antebrazo */
    l.push('tresd.tubo(0, -0.62, 0, 0, -0.16, 0, 0.155, 0.135, "#d9a06b", 26)');
    /* puño del guante con correa y hebilla */
    l.push('tresd.tubo(0, -0.17, 0, 0, 0.02, 0, 0.170, 0.168, "#1b2431", 26)');
    l.push('tresd.tubo(0, -0.045, 0, 0, 0.005, 0, 0.182, 0.182, "#11161f", 26)');
    l.push('tresd.metal(0.9)');
    l.push('tresd.rayon(0.3, 30)');
    l.push('tresd.esfera(0.176, -0.02, 0.03, 0.042, "#cfd8e2")');
    l.push('tresd.rayon(0, 1)');
    l.push('tresd.metal(0)');
    /* palma */
    l.push('tresd.tubo(0, 0.02, 0, 0, 0.24, 0.02, 0.160, 0.140, "#1b2431", 26)');
    /* la palma no es un cilindro: dos cantos la aplanan y el monte del pulgar
       le da el bulto de adentro */
    l.push('tresd.tubo(-0.085, 0.03, 0, -0.085, 0.24, 0.02, 0.088, 0.076, "#1b2431", 16)');
    l.push('tresd.tubo(0.085, 0.03, 0, 0.085, 0.24, 0.02, 0.088, 0.076, "#1b2431", 16)');
    l.push('tresd.esfera(0.085, 0.10, 0.05, 0.075, "#1b2431")');
    /* nudillos */
    for (var i = 0; i < 4; i++) {
      var nx = -0.105 + i * 0.070;
      l.push('tresd.esfera(' + nx + ', 0.252, 0.082, 0.040, "#1b2431")');
    }
    /* cuatro dedos, tres falanges cada uno, con el nudillo marcado */
    for (var d = 0; d < 4; d++) {
      var x = -0.105 + d * 0.070;
      var largo = d === 0 ? 0.88 : (d === 1 ? 1.04 : (d === 2 ? 1.0 : 0.84));
      var z0 = 0.070 + d * 0.004;
      var xf = x + (d - 1.5) * 0.012;
      var a = [xf, 0.255, z0];
      var b = [xf + (d - 1.5) * 0.008, 0.255 + 0.145 * largo, z0 + 0.026];
      var c = [xf + (d - 1.5) * 0.014, 0.255 + 0.252 * largo, z0 + 0.058];
      var e = [xf + (d - 1.5) * 0.018, 0.255 + 0.318 * largo, z0 + 0.052];
      l.push('tresd.tubo(' + a + ', ' + b + ', 0.034, 0.031, "#1b2431", 12)');
      l.push('tresd.tubo(' + b + ', ' + c + ', 0.031, 0.027, "#1b2431", 12)');
      l.push('tresd.tubo(' + c + ', ' + e + ', 0.027, 0.019, "#1b2431", 12)');
      l.push('tresd.raya(' + (xf - 0.030) + ', ' + (0.255 + 0.140 * largo) + ', ' + (z0 + 0.048) + ', ' + (xf + 0.030) + ', ' + (0.255 + 0.148 * largo) + ', ' + (z0 + 0.048) + ', 0.028, 0.55)');
      l.push('tresd.raya(' + (xf - 0.026) + ', ' + (0.255 + 0.245 * largo) + ', ' + (z0 + 0.080) + ', ' + (xf + 0.026) + ', ' + (0.255 + 0.252 * largo) + ', ' + (z0 + 0.080) + ', 0.024, 0.5)');
    }
    /* pulgar: dos falanges, saliendo del monte */
    l.push('tresd.tubo(0.040, -0.04, 0.02, 0.190, 0.02, 0.09, 0.064, 0.050, "#1b2431", 16)');
    l.push('tresd.tubo(0.190, 0.02, 0.09, 0.290, 0.115, 0.15, 0.050, 0.034, "#1b2431", 16)');
    l.push('tresd.tubo(0.290, 0.115, 0.15, 0.330, 0.185, 0.21, 0.034, 0.022, "#1b2431", 14)');
    /* una raya en la palma, que la mano también dobla */
    l.push('tresd.raya(-0.10, 0.12, 0.16, 0.10, 0.14, 0.16, 0.05, 0.5)');
    l.push('tresd.volcar()');
    return l.join('\n');
  }


  function programaBotas() {
    /* el tenis solo, de cerca: caña, cordones cruzados con sus ojales, suela
       con travesaños y el canto rozado. Va claro, como en la figura. */
    var l = [];
    /* de perfil: el pie apunta al frente, asi que hay que orbitar para ver
       la caña, los cordones y la suela a la vez */
    cabeza(l, 74);
    l.push('tresd.camara(1.95, FOCO * 0.40)', 'tresd.mirar(0, 0.0, 0.08)');
    l.push('tresd.grano(0.42, 26)');
    /* la lona del tenis: celdas con su trama, no una superficie lisa */
    l.push('tresd.cuero(0.42, 30)');
    l.push('tresd.detalle(0.5)');
    l.push('tresd.tono(0.45)');
    l.push('tresd.contorno(0.30, "#9dc4ff")');
    /* caña */
    l.push('tresd.tubo(0, 0.42, 0, 0, 0.02, 0, 0.235, 0.215, "#d6dbe0", 26)');
    /* empeine */
    l.push('tresd.tubo(0, 0.02, 0, 0, -0.20, 0.06, 0.215, 0.190, "#d6dbe0", 26)');
    /* pie y puntera */
    l.push('tresd.tubo(0, -0.20, 0.06, 0, -0.26, 0.34, 0.190, 0.135, "#d6dbe0", 26)');
    l.push('tresd.esfera(0, -0.25, 0.40, 0.115, "#d6dbe0")');
    /* talón */
    l.push('tresd.tubo(0, -0.14, -0.14, 0, -0.24, -0.20, 0.165, 0.125, "#d6dbe0", 22)');
    /* suela */
    l.push('tresd.tubo(0, -0.30, -0.16, 0, -0.30, 0.44, 0.090, 0.075, "#8a939c", 24)');
    /* travesaños de la suela */
    for (var sd = 0; sd < 5; sd++) {
      var sz = -0.10 + sd * 0.125;
      l.push('tresd.tubo(-0.085, -0.375, ' + sz + ', 0.085, -0.375, ' + sz + ', 0.026, 0.026, "#6f7780", 12)');
    }
    /* costura del costado de la cana y remaches del canto de la suela */
    l.push('tresd.costura(-0.20, 0.40, 0.06, -0.21, 0.02, 0.05, 7, 0.045, 0.8)');
    l.push('tresd.costura(0.20, 0.40, 0.06, 0.21, 0.02, 0.05, 7, 0.045, 0.8)');
    l.push('tresd.remaches(-0.085, -0.34, -0.10, -0.085, -0.34, 0.42, 6, 0.014, "#5a6470")');
    /* cordones cruzados con ojales */
    for (var cd = 0; cd < 4; cd++) {
      var cy = 0.30 - cd * 0.085;
      l.push('tresd.tubo(-0.095, ' + cy + ', 0.175, 0.095, ' + (cy - 0.065) + ', 0.185, 0.016, 0.015, "#3f4854", 12)');
      l.push('tresd.tubo(0.095, ' + cy + ', 0.175, -0.095, ' + (cy - 0.065) + ', 0.185, 0.016, 0.015, "#3f4854", 12)');
      l.push('tresd.metal(0.8)');
      l.push('tresd.rayon(0.4, 32)');
      l.push('tresd.esfera(-0.105, ' + cy + ', 0.185, 0.022, "#4a545f")');
      l.push('tresd.esfera(0.105, ' + cy + ', 0.185, 0.022, "#4a545f")');
      l.push('tresd.rayon(0, 1)');
      l.push('tresd.metal(0)');
    }
    /* canto rozado y una costura a lo largo */
    l.push('tresd.gaste(0, -0.27, 0.44, 0.16, 0.9)');
    l.push('tresd.gaste(0, -0.24, -0.20, 0.12, 0.7)');
    l.push('tresd.gaste(0.14, -0.10, 0.10, 0.12, 0.55)');
    l.push('tresd.raya(-0.10, 0.36, 0.185, -0.10, -0.02, 0.19, 0.03, 0.5)');
    l.push('tresd.raya(0.10, 0.36, 0.185, 0.10, -0.02, 0.19, 0.03, 0.5)');
    l.push('tresd.volcar()');
    return l.join('\n');
  }

  function programaCiclo() {
    /* cuatro poses del mismo paso, de tres cuartos, para que se vea el
       vaivén de brazos y piernas: es la misma malla, no cuatro dibujos */
    var l = [], poses = [0, 90, 180, 270], xs = [-1.42, -0.47, 0.47, 1.42];
    var ANCHO_C = 1100, ALTO_C = 560;
    l.push('usar "lienzo"', 'usar "tresd"');
    l.push('sea ANCHO = lienzo.ancho()', 'sea ALTO = lienzo.alto()');
    l.push('lienzo.rect_lleno(0, 0, ANCHO, ALTO, "#0b1119")');
    l.push('tresd.camara(6.9, 900)', 'tresd.inclinar(2)', 'tresd.mirar(0, -0.26, 0)', 'tresd.orbitar(34)');
    l.push('tresd.ambiente(0.56)', 'tresd.brillo(0.05, 36)', 'tresd.luz(-0.4, -0.66, 0.64)');
    l.push('tresd.luz2(0.7, 0.2, -0.5, "#6fa8ff", 0.8)', 'tresd.calidad(3)');
    l.push('tresd.ordenar(verdadero)');
    l.push('tresd.piso(-1.2, 12, "#2b3644", 8, "#33404f")', 'tresd.sombra(0, 0, 0.9, 0.5, -1.2)');
    for (var i = 0; i < poses.length; i++) {
      cuerpoMalla(l, poses[i], xs[i], 48, true);
    }
    l.push('tresd.volcar()');
    return l.join('\n');
  }
  /* La escena: el mismo personaje dentro de un sitio. Cuatro cubos y una
     esfera hacen la sala, la barra y la lámpara: la escena entera cuesta
     menos comandos que un dedo de la mano. */
  function programaEscena() {
    var l = [];
    cabeza(l, 0);
    /* la cámara se va para atrás: en la escena se ve el cuarto, no solo la cara */
    l.push('tresd.camara(9.6, FOCO)', 'tresd.inclinar(7)', 'tresd.mirar(0, -0.15, 0)');
    /* el cuarto: pared del fondo, dos paredes de lado, la barra y una mesa.
       Cajas de verdad, con los tres lados distintos. */
    /* el ambiente y la niebla van ANTES de las cajas: si no, el cuarto se
       sombrea con el ambiente del retrato y queda casi negro. */
    l.push('tresd.ambiente(0.92)', 'tresd.niebla(0.02, "#0b1119")');
    /* el suelo va en baldosas: una caja enorme se ordena como un solo trozo y
       tapa las piernas. Las baldosas ordenan bien y además se ven las juntas. */
    for (let iz = 0; iz < 6; iz++) {
      for (let ix = 0; ix < 12; ix++) {
        const tx = -4.12 + ix * 0.75, tz = -4.12 + iz * 0.75;
        const dLuz = Math.sqrt((tx - 0.9) * (tx - 0.9) + (tz + 1.1) * (tz + 1.1));
        /* charco de luz calida bajo la lampara: el suelo se aclara por zonas,
           no con una caja encima (una caja encima la tapa el orden de pintado) */
        let tono;
        if (dLuz < 1.0) tono = '#6b6045';
        else if (dLuz < 1.7) tono = '#565039';
        else if (dLuz < 2.4) tono = '#453f36';
        else tono = (ix + iz) % 2 === 0 ? '#3b4457' : '#333c4d';
        l.push('tresd.caja(' + (-4.12 + ix * 0.75).toFixed(2) + ', -1.15, ' + (-4.12 + iz * 0.75).toFixed(2) + ', 0.75, 0.3, 0.75, "' + tono + '")');
      }
    }
    l.push('tresd.caja(0, 0.9, -3.0, 7.6, 4.2, 0.25, "#3f3b2e")');
    l.push('tresd.caja(-3.6, 0.9, 0.6, 0.25, 4.2, 7.2, "#3a3b28")');
    l.push('tresd.caja(3.6, 0.9, 0.6, 0.25, 4.2, 7.2, "#3a3b28")');
    l.push('tresd.caja(-1.7, -0.62, -1.35, 1.9, 1.15, 0.85, "#3b2c22")');
    l.push('tresd.caja(1.85, -0.78, -1.55, 1.35, 0.85, 0.95, "#33261d")');
    /* lámpara cálida colgada, su bombilla y el azul frío que entra de la calle */
    l.push('tresd.luz2(0.9, 0.62, -1.1, "#ffb066", 1.0)');
    l.push('tresd.tubo(0.9, 2.2, -1.1, 0.9, 0.62, -1.1, 0.012, 0.012, "#1a1a1a", 5)');
    l.push('tresd.esfera(0.9, 0.62, -1.1, 0.16, "#ffd9a8", 0, 0, 0, 10)');
    l.push('tresd.luz2(-1.6, 0.5, 2.2, "#5f8fd8", 0.5)');
    /* charco de luz calida bajo la lampara y la claridad fria de la calle */
    l.push('tresd.detalle(1)');
    /* lluvia: hilos finos en el aire, cortos y poco visibles. Los del fondo
       van mas tenues: la profundidad la da el color, no el tamano. */
    for (let ir = 0; ir < 30; ir++) {
      const rx = -2.8 + (ir * 2.37) % 5.8;
      const rz = 0.9 + (ir * 1.71) % 3.2;
      const ay = 0.15 + ((ir * 13) % 20) / 12;
      l.push('tresd.tubo(' + rx.toFixed(2) + ', ' + (ay + 0.22).toFixed(2) + ', ' + rz.toFixed(2) + ', ' + rx.toFixed(2) + ', ' + ay.toFixed(2) + ', ' + rz.toFixed(2) + ', 0.0035, 0.002, "#7d93ab", 5)');
    }
    for (let ir = 0; ir < 18; ir++) {
      const rx = -2.6 + (ir * 1.93) % 5.4;
      const rz = -2.0 + (ir * 1.37) % 2.8;
      const ay = 0.35 + ((ir * 11) % 16) / 12;
      l.push('tresd.tubo(' + rx.toFixed(2) + ', ' + (ay + 0.2).toFixed(2) + ', ' + rz.toFixed(2) + ', ' + rx.toFixed(2) + ', ' + ay.toFixed(2) + ', ' + rz.toFixed(2) + ', 0.003, 0.002, "#4b5f73", 5)');
    }
    /* la figura de la escena va con TODO el detalle: con la version barata
       se quedaba sin cana de los tenis y sin piezas de la rodilla. */
    cuerpoMalla(l, 0, 0, 56, false, 2);
    l.push('tresd.volcar()');
    return l.join('\n');
  }
  window.BrakvoFigura = {
    programaPiezas: programaPiezas,
    programaMalla: programaMalla,
    programaCara: programaCara,
    programaRetrato: programaRetrato,
    programaManos: programaManos,
    programaBotas: programaBotas,
    programaCiclo: programaCiclo,
    programaEscena: programaEscena,
    ANCHO: ANCHO,
    ALTO: ALTO
  };
})();
