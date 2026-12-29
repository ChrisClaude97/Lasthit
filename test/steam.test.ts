/** Connecting Steam: what is kept, who may, and that nobody can invent an answer from Steam. */
import assert from 'node:assert/strict';
import { createSign, generateKeyPairSync } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { reader } from '../server/reader';
import { github } from '../server/robot';
import { countTens, steam } from '../server/steam';
import { web } from '../server/web';
import { again, DAYS, ORIGIN, start } from './server';

const NS = 'http://specs.openid.net/auth/2.0', STEAM = 'https://steamcommunity.com/openid/login', DOTA = 123456, who = (dota: number) => `https://steamcommunity.com/openid/id/${76561197960265728n + BigInt(dota)}`;
/** What Steam's page puts in the address when it sends somebody back. */
const answer = (word: string, more: Record<string, string> = {}, dota = DOTA) => new URLSearchParams({ word, 'openid.ns': NS, 'openid.mode': 'id_res', 'openid.op_endpoint': STEAM, 'openid.claimed_id': who(dota), 'openid.identity': who(dota), 'openid.return_to': `${ORIGIN}/steam/back?word=${word}`, 'openid.response_nonce': '2026-12-23T12:00:00Zx', 'openid.assoc_handle': '1', 'openid.signed': 'signed,op_endpoint,claimed_id,identity,return_to,response_nonce,assoc_handle', 'openid.sig': 'abc', ...more });
async function world(open = true) {
  const x = await start({ steam: open }), sent: string[] = [], says = { valid: true }, get = (async (u: string, o: RequestInit) => { assert.equal(u, STEAM); sent.push(String(o.body)); return new Response(`ns:${NS}\nis_valid:${says.valid}\n`); }) as unknown as typeof fetch;
  const s = steam({ app: x.app, origin: ORIGIN, get, robot: async (t) => t === 'robot' });
  const land = async (q: URLSearchParams, token: string | null) => s.land(q, await x.app.who({ method: 'GET', path: '/', token: token ?? undefined })), begin = async (token: string) => new URL((await x.call('POST', '/api/steam/start', token)).body.url), word = (u: URL) => new URL(u.searchParams.get('openid.return_to')!).searchParams.get('word')!;
  const row = async (name: string) => (await x.db.q('select dota, dota_gift from users where name = $1', [name]))[0]; return { ...x, s, sent, says, land, begin, word, row };
}
test('the way there and back: only the public number is kept', async () => {
  const x = await world(), { token } = await x.join('Ana'), u = await x.begin(token); assert.equal(u.origin + u.pathname, STEAM); assert.equal(u.searchParams.get('openid.realm'), ORIGIN); assert.ok(!/password|key|email/i.test(u.href));
  assert.equal(await x.land(answer(x.word(u)), token), 'ok'); assert.equal(new URLSearchParams(x.sent[0]).get('openid.mode'), 'check_authentication'); assert.equal(new URLSearchParams(x.sent[0]).get('openid.sig'), 'abc'); assert.ok(!x.sent[0].includes('word=') || new URLSearchParams(x.sent[0]).get('word') === null);
  const me = (await x.call('GET', '/api/state', token)).body.me; assert.deepEqual([me.dota, me.gift, me.steam], [DOTA, false, true]); assert.equal((await x.db.q('select * from steam_tries')).length, 0);
  // Nobody else sees it.
  const other = await x.join('Beto'); assert.ok(!JSON.stringify((await x.call('GET', '/api/users/Ana', other.token)).body).includes(String(DOTA)));
});
test('a word works once, in the browser that asked, and for fifteen minutes', async () => {
  const x = await world(), a = await x.join('Ana'), b = await x.join('Beto'), w = x.word(await x.begin(a.token));
  assert.equal(await x.land(answer(w), b.token), 'late'); assert.equal(await x.land(answer(w), null), 'late'); assert.equal((await x.row('Beto')).dota, null);
  assert.equal(await x.land(answer(w), a.token), 'ok'); assert.equal(await x.land(answer(w, {}, 999), a.token), 'late'); assert.equal(Number((await x.row('Ana')).dota), DOTA);
  const old = x.word(await x.begin(b.token)); x.later(16 * 60_000); assert.equal(await x.land(answer(old), b.token), 'late'); assert.equal(x.sent.length, 1);
});
test('answers that Steam did not give, or not for us, connect nothing', async () => {
  const x = await world(), { token } = await x.join('Ana'), odd: Record<string, string>[] = [
    { 'openid.mode': 'cancel' }, { 'openid.op_endpoint': 'https://evil.example/openid' }, { 'openid.claimed_id': 'https://evil.example/openid/id/76561197960265729' }, { 'openid.claimed_id': who(5) }, { 'openid.identity': who(5) }, { 'openid.return_to': 'https://evil.example/steam/back?word=x' },
    { 'openid.signed': 'signed,op_endpoint,return_to,response_nonce' }, { 'openid.ns': 'x' }, { 'openid.claimed_id': `${who(5)}/../x`, 'openid.identity': `${who(5)}/../x` }];
  for (const more of odd) assert.equal(await x.land(answer(x.word(await x.begin(token)), more), token), 'no', JSON.stringify(more)); assert.equal(x.sent.length, 0);
  const twice = answer(x.word(await x.begin(token))); twice.append('openid.claimed_id', who(5)); assert.equal(await x.land(twice, token), 'no');
  x.says.valid = false; assert.equal(await x.land(answer(x.word(await x.begin(token))), token), 'no'); assert.equal((await x.row('Ana')).dota, null);
});
test('while it is closed only the owner can', async () => {
  const x = await world(false), a = await x.join('Ana'), boss = await x.join('Jefe', { boss: true }); assert.equal((await x.call('POST', '/api/steam/start', a.token)).body.error, 'steamClosed'); assert.equal((await x.call('POST', '/api/steam/start')).status, 401); assert.equal(a.me.steam, false);
  assert.equal((await x.call('GET', '/api/state', boss.token)).body.me.steam, true); assert.equal((await x.call('GET', '/api/state')).body.steam, false, 'the first screen does not promise Steam yet'); assert.equal(await x.land(answer(x.word(await x.begin(boss.token))), boss.token), 'ok');
});
test('disconnecting deletes it, and so does deleting the account', async () => {
  const x = await world(), { token } = await x.join('Ana'); await x.land(answer(x.word(await x.begin(token))), token); await x.call('POST', '/api/steam/gift', token, { on: true }); await x.begin(token);
  const r = await x.call('DELETE', '/api/steam', token); assert.deepEqual([r.body.dota, r.body.gift], [null, false]); assert.deepEqual(await x.row('Ana'), { dota: null, dota_gift: false }); assert.equal((await x.db.q('select * from steam_tries')).length, 0);
});
test('the general summaries follow the account: only counts, only theirs, the first device wins, and disconnecting deletes them', async () => {
  const x = await world(), { token } = await x.join('Ana'), bea = await x.join('Bea'), T = 1_790_000_000, block = (i: number, more: object = {}) => ({ a: T + i * 100, b: T + i * 100 + 50, n: 10, won: 5, medal: 5, patch: '7.42a', c: { gpm: [3, 5, 10], order: [5, 2, 9] }, app: [1, 6], h: [[1, 4, 2]], ...more }), slips = { '1:1': [1, 2] };
  const send = (blocks: object[], was: number, t = token, more: object = {}) => x.call('POST', '/api/steam/tens', t, { was, blocks, slips, ...more }), look = async (t = token) => (await x.call('GET', '/api/steam/tens', t)).body.kept;
  assert.equal((await x.call('GET', '/api/steam/tens')).status, 401); assert.equal((await send([block(1)], 0)).status, 409, 'without Steam there is nothing to keep'); await x.land(answer(x.word(await x.begin(token))), token); assert.equal(await look(), null);
  assert.deepEqual((await send([block(1)], 0, token, { matches: [9_160_757_583], name: 'Ana' })).body.kept, { blocks: [block(1)], slips }); assert.ok(!/9160757583|Ana/.test(JSON.stringify(await x.db.q('select * from tens'))), 'only the counts'); assert.deepEqual((await look()).blocks, [block(1)]); assert.equal(await look(bea.token), null);
  const late = await send([block(2, { won: 9 })], 0); assert.equal(late.status, 200); assert.deepEqual(late.body.kept.blocks, [block(1)], 'a device that started from nothing gets the copy of the account back'); assert.deepEqual((await send([block(1), block(2)], block(1).b)).body.kept.blocks, [block(1), block(2)]);
  for (const bad of [[], [block(3, { won: 99 })], [block(3, { c: { hola: [1, 1, 2] } })], [block(3, { b: 9_000_000_000 })]]) assert.equal((await send(bad, block(2).b)).status, 422); assert.equal((await send([block(1)], block(2).b)).status, 422, 'never backwards'); assert.equal((await look()).blocks.length, 2);
  // The page says it is saved with what the server read back, not with what the device sent.
  const told = (await x.call('GET', '/api/steam/tens', token)).body; assert.ok(Math.abs(told.at - x.app.now() / 1000) < 5, 'when it was written'); assert.equal((await x.call('GET', '/api/steam/tens', bea.token)).body.at, null); assert.equal(await countTens(x.db), 'In all: 2 general in 1 account.');
  await x.call('DELETE', '/api/steam', token); assert.equal((await x.db.q('select * from tens')).length, 0); assert.equal(await countTens(x.db), 'In all: 0 general in 0 accounts.');
});
test('giving games is a separate yes, starts off, and the list does not say whose they are', async () => {
  const x = await world(), { token } = await x.join('Ana'), m = 9_160_757_583, give = (list: unknown) => x.call('POST', '/api/steam/games', token, { matches: list }); assert.equal((await x.call('POST', '/api/steam/gift', token, { on: true })).body.error, 'noSteam');
  await x.land(answer(x.word(await x.begin(token))), token); assert.equal((await give([m])).status, 403); assert.equal((await x.call('POST', '/api/steam/gift', token, { on: true })).body.gift, true);
  assert.equal((await give([m, m, 'x', -1, 5, 1e30])).body.n, 1); assert.deepEqual(Object.keys((await x.db.q('select * from gifts'))[0]).sort(), ['day', 'match']);
  assert.equal((await x.call('GET', '/api/steam/games', token)).status, 403); assert.equal((await x.call('GET', '/api/steam/games')).status, 403); assert.deepEqual((await x.app.handle({ method: 'GET', path: '/api/steam/games', token: 'robot', who: 'x' })).body, { matches: [m] });
  // Another Steam account starts without the permission. The given list goes after three days.
  await x.land(answer(x.word(await x.begin(token)), {}, 777), token); assert.equal((await x.row('Ana')).dota_gift, false); x.later(5 * DAYS); await x.app.tidyUp(); assert.equal((await x.db.q('select * from gifts')).length, 0);
});
test('our jobs on GitHub are known by their signature, and nobody else', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 }), other = generateKeyPairSync('rsa', { modulusLength: 2048 }), now = 1_800_000_000_000, b64 = (x: unknown) => Buffer.from(JSON.stringify(x)).toString('base64url');
  const note = (more: Record<string, unknown> = {}, key = privateKey, head: Record<string, unknown> = {}) => { const s = `${b64({ alg: 'RS256', kid: 'k', ...head })}.${b64({ iss: 'https://token.actions.githubusercontent.com', aud: ORIGIN, repository: 'ChrisClaude97/Lasthit', ref: 'refs/heads/main', exp: now / 1000 + 60, nbf: now / 1000 - 60, ...more })}`; return `${s}.${createSign('RSA-SHA256').update(s).sign(key).toString('base64url')}`; };
  const know = github(ORIGIN, (async () => new Response(JSON.stringify({ keys: [{ ...publicKey.export({ format: 'jwk' }), kid: 'k' }] }))) as typeof fetch, () => now); assert.equal(await know(note()), true);
  for (const x of [{ repository: 'somebody/fork' }, { aud: 'https://else.example' }, { iss: 'x' }, { ref: 'refs/pull/1/merge' }, { exp: now / 1000 - 1 }]) assert.equal(await know(note(x)), false, JSON.stringify(x));
  assert.equal(await know(note({}, other.privateKey)), false); assert.equal(await know(note({}, privateKey, { alg: 'none' })), false); assert.equal(await know(note({}, privateKey, { kid: 'z' })), false); assert.equal(await know('a.b.c'), false); assert.equal(await know(undefined), false);
});
test('the browser goes back to its page with one word, and nothing of Steam stays in the address', async () => {
  const x = await world(), seen: (string | undefined)[] = [], server = web({ app: x.app, dist: 'nowhere', origin: 'http://site.example', share: async () => null, file: async () => null, salt: 's', steam: async (_q, t) => { seen.push(t); return 'ok'; } }); await new Promise<void>((ok) => server.listen(0, ok));
  const r = await fetch(`http://localhost:${(server.address() as AddressInfo).port}/steam/back?word=w&openid.mode=id_res`, { redirect: 'manual', headers: { cookie: 'lh=abcdefghijklmnopqrstuvwxyz' } }); server.close();
  assert.equal(r.status, 302); assert.equal(r.headers.get('location'), 'http://site.example/summary?steam=ok'); assert.deepEqual(seen, ['abcdefghijklmnopqrstuvwxyz']); assert.equal(r.headers.get('referrer-policy'), 'no-referrer'); assert.match(r.headers.get('content-security-policy') ?? '', /connect-src[^;]*api\.opendota\.com/);
});
test('the paid key of OpenDota goes to our own job and to nobody else, the owner included', async () => {
  const x = await world(), boss = await x.join('Jefe', { boss: true }), ask = async (token?: string) => { const r = await x.app.handle({ method: 'GET', path: '/api/robot/key', token, who: 'x' }); return [r.status, JSON.stringify(r.body)]; };
  reader({ app: x.app, robot: async (t) => t === 'robot', key: 'abc-123' });
  assert.deepEqual(await ask('robot'), [200, '{"key":"abc-123"}']); for (const t of [undefined, 'x', boss.token]) { const [s, b] = await ask(t); assert.equal(s, 403); assert.ok(!String(b).includes('abc-123')); }
});
test('several Dota accounts: each with its own summaries and permission, one in use, and disconnecting one leaves the others', async () => {
  const x = await world(), { token } = await x.join('Ana'), bea = await x.join('Bea'), T = 1_790_000_000, block = (i: number) => ({ a: T + i * 100, b: T + i * 100 + 50, n: 10, won: 5, medal: 5, patch: '7.42a', c: { gpm: [3, 5, 10] }, app: [1, 6], h: [[1, 4, 2]] });
  const add = async (dota: number, t = token) => x.land(answer(x.word(await x.begin(t)), {}, dota), t), me = async (t = token) => { const m = (await x.call('GET', '/api/state', t)).body.me; return [m.dota, m.dotas, m.gift]; }, put = (id: number, i: number) => x.call('POST', '/api/steam/tens', token, { id, was: 0, blocks: [block(i)], slips: {} }), got = async (id: number, t = token) => (await x.call('GET', `/api/steam/tens?id=${id}`, t)).body.kept?.blocks ?? null;
  assert.equal(await add(11), 'ok'); await x.call('POST', '/api/steam/gift', token, { on: true }); assert.equal((await put(11, 1)).status, 200); x.later(1000);
  assert.equal(await add(22), 'ok'); assert.deepEqual(await me(), [22, [11, 22], false], 'the new one is in use, and its permission is asked apart'); assert.equal((await put(22, 2)).status, 200);
  assert.deepEqual([await got(11), await got(22)], [[block(1)], [block(2)]], 'never mixed'); assert.equal((await x.call('POST', '/api/steam/use', token, { id: 11 })).body.dota, 11); assert.deepEqual(await me(), [11, [11, 22], true]);
  // Only theirs.
  assert.equal((await x.call('POST', '/api/steam/use', bea.token, { id: 11 })).status, 409); assert.equal((await x.call('POST', '/api/steam/tens', bea.token, { id: 11, was: 0, blocks: [block(3)], slips: {} })).status, 409); assert.equal(await got(11, bea.token), null);
  // Signing in again brings the same list, and connecting the same one twice adds nothing.
  assert.equal(await add(11), 'ok'); assert.deepEqual(await me(), [11, [11, 22], true]);
  for (const n of [33, 44, 55]) assert.equal(await add(n), 'ok'); assert.equal(await add(66), 'many'); assert.equal((await me())[1].length, 5); assert.equal(await add(22), 'ok');
  assert.equal((await x.call('DELETE', '/api/steam?id=22', token)).status, 200); assert.equal(await got(22), null); assert.deepEqual(await got(11), [block(1)]); assert.deepEqual((await me())[1], [11, 33, 44, 55]); assert.notEqual((await me())[0], 22);
  await x.call('POST', '/api/steam/use', token, { id: 11 }); await x.call('DELETE', '/api/steam?id=33', token); assert.equal((await me())[0], 11, 'disconnecting another one does not change the one in use');
});
test('a database from before several accounts keeps what everybody had', async () => {
  const x = await world(), { token } = await x.join('Ana'); await x.land(answer(x.word(await x.begin(token))), token);
  await x.db.q('drop table dotas'); await x.db.q('alter table tens drop constraint tens_pkey'); await x.db.q('alter table tens add constraint tens_pkey primary key (user_id)'); await x.db.q("insert into tens (user_id, dota, until, kept, at) select id, dota, 5, '{\"blocks\":[]}', now() from users where name = 'Ana'"); await x.db.q("update users set dota_gift = true where name = 'Ana'");
  for (let i = 0; i < 2; i++) await again();
  assert.deepEqual((await x.db.q('select dota, gift from dotas')).map((d) => [Number(d.dota), d.gift]), [[DOTA, true]]); assert.equal((await x.db.q('select * from tens')).length, 1); assert.equal((await x.db.q("select * from information_schema.key_column_usage where constraint_name = 'tens_pkey'")).length, 2);
});
