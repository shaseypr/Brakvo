/* Brakvo — lenguaje súper seguro creado en Juncos, Puerto Rico. Dueño: Israel Requena Arzuaga, de Juncos, Puerto Rico.
   Service worker: la app funciona sin internet; precios/compra siempre frescos de la red. */
'use strict';
var CACHE = 'brakvo-v48-exploradora-modelo-referencia';
var ESTATICOS = [
  '/', '/index.html', '/aprende.html', '/juego-pelota.html', '/descargar.html',
  '/facil.html', '/cloud.html', '/brakvo-engine.js', '/motor-juegos.js',
  '/juegos.html', '/juego-3d.html', '/plataformas.html', '/en-vivo.html', '/librerias.html', '/comunidad.html', '/manifest.webmanifest',
  '/plataformas-logo.png', '/plataformas-icono.png', '/consola.html', '/lucha.html', '/lucha-logo-mini.webp', '/lucha/mini-kael.webp', '/lucha/mini-amanita.webp', '/lucha/mini-guardian.webp', '/lucha/mini-robot.webp', '/lucha/mini-arena-fortaleza.webp', '/lucha/mini-arena-cueva.webp', '/lucha/mini-arena-volcan.webp', '/landing.html', '/ultra.html', '/zombies.html', '/personaje.html', '/exploradora.html', '/exploradora-3d.html', '/ultra-mundo.js', '/ultra-graficos.js', '/ultra-editor.js', '/ultra-editor.css', '/stats.js', '/logo-mini.webp', '/icono-mini.webp', '/icono-192.png', '/icono-512.png', '/apple-touch-icon.png', '/icono.png', '/logo.png', '/favicon.ico'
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
  var esJuego = /juegos?(-3d|-pelota)?\.html$/.test(url.pathname) || /plataformas\.html$/.test(url.pathname) || /lucha\.html$/.test(url.pathname) || /ultra\.html$/.test(url.pathname) || /zombies\.html$/.test(url.pathname) || /personaje\.html$/.test(url.pathname) || /exploradora(-3d)?\.html$/.test(url.pathname) || /ultra-(mundo|graficos|editor)\.js$/.test(url.pathname) || /en-vivo/.test(url.pathname) ||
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
