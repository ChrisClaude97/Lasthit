import { get } from 'node:http';
import { brotliCompressSync } from 'node:zlib';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join as at } from 'node:path';
import { after, test } from 'node:test';
import { files, shares } from '../server/share';
import { web } from '../server/web';
import { facts, guide, start } from './server';

const dist = mkdtempSync(at(tmpdir(), 'lasthit-')); writeFileSync(at(dist, 'index.html'), '<!DOCTYPE html><html><head><title>LastHit</title></head><body></body></html>'); writeFileSync(at(dist, 'app.js'), 'let x;');
const ORIGIN = 'https://lasthit.example';
const open: { close: () => void }[] = []; after(() => open.forEach((s) => s.close()));
async function site() {
  const s = await start(), server = web({ app: s.app, dist, origin: ORIGIN, share: shares(s.app, () => facts), file: files(s.app, () => facts, ORIGIN), salt: 'x', ipHeader: 'x-real' });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok)); open.push(server);
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`, ana = await s.join('AnaPrueba');
  return { ...s, url, ana };
}
test('the web server gives the app, the API and safe headers', async () => {
  const { url } = await site(), page = await fetch(`${url}/`), api = await fetch(`${url}/api/state`), other = await fetch(`${url}/anything`), deep = await fetch(`${url}/h/invoker/map`);
  assert.match(await page.text(), /<title>LastHit<\/title>/); assert.deepEqual([other.status, deep.status], [404, 200]); assert.match(await other.text(), /No encontrado/); assert.equal((await api.json()).signups, true);
  for (const h of ['content-security-policy', 'x-content-type-options', 'strict-transport-security', 'referrer-policy']) assert.ok(page.headers.get(h), h);
  assert.equal((await fetch(`${url}/healthz`)).status, 200); assert.equal((await fetch(`${url}/missing.js`)).status, 404); assert.equal((await fetch(`${url}/`, { method: 'POST' })).status, 405);
  for (const bad of ['/..%2f..%2fpackage.json', '/%2e%2e/%2e%2e/etc/passwd.txt']) { const r = await fetch(url + bad); assert.ok(r.status === 404 || !/"dependencies"|root:/.test(await r.text()), bad); }
});
test('a body that is too big or is not JSON is refused', async () => {
  const { url } = await site(), send = (body: string) => fetch(`${url}/api/login`, { method: 'POST', body }).then((r) => r.status).catch(() => 413);
  assert.equal(await send('{'), 400); assert.equal(await send(JSON.stringify({ name: 'x'.repeat(70_000) })), 413); assert.equal(await send('null'), 403);
});
test('a shared guide shows its title and cannot inject code', async () => {
  const { url, call, ana } = await site(), g = await call('POST', '/api/guides', ana.token, guide({ title: 'Invoker <b>"rapido"</b> & facil' }));
  assert.equal(g.status, 200, JSON.stringify(g.body));
  const page = await (await fetch(`${url}/g/${g.body.id}`)).text();
  assert.match(page, /og:title/); assert.ok(!page.includes('<b>')); assert.match(page, /AnaPrueba/); assert.match(page, new RegExp(`${ORIGIN}/g/${g.body.id}`));
  assert.match(await (await fetch(`${url}/u/AnaPrueba`)).text(), /AnaPrueba \| LastHit/);
  // An address with nothing behind it says so, with 404 and with our page, that opens and offers the way back.
  for (const p of ['/g/999999', '/u/nobody_here', '/h/notahero', '/creators/notahero']) { const r = await fetch(url + p), x = await r.text(); assert.equal(r.status, 404, p); assert.match(x, /<title>No encontrado \/ Not found \| LastHit<\/title>/, p); assert.match(x, /<\/body>/, p); }
  for (const p of ['/', '/heroes', '/h/axe', '/h/axe/situational', '/creators', '/draft', '/map?ward=1', '/data', '/learn', '/learn/words', '/privacy', '/write']) assert.equal((await fetch(url + p)).status, 200, p);
});
test('a link that says its language gives the page, its title and its preview in that one', async () => {
  const { url } = await site(), get = async (p: string) => (await fetch(url + p)).text();
  const en = await get('/h/axe/counters?lang=en'), es = await get('/h/axe/counters?lang=es'), none = await get('/h/axe/counters');
  assert.match(en, /<title>Axe: Counters \| LastHit<\/title>/); assert.match(en, /Dota 2 guide with real data/); assert.doesNotMatch(en, /Guía de Dota 2 con datos/); assert.ok(en.includes(`${ORIGIN}/h/axe/counters?lang=en`));
  assert.match(es, /<title>Axe: Rivales \| LastHit<\/title>/); assert.match(es, /Guía de Dota 2 con datos reales/); assert.doesNotMatch(es, /Dota 2 guide with/);
  assert.match(none, /Guía de Dota 2 con datos reales[^"]* \/ Dota 2 guide with real data/);
  assert.match(await get('/map?lang=en'), /<title>Map \| LastHit<\/title>/); assert.match(await get('/nothing-here?lang=en'), /<title>Not found \| LastHit<\/title>/);
});
test('the .build file downloads only for guides that have a build', async () => {
  const { url, call, ana, later } = await site(), tal = [0, 1, null, null], items = { start: ['tango'], early: [], core: ['blink'], late: [] };
  const a = await call('POST', '/api/guides', ana.token, guide({ build: { order: 'QEWQEWQEQ', tal, items } })); assert.equal(a.status, 200, JSON.stringify(a.body));
  const r = await fetch(`${url}/g/${a.body.id}.build`), text = await r.text();
  assert.equal(r.status, 200); assert.match(r.headers.get('content-disposition') ?? '', /^attachment; filename="invoker_\d+\.build"$/); assert.match(text, /"guidedata"/); assert.match(text, /item_tango/); assert.equal((text.match(/\{/g) ?? []).length, (text.match(/\}/g) ?? []).length);
  // An edit keeps the name of the file, so a new copy replaces the old one in the game's folder instead of leaving two.
  later(3_600_000); assert.equal((await call('PUT', `/api/guides/${a.body.id}`, ana.token, guide({ title: 'Titulo cambiado de la guia', build: { order: 'QEWQEWQEQ', tal, items } }))).status, 200);
  const r2 = await fetch(`${url}/g/${a.body.id}.build`), text2 = await r2.text(); assert.equal(r2.headers.get('content-disposition'), r.headers.get('content-disposition')); assert.match(text2, /Titulo cambiado de la guia/); assert.notEqual(/TimeUpdated.*/.exec(text2)![0], /TimeUpdated.*/.exec(text)![0]);
  later(86_400_000 * 4); const b = await call('POST', '/api/guides', ana.token, guide({ title: 'Otra guia de prueba', body: 'Un texto distinto que también pasa de cuarenta letras sin problema.' })); assert.equal(b.status, 200, JSON.stringify(b.body));
  assert.equal((await fetch(`${url}/g/${b.body.id}.build`)).status, 404); assert.equal((await fetch(`${url}/g/999.build`)).status, 404);
});
test('a browser stays signed in with a cookie no script can read, and other sites can\'t use it', async () => {
  const { url, form, code } = await site(), f = form('Beto_Test'), send = (path: string, body: unknown, more: Record<string, string> = { origin: url }, method = 'POST') => fetch(`${url}${path}`, { method, headers: { 'content-type': 'application/json', ...more }, body: JSON.stringify(body) });
  await send('/api/signup', f); const r = await send('/api/verify', { email: f.email, password: f.password, code: code(f.email) }), set = r.headers.get('set-cookie') ?? '', body: any = await r.json();
  assert.match(set, /^__Host-lh=[\w-]{43}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=5184000; Secure$/); assert.equal(body.token, undefined); assert.equal(body.me.name, 'Beto_Test'); const cookie = set.split(';')[0], me = async (h: Record<string, string>) => ((await (await fetch(`${url}/api/state`, { headers: h })).json()) as any).me?.name;
  assert.equal(await me({ cookie }), 'Beto_Test'); assert.equal((await send('/api/me', { bio: 'hola' }, { cookie, origin: 'https://evil.example' }, 'PATCH')).status, 401); assert.equal((await send('/api/me', { bio: 'hola' }, { cookie }, 'PATCH')).status, 401); assert.equal((await send('/api/me', { bio: 'hola' }, { cookie, origin: url }, 'PATCH')).status, 200);
  // The installed app has no page behind it: it gets its key and keeps it itself.
  const app: any = await (await send('/api/login', { email: f.email, password: f.password }, {})).json(); assert.equal(await me({ authorization: `Bearer ${app.token}` }), 'Beto_Test');
  const out = await send('/api/logout', {}, { cookie, origin: url }); assert.match(out.headers.get('set-cookie') ?? '', /^__Host-lh=; .*Max-Age=0/); assert.equal(await me({ cookie }), undefined);
});
test('the health check never touches the database, scripts travel compressed, and names with a dot have a page', async () => {
  const { url, app, join } = await site(); await join('ana.b'); assert.match(await (await fetch(`${url}/u/ana.b`)).text(), /ana\.b \| LastHit/); assert.match(await (await fetch(`${url}/compare/invoker/pudge`)).text(), /Invoker \/ Pudge \| LastHit/); assert.equal((await fetch(`${url}/compare/nobody/pudge`)).status, 404); assert.match(await (await fetch(`${url}/h/invoker`)).text(), /<title>Invoker \| LastHit<\/title>/); assert.equal((await fetch(`${url}/h/nobody`)).status, 404);
  const js = await fetch(`${url}/app.js`, { headers: { 'accept-encoding': 'gzip' } }); assert.equal(js.headers.get('content-encoding'), 'gzip'); assert.equal(await js.text(), 'let x;');
  writeFileSync(at(dist, 'app.js.br'), brotliCompressSync('let x;')); const small = await fetch(`${url}/app.js`, { headers: { 'accept-encoding': 'gzip, br' } }); assert.equal(small.headers.get('content-encoding'), 'br'); assert.equal(await small.text(), 'let x;'); assert.equal((await fetch(`${url}/app.js`, { headers: { 'accept-encoding': 'identity' } })).headers.get('content-encoding'), null);
  app.db.q = async () => { throw new Error('asleep'); }; assert.equal((await fetch(`${url}/healthz`)).status, 200); assert.equal((await fetch(`${url}/`)).status, 200);
});
test('TikTok pictures go through our address, which asks again when theirs runs out', async () => {
  const { url, call, ana, later, asked, db } = await site(); later(86_400_000 * 4); const g = (await call('POST', '/api/guides', ana.token, guide({ videos: ['https://www.tiktok.com/@test/video/7234567890123456789'] }))).body, x = (await call('GET', `/api/guides/${g.id}`)).body, go = () => fetch(url + x.videos[0].thumb, { redirect: 'manual' }), n = () => asked.filter((u) => u.includes('tiktok.com/oembed')).length;
  assert.equal(x.videos[0].thumb, `/t/${g.id}/0?v=7234567890123456789`); const a = await go(); assert.equal(a.status, 302); assert.equal(a.headers.get('location'), 'https://p16-sign.tiktokcdn-us.com/x.jpg'); assert.equal(n(), 1);
  later(13 * 3_600_000); await go(); await go(); assert.equal(n(), 2); assert.equal((await db.q('select videos from guides'))[0].videos[0].url, 'https://www.tiktok.com/@test/video/7234567890123456789'); assert.equal((await fetch(`${url}/t/${g.id}/3`)).status, 404); assert.match(await (await fetch(`${url}/g/${g.id}`)).text(), new RegExp(`og:image" content="${ORIGIN}/t/${g.id}/0`));
});
test('a video without a picture never leaves a broken one: TikTok uses its player, Twitch is asked again, sharing shows the hero', async () => {
  const { url, call, ana, later } = await site(); later(86_400_000 * 4); const g = (await call('POST', '/api/guides', ana.token, guide({ videos: ['https://www.tiktok.com/@test/video/7000000000000000001', 'https://www.twitch.tv/videos/123456789'] }))).body, x = (await call('GET', `/api/guides/${g.id}`)).body;
  assert.deepEqual(x.videos.map((v: any) => [v.p, v.thumb]), [['tiktok', null], ['twitch', null]]); assert.deepEqual(x.video, { p: 'tiktok', thumb: null });
  const page = await fetch(`${url}/g/${g.id}`); assert.match(await page.text(), /og:image" content="https:\/\/cdn\.cloudflare\.steamstatic\.com\/[^"]*invoker/); assert.match(page.headers.get('content-security-policy') ?? '', /frame-src https:\/\/www\.tiktok\.com;/);
  // With a picture further down the list, the card shows that one.
  const b = (await call('PUT', `/api/guides/${g.id}`, ana.token, guide({ videos: ['https://www.tiktok.com/@test/video/7000000000000000001', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'] }))); assert.equal(b.status, 200, JSON.stringify(b.body)); assert.equal((await call('GET', `/api/guides/${g.id}`)).body.video.p, 'youtube');
});
test('with an own domain, pages at the old address move there with their path, and accounts, files and the API keep answering', async () => {
  const s = await start(), server = web({ app: s.app, dist, origin: ORIGIN, moved: true, share: shares(s.app, () => facts), file: files(s.app, () => facts, ORIGIN), salt: 'x', ipHeader: 'x-real' });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok)); const go = (p: string, headers: Record<string, string> = {}) => new Promise<{ status: number; to: string }>((ok, no) => { get({ host: '127.0.0.1', port: (server.address() as any).port, path: p, headers }, (r) => { r.resume(); ok({ status: r.statusCode!, to: r.headers.location ?? '' }); }).on('error', no); });
  try {
    for (const p of ['/', '/h/invoker', '/g/12?x=1', '/verify', '/reset', '/i/AnaPrueba']) { const r = await go(p); assert.equal(r.status, 302, p); assert.equal(r.to, ORIGIN + p); }
    // Never out of our own site, whatever the address looks like.
    const sly = await go('//evil.example/x'); assert.equal(new URL(sly.to || ORIGIN).host, new URL(ORIGIN).host);
    for (const p of ['/healthz', '/app.js', '/api/state']) assert.equal((await go(p)).status, 200, p);
    assert.equal((await go('/', { 'sec-fetch-mode': 'cors' })).status, 200, 'the service worker still updates itself');
  } finally { server.close(); }
});
test('Selection asks for the games of every pair with the program, not after it, and no other page does', async () => {
  const other = mkdtempSync(at(tmpdir(), 'lasthit-')), FILE = '/data/pairs-0a1b2c.json'; writeFileSync(at(other, 'index.html'), `<!DOCTYPE html><html lang="es"><head><title>LastHit</title><meta name="lasthit-data" content="/data/core-1.json ${FILE}"></head><body></body></html>`);
  const s = await start(), server = web({ app: s.app, dist: other, origin: ORIGIN, share: shares(s.app, () => facts), file: files(s.app, () => facts, ORIGIN), salt: 'x', ipHeader: 'x-real' }); await new Promise<void>((ok) => server.listen(0, () => ok())); const url = `http://localhost:${(server.address() as AddressInfo).port}`, first = `<link rel="preload" href="${FILE}" as="fetch" crossorigin="anonymous">`;
  try { for (const [path, has] of [['/draft?foes=axe,pudge', true], ['/draft?lang=en', true], ['/', false], ['/h/axe', false], ['/heroes', false]] as const) { const page = await (await fetch(url + path)).text(); assert.equal(page.includes(first), has, path); assert.ok(page.includes('</head>')); } } finally { server.close(); }
});
