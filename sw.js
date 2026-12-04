// ポケットブック Service Worker v29
const CACHE = 'pocketbook-v29';
const ASSETS = [
  './',
  './index.html',
  './unit-search.js',
  './hoist-check.js',
  './gear-select.js',
  './tap-calc.js',
  './vbelt-tension.js',
  './gasket-torque.js',
  './oil-seal.js',
  './bearing-search.js',
  './shindashi.js',
  './shindashi-machine.jpg',
  './manifest.json',
  './app-icon-192.png',
  './app-icon-512.png',
  './apple-touch-icon.png',
  './nylon-sling-chart.png',
  './shackle-diagram.png',
  './gasket-section.png',
  './cmp_fig9.png',
  './flange-rf.jpeg',
  './flange-ff.jpeg',
  './flange-mf.jpeg',
  './flange-tg.jpeg',
  './loctite-1.png',
  './loctite-2.png'
];
// ベアリングユニット寸法図（無くてもインストールは止めない）
const FIGS = ["./unit-fig/u100.png", "./unit-fig/u101.png", "./unit-fig/u102.png", "./unit-fig/u103.png", "./unit-fig/u104.png", "./unit-fig/u105.png", "./unit-fig/u106.png", "./unit-fig/u107.png", "./unit-fig/u108.png", "./unit-fig/u109.png", "./unit-fig/u110.png", "./unit-fig/u111.png", "./unit-fig/u112.png", "./unit-fig/u113.png", "./unit-fig/u114.png", "./unit-fig/u115.png", "./unit-fig/u118.png", "./unit-fig/u120.png", "./unit-fig/u121.png", "./unit-fig/u123.png", "./unit-fig/u124.png", "./unit-fig/u125.png", "./unit-fig/u126.png", "./unit-fig/u127.png", "./unit-fig/u128.png", "./unit-fig/u129.png", "./unit-fig/u130.png", "./unit-fig/u131.png", "./unit-fig/u132.png", "./unit-fig/u133.png", "./unit-fig/u51.png", "./unit-fig/u54.png", "./unit-fig/u57.png", "./unit-fig/u58.png", "./unit-fig/u59.png", "./unit-fig/u61.png", "./unit-fig/u62.png", "./unit-fig/u63.png", "./unit-fig/u64.png", "./unit-fig/u65.png", "./unit-fig/u66.png", "./unit-fig/u67.png", "./unit-fig/u68.png", "./unit-fig/u69.png", "./unit-fig/u70.png", "./unit-fig/u71.png", "./unit-fig/u72.png", "./unit-fig/u73.png", "./unit-fig/u74.png", "./unit-fig/u75.png", "./unit-fig/u77.png", "./unit-fig/u79.png", "./unit-fig/u80.png", "./unit-fig/u81.png", "./unit-fig/u83.png", "./unit-fig/u84.png", "./unit-fig/u85.png", "./unit-fig/u86.png", "./unit-fig/u87.png", "./unit-fig/u89.png", "./unit-fig/u90.png", "./unit-fig/u91.png", "./unit-fig/u92.png", "./unit-fig/u94.png", "./unit-fig/u96.png", "./unit-fig/u97.png", "./unit-fig/u98.png"];

self.addEventListener('install', e => {
  // ブラウザの一時保存を使わず、必ずサーバーから最新を取得して保存
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))
    .then(() => Promise.all(FIGS.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  // ページ本体：電波があれば最新版、なければ保存済みを表示
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then(r => {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copy));
          return r;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // プログラム(.js/.json)：電波があれば最新版、なければ保存済み
  if (/\.(js|json)$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(
      fetch(e.request, { cache: 'no-cache' })
        .then(r => {
          const copy = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
          return r;
        })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  // 画像など：保存済みを優先
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))
  );
});
