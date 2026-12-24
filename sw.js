// Service worker: guarda os arquivos do app para funcionar offline.
const VERSAO = 'faltometro-v13';
const ARQUIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css?v=13',
  'js/app.js?v=13',
  'js/rules.js?v=13',
  'js/store.js?v=13',
  'js/avatars.js?v=13',
  'js/ui.js?v=13',
  'politica.html',
  'instalar.html',
  'icons/qr-instalar.svg',
  'fonts/inter-latin.woff2',
  'fonts/space-grotesk-latin.woff2',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((chaves) => Promise.all(chaves.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// Arquivos do app: cache primeiro. Fontes do Google: rede, com cópia em cache.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(
      (salvo) =>
        salvo ||
        fetch(e.request).then((resp) => {
          const url = new URL(e.request.url);
          if (resp.ok && url.origin === location.origin) {
            const copia = resp.clone();
            caches.open(VERSAO).then((c) => c.put(e.request, copia));
          }
          return resp;
        }).catch(() => (e.request.mode === 'navigate' ? caches.match('index.html') : undefined)),
    ),
  );
});
