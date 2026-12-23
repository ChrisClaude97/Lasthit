/** The web side: the app itself, the share pages and the API, all on one address. */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { hash } from './auth';
import type { App } from './app';

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.css': 'text/css' };
const MAX = 64 * 1024;
export const html = (s: string) => s.replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self' https://raw.githubusercontent.com https://cdn.cloudflare.steamstatic.com; worker-src 'self'; img-src 'self' data: https://cdn.cloudflare.steamstatic.com https://i.ytimg.com https://*.ggpht.com https://*.googleusercontent.com https://*.jtvnw.net https://clips-media-assets2.twitch.tv https://*.tiktokcdn.com https://*.tiktokcdn-us.com https://*.tiktokcdn-eu.com; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

const read = (q: IncomingMessage) => new Promise<any>((ok, no) => {
  let size = 0; const parts: Buffer[] = [];
  q.on('data', (d: Buffer) => { size += d.length; if (size > MAX) { no(new Error('big')); q.destroy(); } else parts.push(d); });
  q.on('error', no); q.on('end', () => { try { const s = Buffer.concat(parts).toString('utf8'); const v = s ? JSON.parse(s) : {}; ok(v && typeof v === 'object' ? v : {}); } catch { no(new Error('json')); } });
});
/** What chat apps show when somebody shares a guide. */
export interface Share { title: string; about: string; image: string | null }
const head = (page: string, s: Share, url: string) => page.replace(/<title>.*?<\/title>/s, '').replace('</head>', `<title>${html(s.title)}</title><meta name="description" content="${html(s.about)}"><meta property="og:type" content="article"><meta property="og:site_name" content="LastHit"><meta property="og:title" content="${html(s.title)}"><meta property="og:description" content="${html(s.about)}"><meta property="og:url" content="${html(url)}">${s.image ? `<meta property="og:image" content="${html(s.image)}"><meta name="twitter:card" content="summary_large_image">` : ''}</head>`);

export interface WebOptions { app: App; dist: string; origin: string; ipHeader?: string; share: (path: string) => Promise<Share | null>; file: (id: number) => Promise<{ name: string; body: string } | null>; salt: string }
export function web(o: WebOptions) {
  const index = existsSync(join(o.dist, 'index.html')) ? readFileSync(join(o.dist, 'index.html'), 'utf8') : '<!doctype html><html><head><title>LastHit</title></head><body>LastHit</body></html>';
  const send = (r: ServerResponse, status: number, type: string, body: string, more: Record<string, string> = {}) => { r.writeHead(status, { 'content-type': type, 'cache-control': 'no-store', ...more }); r.end(body); };
  return createServer(async (q, r) => {
    r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('referrer-policy', 'strict-origin-when-cross-origin'); r.setHeader('content-security-policy', CSP);
    if (o.origin.startsWith('https:')) r.setHeader('strict-transport-security', 'max-age=31536000');
    try {
      const url = new URL(q.url ?? '/', 'http://x'), path = url.pathname;
      if (path === '/healthz') { await o.app.db.q('select 1'); return send(r, 200, 'text/plain', 'ok'); }
      if (path.startsWith('/api/')) {
        r.setHeader('access-control-allow-origin', '*');
        if (q.method === 'OPTIONS') { r.writeHead(204, { 'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' }); return r.end(); }
        const ip = (o.ipHeader && String(q.headers[o.ipHeader] ?? '').split(',')[0].trim()) || q.socket.remoteAddress || '';
        // The address itself is never stored, only a mark that changes every day.
        const who = hash(`${ip}|${o.app.today()}|${o.salt}`).slice(0, 24);
        let body = {}; if (q.method !== 'GET') { try { body = await read(q); } catch (e) { return send(r, (e as Error).message === 'big' ? 413 : 400, 'application/json', '{"error":"body"}'); } }
        const a = await o.app.handle({ method: q.method ?? 'GET', path, query: Object.fromEntries(url.searchParams), token: /^Bearer ([\w-]{20,100})$/.exec(q.headers.authorization ?? '')?.[1], who, body });
        return send(r, a.status, 'application/json', JSON.stringify(a.body));
      }
      if (q.method !== 'GET' && q.method !== 'HEAD') return send(r, 405, 'text/plain', '');
      const file = join(o.dist, normalize(decodeURIComponent(path)));
      if (extname(path) && file.startsWith(o.dist) && existsSync(file) && statSync(file).isFile()) {
        r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': path.startsWith('/_expo/') || path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache' });
        return void createReadStream(file).pipe(r);
      }
      const build = /^\/g\/(\d{1,9})\.build$/.exec(path), f = build && (await o.file(Number(build[1])));
      if (f) return send(r, 200, 'text/plain; charset=utf-8', f.body, { 'content-disposition': `attachment; filename="${f.name}"` });
      if (extname(path)) return send(r, 404, 'text/plain', '');
      const s = await o.share(path);
      send(r, 200, TYPES['.html'], s ? head(index, s, o.origin + path) : index);
    } catch (e) { console.error('web:', e); if (!r.headersSent) send(r, 500, 'application/json', '{"error":"server"}'); else r.end(); }
  });
}
