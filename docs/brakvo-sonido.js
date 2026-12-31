/* Brakvo — reproductor del módulo sonido (Nivel 3).
   Toma la lista de comandos de sonido que devuelve BrakvoPlayground.runBrakvo
   y la toca con Web Audio. Un solo reproductor para todos los hosts: carcasa
   del APK, editor, playground y páginas de ejemplo.
   No carga archivos: cada nota es un oscilador y una envolvente. El ruido
   sale de un buffer aleatorio, así que un APK de Brakvo sigue sin assets.
   Comandos (los produce el motor, no se escriben a mano):
     ['n', midi, ms, vol, forma, inicio?]  nota por número MIDI
     ['t', hz, ms, vol, forma, inicio?]    tono por frecuencia
     ['s', ms]                             silencio (avanza el cursor)
     ['v', vol]                            volumen maestro
     ['x']                                 parar todo
   Formas: square, triangle, sine, sawtooth, noise. */
(function (raiz) {
  var VOLUMEN_BASE = 0.7;
  var contexto = null;
  var maestro = null;
  var fuentes = [];
  var estado = 'quieto';
  var version = '1.0.0';

  function disponible() {
    return !!(raiz.AudioContext || raiz.webkitAudioContext);
  }

  function asegurar() {
    if (!disponible()) return null;
    if (!contexto) {
      var AC = raiz.AudioContext || raiz.webkitAudioContext;
      contexto = new AC();
      maestro = contexto.createGain();
      maestro.gain.value = VOLUMEN_BASE;
      maestro.connect(contexto.destination);
    }
    if (contexto.state === 'suspended' && contexto.resume) {
      try { contexto.resume(); } catch (e) { /* el navegador decide */ }
    }
    return contexto;
  }

  function hzDeMidi(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function bufferRuido(c, segundos) {
    var largo = Math.max(1, Math.ceil(c.sampleRate * segundos));
    var buffer = c.createBuffer(1, largo, c.sampleRate);
    var datos = buffer.getChannelData(0);
    var semilla = 12345;
    for (var i = 0; i < largo; i++) {
      /* Ruido con semilla: el mismo programa suena igual siempre. */
      semilla = (semilla * 1103515245 + 12345) % 2147483648;
      datos[i] = (semilla / 1073741824) - 1;
    }
    return buffer;
  }

  function tocarNota(c, hz, ms, vol, forma, cuando) {
    if (vol <= 0 || ms <= 0) return;
    var dur = ms / 1000;
    var ganancia = c.createGain();
    ganancia.gain.setValueAtTime(0.0001, cuando);
    ganancia.gain.linearRampToValueAtTime(vol, cuando + Math.min(0.01, dur / 2));
    ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + dur);
    ganancia.connect(maestro);
    var fuente;
    if (forma === 'noise') {
      fuente = c.createBufferSource();
      fuente.buffer = bufferRuido(c, Math.min(dur, 0.5));
      fuente.loop = true;
    } else {
      fuente = c.createOscillator();
      fuente.type = forma || 'square';
      fuente.frequency.setValueAtTime(hz, cuando);
    }
    fuente.connect(ganancia);
    fuente.start(cuando);
    fuente.stop(cuando + dur + 0.02);
    fuente.onended = function () {
      try { ganancia.disconnect(); } catch (e) {}
      var i = fuentes.indexOf(fuente);
      if (i >= 0) fuentes.splice(i, 1);
    };
    fuentes.push(fuente);
  }

  /* Devuelve la duración total en ms. opciones.volumen multiplica la lista. */
  function reproducir(lista, opciones) {
    var c = asegurar();
    if (!c) { estado = 'sin audio'; return 0; }
    var comandos = lista || [];
    var escala = (opciones && typeof opciones.volumen === 'number') ? opciones.volumen : 1;
    var base = c.currentTime + 0.02;
    var cursor = 0;
    var fin = 0;
    for (var i = 0; i < comandos.length; i++) {
      var cmd = comandos[i];
      if (!cmd || !cmd.length) continue;
      if (cmd[0] === 'x') { parar(); return 0; }
      if (cmd[0] === 'v') {
        maestro.gain.setValueAtTime(Math.max(0, Math.min(1, cmd[1])) * VOLUMEN_BASE, base + cursor / 1000);
        continue;
      }
      if (cmd[0] === 's') {
        /* un silencio siempre empuja el final, igual que en el motor */
        fin += cmd[1];
        cursor = fin;
        continue;
      }
      var ms = cmd[2];
      var vol = Math.max(0, Math.min(1, cmd[3])) * escala;
      var forma = cmd[4] || 'square';
      var inicio = cmd.length > 5 ? cmd[5] : cursor;
      var hz = cmd[0] === 'n' ? hzDeMidi(cmd[1]) : cmd[1];
      tocarNota(c, hz, ms, vol, forma, base + inicio / 1000);
      if (cmd.length > 5) {
        if (inicio + ms > fin) fin = inicio + ms;
      } else {
        cursor += ms;
        if (cursor > fin) fin = cursor;
      }
    }
    estado = 'sonando';
    return fin;
  }

  function parar() {
    for (var i = 0; i < fuentes.length; i++) {
      try { fuentes[i].stop(0); } catch (e) {}
    }
    fuentes.length = 0;
    estado = 'quieto';
  }

  var api = {
    version: version,
    disponible: disponible,
    reproducir: reproducir,
    parar: parar,
    hz: hzDeMidi,
    estado: function () { return estado; },
    contexto: function () { return contexto; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  raiz.BrakvoSonido = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
