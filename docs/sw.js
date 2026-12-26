/* Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
   Service worker: la app funciona sin internet; precios/compra siempre frescos de la red. */
'use strict';
var CACHE = 'brakvo-v15-lucha-seleccion-limpia';
var ESTATICOS = [
  '/', '/index.html', '/aprende.html', '/juego-pelota.html', '/descargar.html',
  '/facil.html', '/cloud.html', '/brakvo-engine.js', '/motor-juegos.js',
  '/juegos.html', '/juego-3d.html', '/plataformas.html', '/en-vivo.html', '/librerias.html', '/comunidad.html', '/manifest.webmanifest',
  '/plataformas-logo.png', '/plataformas-icono.png', '/consola.html', '/lucha.html', '/lucha-logo.webp',
  '/lucha/kael.webp', '/lucha/amanita.webp', '/lucha/guardian.webp', '/lucha/robot.webp',
  '/lucha/kael-poses.webp', '/lucha/amanita-poses.webp', '/lucha/guardian-poses.webp', '/lucha/robot-poses.webp',
  '/lucha/brazo-kael.webp', '/lucha/brazo-amanita.webp', '/lucha/brazo-guardian.webp', '/lucha/brazo-robot.webp',
  '/lucha-voces/preparate.mp3', '/lucha-voces/round-uno.mp3', '/lucha-voces/round-dos.mp3', '/lucha-voces/ultimo-round.mp3', '/lucha-voces/pelea.mp3', '/lucha-voces/fuera-de-combate.mp3', '/lucha-voces/remate.mp3', '/lucha-voces/combo-brutal.mp3', '/lucha-voces/excelente.mp3', '/lucha-voces/kael-gana.mp3', '/lucha-voces/amanita-gana.mp3', '/lucha-voces/guardian-gana.mp3', '/lucha-voces/robot-gana.mp3', '/lucha-voces/tres.mp3', '/lucha-voces/dos.mp3', '/lucha-voces/uno.mp3',
  '/lucha/arena-fortaleza.webp', '/lucha/arena-cueva.webp', '/lucha/arena-volcan.webp', '/icono-192.png', '/icono-512.png', '/apple-touch-icon.png', '/icono.png', '/logo.png', '/favicon.ico'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ESTATICOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (claves) {
    return Promise.all(claves.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Compra, precios y JUEGOS: siempre red primero, nunca una copia vieja.
  // Así un arreglo de juego-3d/juego-pelota/motor llega sin borrar datos;
  // si no hay internet, se usa la copia guardada.
  var esJuego = /juegos?(-3d|-pelota)?\.html$/.test(url.pathname) || /plataformas\.html$/.test(url.pathname) || /lucha\.html$/.test(url.pathname) || /en-vivo/.test(url.pathname) ||
                url.pathname.indexOf('motor-juegos.js') !== -1 ||
                url.pathname.indexOf('brakvo-engine.js') !== -1;
  var fresco = url.pathname.indexOf('descargas') !== -1 || url.pathname.indexOf('precios') !== -1 || url.pathname.indexOf('tienda') !== -1 || url.pathname.indexOf('gracias') !== -1 ||
               esJuego || e.request.mode === 'navigate' ||
               url.origin !== self.location.origin;
  if (fresco) {
    e.respondWith(fetch(e.request).then(function (resp) {
      if (resp && resp.ok && url.origin === self.location.origin) {
        var copia = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copia); });
      }
      return resp;
    }).catch(function () { return caches.match(e.request); }));
    return;
  }
  // Páginas y archivos de la app: caché primero, red de respaldo y actualiza.
  e.respondWith(caches.match(e.request).then(function (guardado) {
    var red = fetch(e.request).then(function (resp) {
      if (resp && resp.ok) {
        var copia = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copia); });
      }
      return resp;
    }).catch(function () { return guardado; });
    return guardado || red;
  }));
});
