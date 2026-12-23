import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Busy, fits, seal } from '../server/auth';
import { AGE, FAST, LIMITS } from '../server/app';
import { json, text } from '../server/net';
import { createPush } from '../server/push';
import { visitor } from '../server/ip';
import { DAYS, guide, ids, ORIGIN, start, YT } from './server';

const err = (r: { status: number; body: any }) => `${r.status} ${r.body.error ?? 'ok'}`;
const idOf = async (s: { db: { q: (sql: string, a?: unknown[]) => Promise<any[]> } }, name: string): Promise<number> => (await s.db.q('select id from users where name = $1', [name]))[0].id;
/** An answer that never ends. */
const endless = () => { let sent = 0; const body = new ReadableStream({ pull(c) { sent += 65_536; c.enqueue(new Uint8Array(65_536).fill(97)); } }); return { r: new Response(body), sent: () => sent }; };

test('what other websites answer is read up to a limit, never whole', async () => {
  const a = endless(); await assert.rejects(json(a.r, 200_000), /too big/); assert.ok(a.sent() <= 400_000, `${a.sent()} bytes`);
  const b = endless(); assert.equal((await text(b.r, 100_000, true)).length, 100_000); assert.ok(b.sent() <= 300_000);
  await assert.rejects(json(new Response('{}', { headers: { 'content-length': '99999999' } })), /too big/);
  assert.deepEqual(await json(new Response('{"a":1}')), { a: 1 });
});
test('checking passwords: two at once, a short line, and then a clear answer instead of stopping for everybody', async () => {
  const good = await seal('a long password'), all = await Promise.allSettled(Array.from({ length: 40 }, () => fits('a long password', good)));
  const ok = all.filter((x) => x.status === 'fulfilled' && x.value).length, busy = all.filter((x) => x.status === 'rejected' && x.reason instanceof Busy).length;
  assert.deepEqual([ok, busy], [26, 14]); assert.equal(await fits('a long password', good), true, 'the line empties by itself');
});
test('sign-up: the limit is counted before the slow part of the password', async () => {
  const s = await start(); let slow = 0;
  for (let i = 0; i < 12; i++) { const t = performance.now(), r = await s.call('POST', '/api/signup', null, s.form(`Persona${i}`), 'one'); if (r.status === 429) { slow = Math.max(slow, performance.now() - t); } }
  assert.equal((await s.call('POST', '/api/signup', null, s.form('PersonaX'), 'one')).status, 429); assert.ok(slow > 0 && slow < 60, `${slow} ms`);
});
test('looking up links is limited, and nobody goes out for a guide that will be refused', async () => {
  const s = await start(), a = await s.join('Creador1'); s.later(AGE);
  for (let i = 0; i < LIMITS.guides; i++) assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ title: `Guía número ${i}`, body: `Texto de prueba número ${i} con más de cuarenta letras para que valga.`, videos: i ? [] : [YT] }))), '200 ok');
  const asked = s.asked.length; assert.ok(asked > 0);
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ title: 'Una más', body: 'Otro texto de prueba con más de cuarenta letras para que valga.', videos: [YT] }))), '429 limitGuides');
  assert.equal(s.asked.length, asked, 'the limit is reached: no question to YouTube');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ title: 'Guía número 1', videos: [YT] }))), '409 twice'); assert.equal(s.asked.length, asked);
  assert.equal((await s.db.q('update limits set n = $2 where key = $1 returning n', [`links:${await idOf(s, 'Creador1')}`, LIMITS.links])).length, 1);
  const g = (await s.call('GET', '/api/mine', a.token)).body.list[0].id;
  assert.equal(err(await s.call('PUT', `/api/guides/${g}`, a.token, guide({ videos: ['https://youtu.be/9bZkp7q19f0'] }))), '429 limit'); assert.equal(s.asked.length, asked);
});
test('searching has a limit per visitor and minute; others are not touched', async () => {
  const s = await start(); let ok = 0; for (let i = 0; i < FAST.search + 5; i++) if ((await s.call('GET', '/api/search?q=axe', null, {}, 'one')).status === 200) ok++;
  assert.equal(ok, FAST.search); assert.equal((await s.call('GET', '/api/search?q=axe', null, {}, 'two')).status, 200);
  s.later(61_000); assert.equal((await s.call('GET', '/api/search?q=axe', null, {}, 'one')).status, 200);
});
test('the visitor is the last address outside: a made-up header changes nothing', () => {
  const real = visitor({ 'x-forwarded-for': '203.0.113.9' }, '10.0.0.1');
  for (const fake of ['1.2.3.4', '1.2.3.4, 5.6.7.8', '127.0.0.1', 'x']) assert.equal(visitor({ 'x-forwarded-for': `${fake}, 203.0.113.9`, 'cf-connecting-ip': '9.9.9.9' }, '10.0.0.1'), real, fake);
});
test('a device can only be changed or turned off by itself or by its own account', async () => {
  const s = await start(); createPush({ app: s.app, origin: ORIGIN, heroes: () => [], news: () => ({ latest: '7.42a', notes: null }), get: (async () => new Response('{}')) as unknown as typeof fetch });
  const token = 'ExponentPushToken[somebody]', a = await s.join('Creador1'), b = await s.join('Creador2'), put = (who: string | null, more = {}) => s.call('PUT', '/api/push', who, { token, lang: 'es', tz: 'UTC', fav: [], patch: true, creators: false, mine: false, ...more });
  const first = await put(a.token), secret = first.body.secret; assert.equal(first.status, 200); assert.ok(secret.length > 30);
  assert.ok(!JSON.stringify(await s.db.q('select secret from devices')).includes(secret), 'only its print is kept');
  assert.equal(err(await put(b.token, { patch: false })), '403 device'); assert.equal(err(await put(null, { secret: 'x' })), '403 device'); assert.equal(err(await s.call('DELETE', '/api/push', b.token, { token })), '403 device'); assert.equal(err(await s.call('DELETE', '/api/push', null, { token })), '403 device');
  assert.deepEqual(await s.db.q('select patch, user_id from devices'), [{ patch: true, user_id: await idOf(s, 'Creador1') }]);
  assert.deepEqual([(await put(null, { secret, patch: false })).status, (await s.db.q('select patch from devices'))[0].patch], [200, false]);
  assert.equal((await put(a.token, { secret })).status, 200); const again = await put(a.token); assert.equal(again.status, 200); assert.ok(again.body.secret && again.body.secret !== secret, 'its own account gets a new key');
  assert.equal(err(await put(null, { secret })), '403 device'); assert.equal((await s.call('DELETE', '/api/push', null, { token, secret: again.body.secret })).status, 200); assert.equal((await s.db.q('select 1 from devices')).length, 0);
});
test('a channel nobody checked says so, and its picture stays private until LastHit checks it', async () => {
  const s = await start(), boss = await s.join('Jefe', { boss: true }), a = await s.join('Creador1'), b = await s.join('Creador2'); s.later(AGE); const n = await idOf(s, 'Creador1');
  const mine = (await s.call('PATCH', '/api/me', a.token, { channels: ['youtube.com/@famous'] })).body; assert.ok(mine.photo); assert.equal(mine.channels[0].ok, undefined);
  const seen = async () => (await s.call('GET', '/api/users/Creador1', b.token)).body; let u = await seen(); assert.equal(u.photo, null); assert.equal(u.channels[0].ok, undefined);
  assert.equal((await s.call('POST', '/api/guides', a.token, guide())).status, 200); assert.equal((await s.call('GET', '/api/guides', b.token)).body.list[0].by.photo, null); assert.equal((await s.call('GET', '/api/invite/Creador1')).body.photo, null);
  assert.equal((await s.call('POST', '/api/owner/act', boss.token, { kind: 'user', ref: 'Creador1', action: 'verify' })).status, 200); u = await seen(); assert.ok(u.photo); assert.equal(u.channels[0].ok, true);
  await s.call('PATCH', '/api/me', a.token, { channels: ['youtube.com/@famous', 'youtube.com/@other'] }); u = await seen(); assert.deepEqual(u.channels.map((c: any) => !!c.ok), [true, false], 'one added later starts without the mark');
  assert.equal((await s.call('POST', '/api/owner/act', boss.token, { kind: 'user', ref: 'Creador1', action: 'unverify' })).status, 200); u = await seen(); assert.equal(u.photo, null); assert.ok(u.channels.every((c: any) => !c.ok));
});
test('the optional email of a comment reaches only the owner, and a wrong one is said', async () => {
  const s = await start({ contact: 'hola@lasthit.example' }), boss = await s.join('Jefe', { boss: true }), send = (email?: string) => s.call('POST', '/api/feedback', null, { kind: 'idea', text: 'Me gustaría ver más mapas de visión.', lang: 'es', email, about: {} });
  assert.equal(err(await send('nope')), '422 email'); assert.equal(err(await send('ana@people.example')), '200 ok'); assert.equal(err(await send('')), '200 ok'); assert.equal(err(await send()), '200 ok');
  assert.deepEqual((await s.call('GET', '/api/owner/feedback', boss.token)).body.list.map((x: any) => x.email).sort(), ['ana@people.example', null, null]);
  const a = await s.join('Creador1'); assert.equal((await s.call('POST', '/api/feedback', a.token, { kind: 'idea', text: 'Otra idea para la app.', lang: 'es', email: 'eva@people.example', about: {} })).status, 200);
  assert.equal((await s.call('POST', '/api/me/delete', a.token, { password: 'a long password' })).status, 200); assert.equal((await s.db.q("select 1 from feedback where email = 'eva@people.example'")).length, 0, 'deleting the account takes the email with it');
  assert.equal((await s.call('GET', '/api/state')).body.contact, 'hola@lasthit.example'); assert.equal((await (await start()).call('GET', '/api/state')).body.contact, null);
});
