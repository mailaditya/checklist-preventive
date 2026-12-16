/* Checklist Preventive — service worker PWA.
   File ini WAJIB ikut ter-upload di ROOT (sejajar index.html, mis. GitHub Pages)
   supaya scope-nya mencakup halaman form dan aplikasi bisa dipasang + offline.
   Salinan identik ada di assets/sw.js sebagai cadangan; yang didaftarkan halaman
   adalah sw.js di root ini. */
"use strict";

var CACHE = "checklist-preventive-v2";

/* Basis relatif terhadap lokasi sw.js ini, jadi salinan di assets/ pun tetap
   menunjuk file yang benar bila suatu saat dipakai. */
var BASE = /\/assets\/sw\.js$/.test(self.location.pathname) ? "../" : "./";

var APP_SHELL = [
  BASE,
  BASE + "index.html",
  BASE + "assets/manifest.webmanifest",
  BASE + "assets/jspdf.umd.min.js",
  BASE + "assets/logo-iforte.png",
  BASE + "assets/logo-rps.png",
  BASE + "assets/icon-192.png",
  BASE + "assets/icon-512.png",
  BASE + "assets/icon-maskable-512.png",
  BASE + "assets/apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(APP_SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        return key === CACHE ? null : caches.delete(key);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Cache-first: tampilkan dari cache dulu (cepat + bisa offline), lalu perbarui
   cache di latar belakang supaya kunjungan berikutnya dapat versi terbaru. */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;

  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var isFont = url.hostname === "fonts.googleapis.com" ||
               url.hostname === "fonts.gstatic.com";
  if (!sameOrigin && !isFont) return;

  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      return cache.match(req, { ignoreSearch: req.mode === "navigate" })
        .then(function (cached) {
          var network = fetch(req).then(function (res) {
            if (res && (res.ok || res.type === "opaque")) {
              cache.put(req, res.clone());
            }
            return res;
          }).catch(function () { return cached; });

          if (cached) {
            event.waitUntil(network.catch(function () {}));
            return cached;
          }
          return network.then(function (res) {
            if (res) return res;
            if (req.mode === "navigate") return cache.match(BASE + "index.html");
            return res;
          });
        });
    })
  );
});
