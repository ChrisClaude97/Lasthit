/** The web side: the app itself, the share pages and the API, all on one address. */
import { createReadStream, existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { gzipSync } from 'node:zlib';
import { hash } from './auth';
import { STAY, type App, type Request } from './app';
import { visitor } from './ip';
import { only } from './share';
import { askedIn } from '../src/language';
import type { Lang } from '../src/types';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
const MAX = 64 * 1024;
export const html = (s: string) => s.replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
/** The hash is the one line of public/index.html that sets the chosen colors before anything is drawn: a test checks they match. */
const CSP = "default-src 'none'; script-src 'self' 'sha256-SGXlEMDdJ5Kljf27EH/ybHOHN77jQZCIdpXSvJR5/6Q='; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self' https://api.opendota.com https://raw.githubusercontent.com https://cdn.cloudflare.steamstatic.com; worker-src 'self'; img-src 'self' data: https://cdn.cloudflare.steamstatic.com https://i.ytimg.com https://*.ggpht.com https://*.googleusercontent.com https://*.jtvnw.net https://clips-media-assets2.twitch.tv https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://*.tiktokcdn-eu.com; frame-src https://www.tiktok.com; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const read = (q: IncomingMessage) => new Promise<any>((ok, no) => {
  let size = 0; const parts: Buffer[] = [];
  q.on('data', (d: Buffer) => { size += d.length; if (size > MAX) { no(new Error('big')); q.destroy(); } else parts.push(d); });
  q.on('error', no); q.on('end', () => { try { const s = Buffer.concat(parts).toString('utf8'); const v = s ? JSON.parse(s) : {}; ok(v && typeof v === 'object' ? v : {}); } catch { no(new Error('json')); } });
});
/** What chat apps show when somebody shares a guide. */
export interface Share { title: string; about: string; image: string | null; /** The first pictures the page shows, from our own address: the browser asks for them at once instead of waiting for the program. */ first?: string[]; /** There is nothing at this address: the page says so, and the answer too. */ gone?: boolean }
const HOME: Share = { title: 'LastHit', about: 'Guía de Dota 2 gratis y no oficial, con datos reales. / Free, unofficial Dota 2 guide with real data.', image: '/share.png' };
const head = (page: string, s: Share, url: string) => page.replace(/<title>.*?<\/title>/s, '').replace('</head>', `<title>${html(s.title)}</title><meta name="description" content="${html(s.about)}"><meta property="og:type" content="article"><meta property="og:site_name" content="LastHit"><meta property="og:title" content="${html(s.title)}"><meta property="og:description" content="${html(s.about)}"><meta property="og:url" content="${html(url)}">${s.image ? `<meta property="og:image" content="${html(new URL(s.image, url).href)}"><meta name="twitter:card" content="summary_large_image">` : ''}${(s.first ?? []).map((p) => `<link rel="preload" as="image" type="image/webp" href="${html(p)}">`).join('')}</head>`);

export interface WebOptions { app: App; dist: string; origin: string; /** The site has its own domain: pages asked for at any other address go there. */ moved?: boolean; /** Only for tests: a header that says who asks. */ ipHeader?: string; share: (path: string, lang?: Lang | null) => Promise<Share | null>; file: (id: number) => Promise<{ name: string; body: string } | null>; salt: string; /** Somebody coming back from Steam's sign-in page. */ steam?: (query: URLSearchParams, token?: string) => Promise<string> }
export function web(o: WebOptions) {
  const index = existsSync(join(o.dist, 'index.html')) ? readFileSync(join(o.dist, 'index.html'), 'utf8') : '<!doctype html><html><head><title>LastHit</title></head><body>LastHit</body></html>';
  /** Picking a hero needs the games of every pair of heroes. The browser asks for them with the program, not after it. */
  const pairs = /\/data\/pairs-[\w-]+\.json/.exec(index)?.[0], ahead = (path: string, page: string) => (pairs && /^\/draft\/?$/.test(path) ? page.replace('</head>', `<link rel="preload" href="${pairs}" as="fetch" crossorigin="anonymous"></head>`) : page);
  const send = (r: ServerResponse, status: number, type: string, body: string, more: Record<string, string> = {}) => { r.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', ...more }); r.end(body); };
  /** Browsers stay signed in with a cookie that no script can read. The installed app keeps its own key. */
  const COOKIE = o.origin.startsWith('https:') ? '__Host-lh' : 'lh', cookie = (v: string, days: number) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${days * 86_400}${o.origin.startsWith('https:') ? '; Secure' : ''}`;
  const session = (q: IncomingMessage) => new RegExp(`(?:^|; )${COOKIE}=([\\w-]{20,100})(?:;|$)`).exec(q.headers.cookie ?? '')?.[1];
  /** A file of the website, or nothing. What it really points to has to be inside the folder: no "..", no links that lead out, no neighbour folder with a similar name. */
  const root = existsSync(o.dist) ? realpathSync(o.dist) + sep : null;
  const inside = (path: string) => { try { if (!root) return null; const f = realpathSync(join(root, normalize(decodeURIComponent(path)))); return f.startsWith(root) && statSync(f).isFile() ? f : null; } catch { return null; } };
  const zipped = new Map<string, Buffer>(), home = new URL(o.origin).host;
  // A visitor that sends its question a drop at a time is let go.
  return createServer({ requestTimeout: 30_000, headersTimeout: 15_000 }, async (q, r) => {
    r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('referrer-policy', 'strict-origin-when-cross-origin'); r.setHeader('content-security-policy', CSP);
    if (o.origin.startsWith('https:')) r.setHeader('strict-transport-security', 'max-age=31536000');
    try {
      const url = new URL(q.url ?? '/', 'http://x'), path = url.pathname;
      // Render asks this every few seconds. It must not touch the database, or the free one would never sleep.
      if (path === '/healthz') return send(r, 200, 'text/plain', 'ok');
      if (path.startsWith('/api/')) {
        r.setHeader('access-control-allow-origin', '*');
        if (q.method === 'OPTIONS') { r.writeHead(204, { 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' }); return r.end(); }
        const ip = (o.ipHeader && String(q.headers[o.ipHeader] ?? '')) || visitor(q.headers, q.socket.remoteAddress);
        // The address itself is never stored, only a mark that changes every day.
        const who = hash(`${ip}|${o.app.today()}|${o.salt}`).slice(0, 24);
        let body = {}; if (q.method !== 'GET') { try { body = await read(q); } catch (e) { return send(r, (e as Error).message === 'big' ? 413 : 400, 'application/json', '{"error":"body"}'); } }
        // The cookie only counts for our own pages: another site can't act in somebody's name.
        let ours = false; try { ours = new URL(q.headers.origin ?? '').host === q.headers.host; } catch { /* No page behind it. */ }
        const kept = q.method === 'GET' || ours ? session(q) : undefined, bearer = /^Bearer ([\w.-]{20,5000})$/.exec(q.headers.authorization ?? '')?.[1];
        const ask: Request = { method: q.method ?? 'GET', path, query: Object.fromEntries(url.searchParams), token: bearer ?? kept, who, body }, a = await o.app.handle(ask), out = a.body as { token?: string };
        if (ours && a.status === 200 && out.token) { r.setHeader('set-cookie', cookie(out.token, STAY)); delete out.token; }
        else if (kept && !bearer && a.status === 200 && (path === '/api/logout' || path === '/api/me/delete')) r.setHeader('set-cookie', cookie('', 0));
        else if (kept && !bearer && ask.renewed) r.setHeader('set-cookie', cookie(kept, STAY));
        return send(r, a.status, 'application/json', JSON.stringify(a.body));
      }
      if (q.method !== 'GET' && q.method !== 'HEAD') return send(r, 405, 'text/plain', '');
      if (path === '/steam/back' && o.steam) {
        const how = q.method === 'GET' ? await o.steam(url.searchParams, session(q)).catch((e) => { console.error('steam:', e.message); return 'fail'; }) : 'fail';
        r.writeHead(302, { location: `${o.origin}/summary?steam=${how}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); return void r.end();
      }
      const file = extname(path) ? inside(path) : null;
      if (file) {
        const head = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': /^\/(_expo|assets|data|voice)\//.test(path) ? 'public, max-age=31536000, immutable' : path.startsWith('/pic/') ? 'public, max-age=2592000' : 'no-cache' };
        if (/\.(js|css|json|svg|webmanifest|ttf)$/.test(file)) {
          r.setHeader('vary', 'accept-encoding');
          const takes = String(q.headers['accept-encoding'] ?? '');
          if (/\bbr\b/.test(takes) && existsSync(`${file}.br`)) { r.writeHead(200, { ...head, 'content-encoding': 'br', 'content-length': String(statSync(`${file}.br`).size) }); return void (q.method === 'HEAD' ? r.end() : createReadStream(`${file}.br`).pipe(r)); }
          if (/\bgzip\b/.test(takes)) { let z = zipped.get(file); if (!z) zipped.set(file, z = gzipSync(readFileSync(file))); r.writeHead(200, { ...head, 'content-encoding': 'gzip', 'content-length': String(z.length) }); return void r.end(q.method === 'HEAD' ? undefined : z); }
        }
        r.writeHead(200, head); return void createReadStream(file).pipe(r);
      }
      const build = /^\/g\/(\d{1,9})\.build$/.exec(path), f = build && (await o.file(Number(build[1])));
      if (f) return send(r, 200, 'text/plain; charset=utf-8', f.body, { 'content-disposition': `attachment; filename="${f.name}"` });
      // A platform's picture whose address runs out: this one always leads to a good one.
      const pic = /^\/t\/(\d{1,9})\/([0-3])$/.exec(path);
      if (pic) { const to = await o.app.thumb(Number(pic[1]), Number(pic[2])).catch(() => null); if (!to) return send(r, 404, 'text/plain', ''); r.writeHead(302, { location: to, 'cache-control': 'public, max-age=3600' }); return void r.end(); }
      if (extname(path) && !/^\/[ui]\/[^/]+$/.test(path)) return send(r, 404, 'text/plain', '');
      // An old address keeps the person's place. Only whole pages move: the files and the API still answer there, so nothing already open breaks. Not a permanent redirect, so browsers never remember it.
      if (o.moved && q.headers.host !== home && (q.headers['sec-fetch-mode'] ?? 'navigate') === 'navigate') { r.writeHead(302, { location: o.origin + path.replace(/^\/+/, '/') + url.search, 'cache-control': 'no-store' }); return void r.end(); }
      // A shared link says its language: the preview, the page and its title come in that one from the first moment.
      const lang = askedIn(url.search), s = (await o.share(path, lang)) ?? { ...HOME, about: only(HOME.about, lang) };
      send(r, s.gone ? 404 : 200, TYPES['.html'], head(ahead(path, lang === 'en' ? index.replace('<html lang="es"', '<html lang="en"') : index), s, o.origin + path + (lang ? `?lang=${lang}` : '')));
    } catch (e) { console.error('web:', e); if (!r.headersSent) send(r, 500, 'application/json', '{"error":"server"}'); else r.end(); }
  });
}
