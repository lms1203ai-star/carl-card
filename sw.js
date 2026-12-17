const CACHE_VERSION = 'winter-town-card-v1.5.1';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/main.js',
  './js/clayMaterials.js',
  './js/landmarks.js',
  './js/sceneManager.js',
  './js/townBuilder.js',
  './js/weatherSystem.js',
  './js/santaFlight.js',
  './js/celebrationSystem.js',
  './js/interaction.js',
  './js/audioEngine.js',
  './js/adminPanel.js',
  // 本機 Three.js vendor 資產（供離線與 GitHub Pages 子路徑直接快取）
  './vendor/three.module.js',
  './vendor/OrbitControls.js',
  './assets/config.default.json',
  './assets/icons/icon-192.svg',
  './assets/icons/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isConfigFile = url.pathname.endsWith('/config.default.json');

  // 設定檔採 Network-First，失敗回退快取，快取亦無則交由 main.js 回退 FALLBACK_CONFIG
  if (isConfigFile) {
    event.respondWith(
      fetch(req)
        .then(async (res) => {
          if (res && res.ok) {
            const copy = res.clone();
            const cache = await caches.open(CACHE_VERSION);
            await cache.put(req, copy);
            return res;
          }
          const cached = (await caches.match(req)) || (await caches.match('./assets/config.default.json'));
          return cached || res;
        })
        .catch(async () => {
          const cached = (await caches.match(req)) || (await caches.match('./assets/config.default.json'));
          return cached || Response.error();
        })
    );
    return;
  }

  // 同源靜態資源：vendor 與圖示採 Cache-First；專案自身 HTML/JS/CSS 採 Network-First，避免更新後被舊快取鎖死
  if (url.origin === self.location.origin) {
    const isImmutableVendor = url.pathname.includes('/vendor/') || url.pathname.includes('/assets/icons/');
    if (isImmutableVendor) {
      event.respondWith(
        caches.match(req).then((cached) => {
          const networkFetch = fetch(req)
            .then((res) => {
              if (res && res.status === 200) {
                const copy = res.clone();
                caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
              }
              return res;
            })
            .catch(() => cached || Response.error());
          return cached || networkFetch;
        })
      );
      return;
    }

    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || Response.error()))
    );
  }
});
