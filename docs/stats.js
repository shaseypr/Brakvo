/* Brakvo — conteo anónimo agregado, transparente.
   Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
   Manda: evento + página + origen de comunidad (utm_source/ref). La visita
   lleva además un ID anónimo aleatorio guardado en este navegador, solo
   pa' contar visitas únicas por día: la misma persona cuenta una vez cada
   24 horas. El servidor guarda solo el hash de ese ID con la fecha.
   Sin IP guardada, sin fingerprint, sin ubicación, sin datos personales,
   sin código de usuarios. Nada en el lenguaje ni en las librerías:
   los programas offline no se cuentan. Beacon liviano, nunca bloquea. */
(function () {
  'use strict';
  var API = 'https://brakvo-cloud.shaseytheproducer.workers.dev/stats/evento';
  var MAPA = {
    '': 'home', 'index.html': 'home', 'landing.html': 'landing',
    'juegos.html': 'juegos', 'tienda.html': 'tienda', 'precios.html': 'precios',
    'descargar.html': 'descargar', 'consola.html': 'consola',
    'lucha.html': 'lucha', 'plataformas.html': 'plataformas',
    'facil.html': 'facil', 'aprende.html': 'aprende', 'cloud.html': 'cloud',
    'comunidad.html': 'comunidad', 'juego-3d.html': 'juego-3d',
    'juego-pelota.html': 'juego-pelota', 'librerias.html': 'librerias',
    'gracias.html': 'gracias', 'en-vivo.html': 'en-vivo', 'ultra.html': 'ultra', 'zombies.html': 'zombies', 'personaje.html': 'personaje', 'exploradora.html': 'exploradora', 'exploradora-3d.html': 'exploradora-3d'
  };
  /* El nombre de la pagina sale de la ruta completa, no del ultimo trozo:
     /juegos/malla/ tiene que contar como "malla" y no como "home". Las
     paginas de una carpeta usan el nombre de la carpeta. */
  var partes = location.pathname.split('/').filter(function (t) {
    return t && t !== 'index.html';
  });
  var archivo = partes.length ? partes[partes.length - 1] : '';
  // Cloudflare Pages sirve URLs limpias (/landing, sin .html) con 308:
  // aceptar ambas formas o el beacon se apaga fuera del home.
  var pagina = MAPA[archivo] || MAPA[archivo + '.html'];
  // pagina dentro de una carpeta: /juegos/malla/ -> malla, /juegos/tiempo-real/ -> tiempo-real
  if (!pagina && partes.length > 1) pagina = archivo;
  if (!pagina) return;

  var origen = 'directo';
  try {
    var q = new URLSearchParams(location.search);
    var utm = q.get('utm_source') || q.get('ref') || '';
    if (!utm && document.referrer) {
      // Enlaces publicados sin UTM (HN, Product Hunt, GitHub...):
      // atribuir por el sitio que refiere, sin guardar la URL completa.
      var refHost = '';
      try { refHost = new URL(document.referrer).hostname; } catch (e2) {}
      var REF = {
        'news.ycombinator.com': 'hacker-news', 'www.producthunt.com': 'product-hunt',
        'producthunt.com': 'product-hunt', 'facebook.com': 'facebook',
        'www.facebook.com': 'facebook', 'm.facebook.com': 'facebook',
        'tiralepr.com': 'tirale', 'github.com': 'github',
        'brakvo.substack.com': 'substack', 'alternativeto.net': 'alternativeto',
        'peerpush.com': 'peerpush', 'dev.to': 'dev', 'medium.com': 'medium',
        'hashnode.com': 'hashnode'
      };
      if (REF[refHost]) utm = REF[refHost];
      else if (refHost && refHost !== location.hostname) utm = refHost.replace(/^www\./, '');
    }
    if (utm) sessionStorage.setItem('brakvo_origen', utm.slice(0, 64));
    origen = sessionStorage.getItem('brakvo_origen') || 'directo';
  } catch (e) { /* sin sessionStorage: directo */ }

  // ID anónimo aleatorio de este navegador (localStorage), solo pa'
  // deduplicar la visita del día. No dice quién eres ni se cruza con nada.
  var idAnonimo = '';
  try {
    idAnonimo = localStorage.getItem('brakvo_id_anonimo') || '';
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(idAnonimo)) {
      idAnonimo = (window.crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : 'id-' + Date.now().toString(36) + '-' +
          Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      localStorage.setItem('brakvo_id_anonimo', idAnonimo);
    }
  } catch (e) { idAnonimo = ''; /* sin localStorage: visita sin deduplicar */ }

  function enviar(evento) {
    try {
      var datos = { evento: evento, pagina: pagina, origen: origen };
      if (evento === 'visita' && idAnonimo) datos.id = idAnonimo;
      var cuerpo = JSON.stringify(datos);
      if (navigator.sendBeacon) {
        navigator.sendBeacon(API, new Blob([cuerpo], { type: 'text/plain' }));
      } else if (window.fetch) {
        fetch(API, { method: 'POST', body: cuerpo, keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(function () {});
      }
    } catch (e) { /* el conteo jamás rompe la página */ }
  }
  window.brakvoStats = enviar;

  enviar('visita');
  // Juegos que arrancan solos al abrir: eso ya es una ejecución/partida.
  if (pagina === 'lucha' || pagina === 'zombies' || pagina === 'plataformas' || pagina === 'juego-pelota') enviar('ejecucion');

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    // Ejecutar código en la web (playground/Fácil/curso/juegos).
    if (t.closest('#run, #ejecutar, #btn-ejecutar')) { enviar('ejecucion'); return; }
    var a = t.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    var texto = (a.textContent || '').trim();
    if (a.dataset && a.dataset.stats) { enviar(a.dataset.stats); return; }
    if (/wa\.me|api\.whatsapp\.com/.test(href)) enviar('clic_whatsapp');
    else if (/\.apk(\?|$)/i.test(href)) enviar('clic_apk');
    else if (/descargas\/|releases/.test(href)) enviar('clic_descargar');
    else if (/tienda\.html/.test(href) && pagina !== 'tienda') enviar('clic_tienda');
    else if (/probar/i.test(texto)) enviar('clic_probar');
  }, true);

  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' &&
        (pagina === 'home' || pagina === 'facil' || pagina === 'aprende')) enviar('ejecucion');
  }, true);
})();
