const V = 'mapa-dividas-868ed1bc';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  // Página: tenta a rede primeiro (pega versões novas) e cai para a cópia guardada sem internet.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) {
        if (r.ok) { var copy = r.clone(); caches.open(V).then(function (c) { c.put('index.html', copy); }); }
        return r;
      }).catch(function () { return caches.match('index.html'); })
    );
    return;
  }

  // Arquivos do próprio app: usa a cópia guardada.
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(req).then(function (hit) {
        return hit || fetch(req).then(function (r) {
          if (r.ok) { var copy = r.clone(); caches.open(V).then(function (c) { c.put(req, copy); }); }
          return r;
        });
      })
    );
    return;
  }

  // Fontes do Google: guarda na primeira vez para funcionar offline.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(
      caches.match(req).then(function (hit) {
        var net = fetch(req).then(function (r) {
          var copy = r.clone(); caches.open(V).then(function (c) { c.put(req, copy); });
          return r;
        }).catch(function () { return hit; });
        return hit || net;
      })
    );
  }
});
