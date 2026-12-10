/* Hogar Azul · service worker
   - HTML: primero red, y si no hay internet usa la copia guardada (así las actualizaciones se ven al instante).
   - Resto (íconos, tipografías): primero copia guardada, y se actualiza en segundo plano.
   Para forzar que todos reciban una versión nueva, cambia el número de VERSION. */
var VERSION = 'v1';
var CACHE = 'hogar-azul-' + VERSION;
var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './pwa.js',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './estilos.css',
  './funcionesssssss.js',
  './img/ballenagris.jpg',
  './img/tortugagolfina.jpg',
  './img/tiburonballena.jpg',
  './img/vaquitamarina.jpg',
  './img/mantagigante.jpg',
  './img/coral.jpg',
  './img/pulpo.jpg',
  './img/ploro.jpg',
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      /* se guarda archivo por archivo: si uno falla, los demás se guardan igual */
      return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k.indexOf('hogar-azul-') === 0 && k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var okHost = url.origin === self.location.origin ||
    url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!okHost) return;

  /* páginas: red primero, copia guardada como respaldo */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }

  /* demás archivos: copia guardada primero, y se actualiza en segundo plano */
  e.respondWith(
    caches.match(req).then(function (cached) {
      var net = fetch(req).then(function (res) {
        if (res && (res.status === 200 || res.type === 'opaque')) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || net;
    })
  );
});