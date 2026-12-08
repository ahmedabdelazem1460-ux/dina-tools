/* منصة دينا — Service Worker: تثبيت كتطبيق، فتح أسرع، وعرض الإشعارات والضغط عليها.
   الاستراتيجية: الصفحات وما بلا رقم إصدار: الشبكة أولاً (حتى لا تظهر نسخة قديمة) والمخزن احتياطي عند انقطاع الاتصال.
   الملفات ذات رقم الإصدار (?v=) لا تتغير أبداً → من المخزن مباشرة (فتح فوري)، والمكتبات والخطوط: من المخزن مع تحديث في الخلفية. */
const MADA = /almenasa|madarisera/i.test(self.location.hostname) && !/^(dina\.|dinaschool)/i.test(self.location.hostname); // المنصة الأم مدارسيرا: أيقونتها واسمها
const ICON = MADA ? 'assets/madarisera/icon-192.png' : 'assets/icon-192.png', APPN = MADA ? 'مدارسيرا' : 'منصة دينا';
const CACHE = 'dina-v3';
const SHELL = ['./', './index.html', './assets/logo_white.svg', './' + ICON];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url); if (u.origin !== location.origin) return; // Supabase وغيرها: لا تدخّل
  // ملف بإصدار ثابت: المخزن أولاً
  if (/[?&]v=\d+/.test(u.search)) { e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.keys().then(ks => Promise.all(ks.filter(k => { const x = new URL(k.url); return x.pathname === u.pathname && x.search !== u.search; }).map(k => c.delete(k)))).then(() => c.put(r, cp))).catch(() => {}); } return res; }))); return; }
  // المكتبات والخطوط: المخزن فوراً ثم تحديثه في الخلفية
  if (/\/(vendor|fonts)\//.test(u.pathname) && !/\/tess\//.test(u.pathname)) { e.respondWith(caches.open(CACHE).then(c => c.match(r).then(m => { const net = fetch(r).then(res => { if (res.ok) c.put(r, res.clone()).catch(() => {}); return res; }); if (m) { e.waitUntil(net.catch(() => {})); return m; } return net; }))); return; }
  e.respondWith(fetch(r).then(res => { if (res.ok && (r.mode === 'navigate' || /\.(js|css|svg|png|woff2?|ttf|otf)$/.test(u.pathname))) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)).catch(() => {}); } return res; })
    .catch(() => caches.match(r).then(m => m || (r.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const d = e.notification.data || {};
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    // إشعار شاشة الفصل يعيد الشاشة نفسها إلى الأمام
    if (d.app === 'call') { const w = cs.find(x => /\/call(\.html)?([?#]|$)/.test(x.url)); return w ? w.focus() : self.clients.openWindow('./call.html'); }
    if (d.app === 'gate') { const w = cs.find(x => /\/gate(\.html)?([?#]|$)/.test(x.url)); return w ? w.focus() : self.clients.openWindow('./gate.html'); }
    const c = cs.find(x => x.url.includes('index.html') || x.url.endsWith('/'));
    if (c) { c.postMessage({ type: 'nf-open', id: d.id, link: d.link }); return c.focus(); }
    return self.clients.openWindow('./index.html' + (d.id ? '?nf=' + encodeURIComponent(d.id) : '') + (d.link && d.link.startsWith('#/') ? d.link : ''));
  }));
});
// Web Push: يصل الإشعار والمنصة مغلقة (supabase/functions/push · sql/143)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) { d = { title: APPN, body: e.data && e.data.text() }; }
  const ic = d.app === 'gate' ? 'assets/app-gate-192.png' : ICON;
  e.waitUntil(self.registration.showNotification(d.title || APPN, { body: d.body || '', icon: ic, badge: ic, dir: 'rtl', lang: 'ar', tag: 'dina-' + (d.id || Date.now()), vibrate: [300, 120, 300, 120, 500], requireInteraction: d.kind === 'pickup', renotify: d.app === 'gate', data: { id: d.id, link: d.link || '', app: d.app } }));
});
