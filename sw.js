// Ordini Caffe Museo - Service Worker v17
// A ogni nuova versione alza il numero qui e APP_VER in index.html.
// Il nome cache include la cartella del sito: cosi versione vera e demo,
// anche sullo stesso dominio, non si sovrascrivono la cache a vicenda.
const SCOPE_SLUG = new URL(self.registration.scope).pathname.replace(/[^a-z0-9]+/gi, '-');
const CACHE_NAME = 'ordini' + SCOPE_SLUG + 'v35b';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Firebase e CDN esterni: sempre rete, mai cache (dati ordini sempre freschi)
  if (url.origin !== self.location.origin) return;

  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  if (isPage) {
    // Pagina: prima la rete (versione nuova subito), cache solo se offline.
    // La copia in cache viene aggiornata a ogni caricamento riuscito.
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy)).catch(() => {});
        return res;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Icone e manifest: prima la cache, poi rete con aggiornamento cache
  event.respondWith(
    caches.match(req).then((cached) => {
      const fromNet = fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => cached);
      return cached || fromNet;
    })
  );
});
