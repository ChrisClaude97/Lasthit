import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { addressOf, atTheDoor, pageOf, sectionOf, type Page } from '../src/nav';
import { facts } from './server';

const png = (f: string) => { const b = readFileSync(`public/${f}`); assert.equal(b.toString('latin1', 1, 4), 'PNG'); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
test('the website can be installed: manifest, icons of the right size, and nothing the security rules would block', () => {
  const m = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')), page = readFileSync('public/index.html', 'utf8'); assert.deepEqual([m.name, m.short_name, m.display, m.start_url, m.scope], ['LastHit', 'LastHit', 'standalone', '/', '/']);
  for (const i of m.icons) assert.deepEqual(png(i.src), i.sizes.split('x').map(Number)); assert.ok(['192x192', '512x512'].every((s) => m.icons.some((i: any) => i.sizes === s && i.purpose === 'any'))); assert.ok(m.icons.some((i: any) => i.purpose === 'maskable'));
  assert.deepEqual(png('apple-touch-icon.png'), [180, 180]); assert.deepEqual(png('share.png'), [1200, 630]); assert.match(page, /rel="manifest" href="\/manifest.webmanifest"/); assert.match(page, /rel="apple-touch-icon"/); assert.match(page, /viewport-fit=cover/); assert.ok(!/<script/.test(page));
});
test('the service worker shows what arrives and opens only our own pages', async () => {
  const on: Record<string, (e: any) => void> = {}, shown: any[] = [], opened: string[] = [], said: any[] = []; let windows: any[] = [];
  const self = { location: { origin: 'https://lasthit.example' }, addEventListener: (k: string, f: any) => { on[k] = f; }, registration: { showNotification: async (t: string, o: any) => { shown.push([t, o]); } }, clients: { matchAll: async () => windows, openWindow: async (u: string) => { opened.push(u); } } };
  new Function('self', readFileSync('public/sw.js', 'utf8'))(self); const fire = async (k: string, e: any) => { let p: any; on[k]({ ...e, waitUntil: (x: any) => { p = x; } }); await p; };
  await fire('push', { data: { json: () => ({ title: 'T', body: 'B', url: '/g/7', tag: 'x' }) } }); await fire('push', { data: null }); assert.deepEqual([shown[0][0], shown[0][1].body, shown[0][1].data.url, shown[1][0]], ['T', 'B', '/g/7', 'LastHit']); let closed = 0; const tap = (url: string) => fire('notificationclick', { notification: { close: () => { closed++; }, data: { url } } });
  await tap('/g/7'); await tap('https://evil.example/x'); assert.deepEqual(opened, ['https://lasthit.example/g/7']); windows = [{ postMessage: (m: any) => said.push(m), focus: async () => {} }]; await tap('/patch'); assert.deepEqual(said, [{ lh: 'open', url: '/patch' }]); assert.equal(opened.length, 1); assert.equal(closed, 3);
});
test('two heroes side by side have an address, and the menu lights the section of the page', () => {
  const h = facts.heroes, id = (k: string) => h.find((x) => x.key === k)!.id, a = id('invoker'), b = id('pudge');
  for (const p of [{ k: 'compare', a, b }, { k: 'compare', a }] as Page[]) { const url = addressOf(p, h); assert.deepEqual(pageOf(url, h), p); assert.deepEqual(pageOf(`https://lasthit.example${url}/?x=1`, h), p); }
  assert.equal(addressOf({ k: 'compare', a, b }, h), '/compare/invoker/pudge'); assert.deepEqual(pageOf('/compare/invoker/invoker', h), { k: 'compare', a }); assert.deepEqual(pageOf('/compare/invoker/nobody', h), { k: 'compare', a }); assert.equal(pageOf('/compare/nobody/pudge', h), null); assert.equal(pageOf('/compare', h), null);
  assert.deepEqual([{ k: 'hero', id: a }, { k: 'compare', a }, { k: 'guide', id: 1 }, { k: 'write' }, { k: 'user', name: 'x' }, { k: 'map' }, { k: 'patch' }, { k: 'settings' }, { k: 'account' }, { k: 'notices' }, { k: 'learn' }, { k: 'legal', doc: 'about' }, { k: 'invite' }, { k: 'news' }, { k: 'timers' }].map((p) => sectionOf(p as Page)), [1, 1, 2, 2, 2, 4, 5, 0, 0, 0, 0, 0, 0, 0, 0]);
});
test('every address opens its page, and every page knows its address', () => {
  const h = facts.heroes, inv = h.find((x) => x.key === 'invoker')!.id, all: [string, Page][] = [['/g/12', { k: 'guide', id: 12 }], ['/u/ana.b', { k: 'user', name: 'ana.b' }], ['/u/Ni%C3%B1o', { k: 'user', name: 'Niño' }], ['/i/Ana', { k: 'invited', name: 'Ana' }], ['/h/invoker', { k: 'hero', id: inv }], ['/patch', { k: 'patch' }], ['/patch/74', { k: 'patch', hero: 74 }], ['/privacy', { k: 'legal', doc: 'privacy' }], ['/timers', { k: 'timers' }], ['/settings', { k: 'settings' }], ['/account', { k: 'account' }], ['/install', { k: 'install' }], ['/verify', { k: 'verify' }], ['/reset', { k: 'reset' }]];
  for (const [url, p] of all) { assert.deepEqual(pageOf(url, h), p, url); assert.deepEqual(pageOf(`https://lasthit.example${url}/?x=1`, h), p); assert.deepEqual(pageOf(`lasthit:/${url}`, h), p); assert.equal(addressOf(p, h), url); }
  for (const x of h) assert.deepEqual(pageOf(addressOf({ k: 'hero', id: x.id }, h), h), { k: 'hero', id: x.id });
  assert.deepEqual(pageOf('https://lasthit.example/verify#token=abc-_9', h), { k: 'verify', token: 'abc-_9' }); assert.equal(addressOf({ k: 'reset', token: 'secret' }, h), '/reset'); for (const x of ['/', '', null, '/g/x', '/h/nobody', '/u/%E0%A4', 'https://lasthit.example', '/other']) assert.equal(pageOf(x, h), null, String(x));
});
test('with nobody signed in LastHit opens on the sign-in, and a slow server never looks like a closed session', () => {
  const at = (inside: boolean, door: 'in' | 'guest' | undefined, server: 'wait' | 'ok' | 'fail') => atTheDoor({ inside, door, server });
  for (const server of ['wait', 'ok', 'fail'] as const) { assert.equal(at(false, undefined, server), true, `new here, ${server}`); assert.equal(at(false, 'guest', server), false, `chose no account, ${server}`); for (const d of ['in', 'guest', undefined] as const) assert.equal(at(true, d, server), false, 'signed in'); }
  assert.equal(at(false, 'in', 'wait'), false); assert.equal(at(false, 'in', 'fail'), false); assert.equal(at(false, 'in', 'ok'), true, 'their session is over');
});
