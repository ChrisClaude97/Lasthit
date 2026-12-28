/* Lets the browser version of LastHit open without a connection: the app itself, its fonts and the pictures already seen.
   PIC: our light copies, all of them fit (6 MB), and the recordings of the voice that were needed. ART: Valve's originals, only for a picture without a copy.
   The numbers are kept by the app, not here. Nothing from /api/ is ever stored. */
const APP = 'lasthit-app-3', PIC = 'lasthit-pic-1', ART = 'lasthit-art-2', CDN = 'https://cdn.cloudflare.steamstatic.com/', MOST = 400;
const fixed = (p) => p.startsWith('/_expo/') || p.startsWith('/assets/') || p.startsWith('/data/') || p === '/favicon.ico' || p === '/manifest.webmanifest' || p === '/icon-192.png';

/** Every file the page names: the program, its fonts and the data it came with. Not the pictures the detector and the tips of the Windows program compare with: only who uses them brings them. */
const parts = (page) => [...new Set(page.replace(/<meta name="lasthit-(?:marks|tipmarks|tipheads|form)"[^>]*>/g, '').match(/\/(?:_expo|assets|data)\/[^"\s]+/g) || [])];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(APP), r = await fetch('/', { cache: 'no-store' }); if (!r.ok) return;
    const page = await r.clone().text(); await c.put('/', r);
    await Promise.all(parts(page).map((f) => c.add(f).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('lasthit-') && k !== APP && k !== PIC && k !== ART) await caches.delete(k);
  await self.clients.claim();
})()));
/* The three kinds of notifications. What to say comes ready from the server, in the person's language. */
self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data.json(); } catch { /* A message without text still has to show something. */ }
  e.waitUntil(self.registration.showNotification(m.title || 'LastHit', { body: m.body || '', tag: m.tag, icon: '/icon-192.png', badge: '/badge-96.png', data: { url: m.url || '/' } }));
});
/* A tap opens exactly what the notification talks about, in the window that is already open if there is one. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const to = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin); if (to.origin !== self.location.origin) return;
  e.waitUntil((async () => {
    const [w] = await self.clients.matchAll({ type: 'window' });
    if (w) { w.postMessage({ lh: 'open', url: to.pathname }); return w.focus().catch(() => {}); }
    return self.clients.openWindow(to.href);
  })());
});
/** Old versions of the app's files go once the new page has been saved. The page names the folder of the small files of the heroes, not each one. */
async function tidy(c, page) { for (const k of await c.keys()) { const p = new URL(k.url).pathname; if (((p.startsWith('/_expo/') && p.endsWith('.js')) || p.startsWith('/data/')) && !page.includes(p.split('/').slice(0, p.startsWith('/data/') ? 3 : undefined).join('/'))) await c.delete(k); } }
async function trim(c) { const k = await c.keys(); for (let i = 0; i < k.length - MOST; i++) await c.delete(k[i]); }

self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (q.url.startsWith(CDN)) {
    e.respondWith((async () => {
      const c = await caches.open(ART), had = await c.match(q.url); if (had) return had;
      const r = await fetch(q);
      // A picture from another site says nothing about itself, so only what the page could show is kept.
      if (r.ok || r.type === 'opaque') e.waitUntil(c.put(q.url, r.clone()).then(() => trim(c)).catch(() => {}));
      return r;
    })());
    return;
  }
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  if (q.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(APP);
      try {
        const r = await fetch(q);
        if (r.ok && (r.headers.get('content-type') || '').includes('text/html') && u.pathname === '/') { const k = r.clone(); e.waitUntil((async () => { const page = await k.clone().text(); await c.put('/', k); await tidy(c, page); })().catch(() => {})); }
        return r;
      } catch (x) { const had = await c.match('/'); if (had) return had; throw x; }
    })());
    return;
  }
  const pic = u.pathname.startsWith('/pic/') || u.pathname.startsWith('/voice/');
  if (pic || fixed(u.pathname)) e.respondWith((async () => { const c = await caches.open(pic ? PIC : APP), had = await c.match(q.url); if (had) return had; const r = await fetch(q); if (r.ok) e.waitUntil(c.put(q.url, r.clone()).catch(() => {})); return r; })());
});
