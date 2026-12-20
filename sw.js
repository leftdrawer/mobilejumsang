/* 휴대점상 서비스 워커
   방식: 캐시에 있으면 그것부터 바로 내주고, 뒤에서 조용히 새것을 받아 캐시를 갈아 둔다.
        그래서 쓰는 사람은 아무것도 안 해도 다음에 열 때 새 판이 뜬다.
        뒤에서 받은 index.html 이 캐시본과 다르면(SHA-256) 열린 화면에 알려 바로 다시 열 수 있게 한다.
        그림이 바뀌면 아래 캐시 이름을 올려 옛 판을 버린다. */
const CACHE = 'hyudae-jeomsang-1.3.31';
// GitHub Pages의 같은 출처에 있는 다른 앱도 CacheStorage와 창 목록을 공유한다.
const isAppCache = name => /^hyudae-jeomsang-\d+\.\d+\.\d+$/.test(name);
const inScope = url => url.startsWith(self.registration.scope);
const FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './assets/wood_top_albedo.webp',
  './assets/wood_top_normal.webp',
  './assets/wood_top_rough.webp',
  './assets/wood_long_albedo.webp',
  './assets/wood_long_normal.webp',
  './assets/wood_long_rough.webp',
  './assets/wood_end_albedo.webp',
  './assets/wood_end_rough.webp',
  './vendor/eunho-fx.js',
  './vendor/eunho-fx.css',
  './assets/coin-hits.wav',
  './assets/coin_front_albedo.webp',
  './assets/coin_front_normal.webp',
  './assets/coin_front_orm.webp',
  './assets/coin_back_albedo.webp',
  './assets/coin_back_normal.webp',
  './assets/coin_back_orm.webp',
  './assets/rice_albedo.webp',
  './assets/rice_normal.webp',
  './assets/rice_rough.webp',
  './assets/rice_ao.webp',
  './assets/rice_grains.json',
  './assets/rice_heap_h.json',
  './assets/silk_albedo.webp',
  './assets/silk_normal.webp',
  './assets/silk_rough.webp'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES.map(u => new Request(u, {cache: 'reload'}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE && isAppCache(k)).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const hex = buf => crypto.subtle.digest('SHA-256', buf)
  .then(h => Array.from(new Uint8Array(h), b => b.toString(16).padStart(2, '0')).join(''));

// 새 판 알림. 다시 열린 화면(resultingClientId)이 아직 안 섰으면 잠깐씩 기다렸다가 보낸다
const tellNewVersion = id => {
  const send = n => self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(cs => {
    if (id && n > 0 && !cs.some(c => c.id === id)) return new Promise(r => setTimeout(r, 500)).then(() => send(n - 1));
    cs.filter(c => inScope(c.url)).forEach(c => c.postMessage({type: 'hj-new-version'}));
  });
  return send(20);
};

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || !inScope(req.url)) return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('/sw.js')) return;      // 워커 자신은 늘 새로 받는다
  const isDoc = req.mode === 'navigate';
  const key = url.origin + url.pathname;             // 꼬리(?…)가 달라도 캐시 항목은 하나

  const work = caches.open(CACHE).then(cache =>
    cache.match(req, {ignoreSearch: true}).then(hit => {
      // 덮어쓰기 전에 캐시본의 해시를 떠 둔다 (처음 설치라 캐시가 비었으면 비교하지 않는다)
      const oldHash = (isDoc && hit) ? hit.clone().arrayBuffer().then(hex) : null;
      let saved = Promise.resolve();
      const fresh = fetch(new Request(req.url, {cache: 'no-cache'}))
        .then(res => {
          if (res && res.ok) {
            const toCache = res.clone();
            const changed = oldHash
              ? Promise.all([oldHash, res.clone().arrayBuffer().then(hex)]).then(([a, b]) => a !== b).catch(() => false)
              : Promise.resolve(false);
            saved = changed.then(ch => cache.put(key, toCache)
              .then(() => cache.keys(key, {ignoreSearch: true}))
              .then(ks => Promise.all(ks.filter(k => k.url !== key).map(k => cache.delete(k))))
              .then(() => { if (ch) return tellNewVersion(e.resultingClientId); }));
          }
          return res;
        })
        .catch(() => null);
      return {cache, hit, fresh: fresh.then(r => ({r, saved}))};
    })
  );

  e.respondWith(work.then(w => w.hit || w.fresh.then(f => f.r || w.cache.match('./index.html'))));
  e.waitUntil(work.then(w => w.fresh).then(f => f.saved).catch(() => {}));
});
