/* sw.js — cache aset statis (bukan API). Naikkan VERSI setiap rilis. */
var VERSI = 'amprah-1.0.0';
var ASET = ['./', 'index.html', 'css/style.css?v=1.0.0', 'js/config.js?v=1.0.0', 'js/ikon.js?v=1.0.0', 'js/qr.js?v=1.0.0', 'js/xlsx.js?v=1.0.0',
  'js/inti.js?v=1.0.0', 'js/cetak.js?v=1.0.0', 'js/halaman.js?v=1.0.0', 'img/ikon.svg', 'manifest.webmanifest'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;           // API GAS & pihak ketiga: tidak disentuh
  if (e.request.mode === 'navigate') {                                                 // halaman: jaringan dulu, cadangan offline
    e.respondWith(fetch(e.request).catch(function () { return caches.match('index.html'); }));
    return;
  }
  e.respondWith(caches.open(VERSI).then(function (c) {                                 // aset: cache dulu + segarkan di latar
    return c.match(e.request).then(function (hit) {
      var jaringan = fetch(e.request).then(function (r) { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(function () { return hit; });
      return hit || jaringan;
    });
  }));
});
