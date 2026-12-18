/* Service worker : fonctionne hors ligne une fois l'appli ouverte une première fois (https). */
var CACHE = 'remise-en-forme-v4';
var FILES = ['./', 'index.html', 'css/style.css', 'js/android-bridge.js', 'js/news.js', 'js/data.js', 'js/figure.js', 'js/engine.js', 'js/app.js',
  'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-180.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// Réseau d'abord (revalidé, pour avoir tout de suite la dernière version publiée) avec délai de 3 s
// (réseau faible dehors), cache en secours. On ne met en cache que les réponses valides, sans les paramètres d'URL.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  var key = e.request.url.split('?')[0].split('#')[0];
  e.respondWith(Promise.race([
    fetch(e.request, { cache: 'no-cache' }).then(function (r) {
      if (r.ok && r.type === 'basic') { var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); }
      return r;
    }),
    new Promise(function (_, rej) { setTimeout(rej, 3000); })
  ]).catch(function () {
    return caches.match(key).then(function (r) { return r || caches.match(e.request, { ignoreSearch: true }); });
  }));
});
