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

  function tocarEn(destino, hz, ms, vol, forma, cuando) {
    var c = contexto;
    if (!c || !destino) return;
    var dur = Math.max(0.01, ms);
    var ganancia = c.createGain();
    ganancia.gain.setValueAtTime(0.0001, cuando);
    ganancia.gain.linearRampToValueAtTime(vol, cuando + 0.008);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + dur);
    ganancia.connect(destino);
    var osc = c.createOscillator();
    osc.type = forma || 'sine';
    osc.frequency.setValueAtTime(hz, cuando);
    osc.connect(ganancia);
    osc.start(cuando);
    osc.stop(cuando + dur + 0.02);
    osc.onended = function () { try { ganancia.disconnect(); } catch (e) {} };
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
      if (cmd[0] === 'm') { arrancarMusica(c, cmd[1], cmd[2]); continue; }
      if (cmd[0] === 'mx') { pararMusica(); continue; }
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

  /* ---- musica de fondo ----
     Va en su propia ganancia y su propio reloj: parar() calla los efectos,
     no la musica. El motor solo manda ['m', volumen, bpm] una vez por corrida;
     si el ritmo y el volumen no cambian, no se reinicia. */
  var musicaGanancia = null;
  var musicaTimer = null;
  var musicaClave = '';
  var musicaPaso = 0;
  /* Do menor tranquilo: bajo, quinta y arpegio pentatonico. */
  var MUSICA_BAJO = [0, 0, 5, 7];
  var MUSICA_ARPEGIO = [12, 15, 19, 24, 19, 15, 12, 7];

  function notaMidi(grado) { return 48 + grado; }

  function pararMusica() {
    if (musicaTimer) { clearInterval(musicaTimer); musicaTimer = null; }
    musicaClave = '';
  }

  function arrancarMusica(c, vol, bpm) {
    var clave = vol + ':' + bpm;
    if (musicaTimer && musicaClave === clave) return;
    pararMusica();
    if (!musicaGanancia) {
      musicaGanancia = c.createGain();
      musicaGanancia.connect(maestro);
    }
    musicaGanancia.gain.value = Math.max(0, Math.min(1, vol));
    musicaClave = clave;
    musicaPaso = 0;
    var paso = 60000 / Math.max(40, bpm) / 2;
    var proximo = c.currentTime + 0.1;
    musicaTimer = setInterval(function () {
      if (!contexto) return;
      /* agenda por delante para que no se oiga el hueco del temporizador */
      while (proximo < contexto.currentTime + 0.4) {
        var i = musicaPaso % 8;
        var bajo = notaMidi(MUSICA_BAJO[Math.floor(musicaPaso / 8) % 4]);
        tocarEn(musicaGanancia, 110 * Math.pow(2, (bajo - 69) / 12), paso * 1.8 / 1000, 0.5, 'triangle', proximo);
        var arp = notaMidi(MUSICA_ARPEGIO[i]);
        tocarEn(musicaGanancia, 440 * Math.pow(2, (arp - 69) / 12), paso * 0.7 / 1000, 0.22, 'sine', proximo);
        proximo += paso / 1000;
        musicaPaso++;
      }
    }, 120);
    if (musicaTimer && musicaTimer.unref) musicaTimer.unref();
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
    musica: function () { return musicaClave; },
    pararMusica: pararMusica,
    contexto: function () { return contexto; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  raiz.BrakvoSonido = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
