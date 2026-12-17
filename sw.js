// オフラインでも動かすための仕組み（Service Worker）。20261217121236 は build.py が組み立てた日時に置き換える。
const CACHE = 'dgk-20261217121236';
const KYO = 'dgk-kyosoku-v5';                           // 教則の画像は中身が変わらないので、版が上がっても残す
const CORE = ['./', './index.html', './data.json', './quickref.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-180.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== KYO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;              // 文字のフォントなど外のものは、ふつうに取りに行く
  const fresh = req.mode === 'navigate' || url.pathname.endsWith('/data.json');
  if (fresh) {                                             // ページと問題データ：電波があれば新しいもの、無ければ保存分
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(CACHE).then((x) => x.put(req, c)); return r; })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html'))));
    return;
  }
  const store = url.pathname.includes('/kyosoku/') ? KYO : CACHE;
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {   // 教則の画像など：一度見たら保存
    if (r.ok) { const c = r.clone(); caches.open(store).then((x) => x.put(req, c)); }
    return r;
  })));
});
