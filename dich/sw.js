// Dịch Du Lịch offline cache: the page opens and searches places without internet
const C = 'ddl-v3';
const CORE = ['./', 'manifest.webmanifest', 'icon-192.png', 'ocr/tesseract.min.js', 'ocr/pinyin-pro.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('.html')) {
    // fresh page when the network answers within 4 s, otherwise the saved copy
    e.respondWith((async () => {
      const cache = await caches.open(C);
      const net = fetch(r).then(res => { if (res.ok) cache.put('./', res.clone()); return res; });
      const timer = new Promise(res => setTimeout(res, 4000));
      try { const res = await Promise.race([net, timer]); if (res) return res; } catch (err) {}
      return (await cache.match('./')) || net;
    })());
    return;
  }
  e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(C).then(c => c.put(r, cp)); } return res; })));
});
