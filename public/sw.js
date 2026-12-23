/* Lets the browser version of LastHit open without a connection: the app itself, its fonts and the pictures already seen.
   The numbers are kept by the app, not here. Nothing from /api/ is ever stored. */
const APP = 'lasthit-app-1', ART = 'lasthit-art-1', CDN = 'https://cdn.cloudflare.steamstatic.com/', MOST = 400;
const fixed = (p) => p.startsWith('/_expo/') || p.startsWith('/assets/') || p === '/favicon.ico';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(APP), r = await fetch('/', { cache: 'no-store' }); if (!r.ok) return;
    const page = await r.clone().text(); await c.put('/', r);
    await Promise.all([...page.matchAll(/(?:src|href)="(\/(?:_expo|assets)\/[^"]+)"/g)].map((m) => c.add(m[1]).catch(() => {})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('lasthit-') && k !== APP && k !== ART) await caches.delete(k);
  await self.clients.claim();
})()));
/** Old versions of the app's files go once the new page has been saved. */
async function tidy(c, page) { for (const k of await c.keys()) { const p = new URL(k.url).pathname; if (p.startsWith('/_expo/') && p.endsWith('.js') && !page.includes(p)) await c.delete(k); } }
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
  if (fixed(u.pathname)) e.respondWith((async () => { const c = await caches.open(APP), had = await c.match(q.url); if (had) return had; const r = await fetch(q); if (r.ok) e.waitUntil(c.put(q.url, r.clone()).catch(() => {})); return r; })());
});
