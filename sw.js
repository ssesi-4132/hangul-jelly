// 오프라인에서도 열리게 하는 서비스 워커.
// 앱을 고친 뒤 올릴 때는 VERSION 숫자를 올려야 iPad가 새 버전을 확실히 받아요.
const VERSION = 'v3';
const CACHE = 'mallang-hangul-' + VERSION;
const APP_FILES = ['./', './index.html', './css/style.css', './js/hangul.js', './js/gl.js', './js/jelly.js', './js/audio.js', './js/art.js', './js/game.js',
  './manifest.webmanifest', './icons/apple-touch-icon.png', './icons/icon-192.png', './icons/icon-512.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(APP_FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mallang-hangul-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url), put = res => { if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; };
  if (url.origin === location.origin) e.respondWith(fetch(e.request).then(put).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html'))));
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(put)));
});
