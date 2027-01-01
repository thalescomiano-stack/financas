/* Central da Casa 3.4 — service worker: guarda a tela do app para abrir rápido e sem internet.
   Os dados NÃO passam por aqui: as chamadas à planilha (script.google.com) seguem direto, sem cache. */
const CACHE = 'financas-3.4.0';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // planilha e qualquer outro endereço: direto, sem cache

  if (req.mode === 'navigate') {
    // Tela: tenta a rede (pega a versão nova), cai para a cópia guardada sem internet.
    e.respondWith(fetch(req).then(function (r) {
      if (r && r.ok) { const copia = r.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copia); }); }
      return r;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }

  // Ícones e manifesto: cópia guardada primeiro, atualiza em segundo plano.
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (salvo) {
      const rede = fetch(req).then(function (r) { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(function () { return salvo; });
      return salvo || rede;
    });
  }));
});
