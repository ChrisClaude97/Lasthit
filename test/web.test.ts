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
  const { url } = await site(), page = await fetch(`${url}/`), api = await fetch(`${url}/api/state`), other = await fetch(`${url}/anything`);
  assert.match(await page.text(), /<title>LastHit<\/title>/); assert.equal(other.status, 200); assert.equal((await api.json()).signups, true);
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
  assert.match(await (await fetch(`${url}/g/999999`)).text(), /<title>LastHit<\/title>/);
});
test('the .build file downloads only for guides that have a build', async () => {
  const { url, call, ana, later } = await site(), tal = [0, 1, null, null], items = { start: ['tango'], early: [], core: ['blink'], late: [] };
  const a = await call('POST', '/api/guides', ana.token, guide({ build: { order: 'QEWQEWQEQ', tal, items } })); assert.equal(a.status, 200, JSON.stringify(a.body));
  const r = await fetch(`${url}/g/${a.body.id}.build`), text = await r.text();
  assert.equal(r.status, 200); assert.match(r.headers.get('content-disposition') ?? '', /^attachment; filename="invoker_\d+\.build"$/); assert.match(text, /"guidedata"/); assert.match(text, /item_tango/); assert.equal((text.match(/\{/g) ?? []).length, (text.match(/\}/g) ?? []).length);
  later(86_400_000 * 4); const b = await call('POST', '/api/guides', ana.token, guide({ title: 'Otra guia de prueba', body: 'Un texto distinto que también pasa de cuarenta letras sin problema.' })); assert.equal(b.status, 200, JSON.stringify(b.body));
  assert.equal((await fetch(`${url}/g/${b.body.id}.build`)).status, 404); assert.equal((await fetch(`${url}/g/999.build`)).status, 404);
});
