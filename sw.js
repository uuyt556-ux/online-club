/* 모두의메타클럽 (v1.0.0) 서비스 워커 · 캐시 online-club-v1.0.0
   네트워크 우선(최신 반영) + 오프라인 폴백 캐시 */
const CACHE = 'online-club-v1.0.0';
const CORE = [
  './', './index.html', './styles.css?v=1.0.0',
  './js/main.js?v=1.0.0', './js/world.js', './js/avatar.js', './js/audio.js', './js/strings.js', './js/data.js', './js/live.js',
  './vendor/three.module.min.js', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png'
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  ev.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
