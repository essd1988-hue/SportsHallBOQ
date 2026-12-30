/* تقرير مقايسة الترميم والتأهيل — التشغيل بدون إنترنت. غيّر رقم الإصدار عند رفع نسخة جديدة */
const VERSION = 'boq-v1';
const F = 'https://cdn.jsdelivr.net/npm/@fontsource/tajawal@5.0.8/';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
const CDN = ['https://cdn.jsdelivr.net/npm/pptxgenjs@4.0.1/dist/pptxgen.bundle.js']
  .concat([400, 500, 700, 800].map(w => F + w + '.css'))
  .concat([400, 500, 700, 800].flatMap(w => ['arabic', 'latin'].map(s => F + 'files/tajawal-' + s + '-' + w + '-normal.woff2')));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(async c => {
    await c.addAll(CORE);
    await Promise.all(CDN.map(u => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // الصفحة نفسها: من الشبكة أولاً (لتصل التحديثات) ثم من الذاكرة بدون إنترنت
  if (req.mode === 'navigate' || (url.origin === location.origin && url.pathname.endsWith('.html'))) {
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // باقي الملفات (الخطوط ومكتبة PowerPoint والأيقونات): من الذاكرة أولاً
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok && (url.origin === location.origin || url.host === 'cdn.jsdelivr.net')) { const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
    return r;
  })));
});
