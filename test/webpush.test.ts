import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, createHmac, createPublicKey, verify } from 'node:crypto';
import { test } from 'node:test';
import { createPush, type News } from '../server/push';
import { encrypt, newKeys, signed, subscription } from '../server/webpush';
import { facts, guide, HOUR, ORIGIN, start } from './server';

const un = (s: string) => Buffer.from(s, 'base64url'), b64 = (b: Buffer) => b.toString('base64url');
/** What a browser does with a message: the other half of the standard. */
function browser(host = 'fcm.googleapis.com', n = '1') {
  const e = createECDH('prime256v1'); e.generateKeys(); const auth = Buffer.from(`sixteen bytes ${n.padStart(2)}`), endpoint = `https://${host}/fcm/send/test-${n}`;
  const h = (s: Buffer, k: Buffer, i: Buffer, l: number) => createHmac('sha256', createHmac('sha256', s).update(k).digest()).update(i).update(Buffer.from([1])).digest().subarray(0, l);
  const open = (b: Buffer) => {
    const salt = b.subarray(0, 16), from = b.subarray(21, 21 + b[20]), text = b.subarray(21 + b[20]), key = h(auth, e.computeSecret(from), Buffer.concat([Buffer.from('WebPush: info\0'), e.getPublicKey(), from]), 32);
    const d = createDecipheriv('aes-128-gcm', h(salt, key, Buffer.from('Content-Encoding: aes128gcm\0'), 16), h(salt, key, Buffer.from('Content-Encoding: nonce\0'), 12)); d.setAuthTag(text.subarray(-16));
    const out = Buffer.concat([d.update(text.subarray(0, -16)), d.final()]); assert.equal(out.at(-1), 2); return JSON.parse(out.subarray(0, -1).toString());
  };
  return { endpoint, open, token: JSON.stringify({ endpoint, expirationTime: null, keys: { p256dh: b64(e.getPublicKey()), auth: b64(auth) } }) };
}
test('a message is encrypted exactly like the example in the standard (RFC 8291)', () => {
  const out = encrypt('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, { salt: un('DGv6ra1nlYgDCS1FRnbzlw'), priv: un('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw') });
  assert.equal(b64(out), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('every message is signed for the service it goes to, with a key that can be checked', () => {
  const v = newKeys(), at = Date.UTC(2026, 11, 23), m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(signed(v, 'https://web.push.apple.com/abc', ORIGIN, at))!; assert.equal(m[4], v.pub);
  const p = un(v.pub), key = createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)) }, format: 'jwk' }); assert.ok(verify('sha256', Buffer.from(`${m[1]}.${m[2]}`), { key, dsaEncoding: 'ieee-p1363' }, un(m[3])));
  assert.deepEqual(JSON.parse(un(m[2]).toString()), { aud: 'https://web.push.apple.com', exp: at / 1000 + 43_200, sub: ORIGIN }); for (let i = 0; i < 50; i++) { const k = newKeys(); assert.deepEqual([un(k.pub).length, un(k.priv).length], [65, 32]); }
});
test('only the browsers\' own services are accepted', () => {
  for (const h of ['fcm.googleapis.com', 'web.push.apple.com', 'updates.push.services.mozilla.com', 'wns2-by3p.notify.windows.com']) assert.ok(subscription(browser(h).token), h);
  for (const h of ['localhost', '169.254.169.254', 'fcm.googleapis.com.evil.example', 'evil.example', 'evil-push.apple.com.example', 'fcm.googleapis.com:8443', 'user@fcm.googleapis.com']) assert.equal(subscription(browser(h).token), null, h);
  const good = JSON.parse(browser().token); for (const x of ['{', '{}', 'null', JSON.stringify({ ...good, endpoint: good.endpoint.replace('https', 'http') }), JSON.stringify({ ...good, keys: { ...good.keys, auth: 'x' } }), JSON.stringify({ ...good, keys: { ...good.keys, p256dh: b64(Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)])) } })]) assert.equal(subscription(x), null, x.slice(0, 40));
});
async function world() {
  const s = await start(), got: { url: string; init: RequestInit }[] = [], answer: Record<string, number> = {}, state = { news: { latest: '7.42', notes: null } as News };
  const get = (async (url: string, init: RequestInit) => { got.push({ url, init }); const code = answer[url] ?? 201; if (code === 0) throw new Error('no network'); return new Response(null, { status: code }); }) as unknown as typeof fetch;
  const push = createPush({ app: s.app, origin: ORIGIN, heroes: () => facts.heroes, news: () => state.news, get }); await push.pass();
  const on = (b: { token: string }, token: string | null, more = {}) => s.call('PUT', '/api/push', token, { token: b.token, lang: 'es', tz: 'America/New_York', fav: [], patch: true, creators: true, mine: true, quiet: [22, 8], ...more });
  return { ...s, push, got, answer, state, on };
}
test('a followed creator publishes: their followers\' browsers get it once, readable only there', async () => {
  const w = await world(), a = await w.join('Creador1'), b = await w.join('Lector1'), phone = browser(), other = browser('web.push.apple.com', '2'); assert.equal((await w.on(phone, b.token)).status, 200); await w.on(other, null);
  await w.call('POST', '/api/users/Creador1/follow', b.token, {}); const g = (await w.call('POST', '/api/guides', a.token, guide())).body.id; w.later(HOUR); await w.push.pass(); await w.push.pass();
  assert.equal(w.got.length, 1); const { url, init } = w.got[0], h = init.headers as Record<string, string>; assert.equal(url, phone.endpoint); assert.equal(h['content-encoding'], 'aes128gcm'); assert.ok(Number(h.ttl) > 0 && Number(h.ttl) <= 13 * 3600); assert.equal(h.urgency, 'normal');
  const m = phone.open(Buffer.from(init.body as Uint8Array)); assert.deepEqual([m.title, m.body, m.url], ['Guía nueva de Creador1', 'Creador1 subió una guía nueva de Invoker medio.', `/g/${g}`]); assert.ok(!Buffer.from(init.body as Uint8Array).includes('Creador1'));
  assert.equal((await w.call('GET', '/api/push/key')).body.key, /k=([\w-]+)$/.exec(h.authorization)![1]); assert.ok(!JSON.stringify((await w.call('GET', '/api/push/key')).body).includes((await w.db.q("select value from settings where key = 'vapid'"))[0].value.priv));
});
test('a browser that is gone is forgotten, and a service that is busy is asked again', async () => {
  const w = await world(), gone = browser('fcm.googleapis.com', '1'), busy = browser('updates.push.services.mozilla.com', '2'), refused = browser('web.push.apple.com', '3'), off = browser('fcm.googleapis.com', '4'); for (const b of [gone, busy, refused, off]) await w.on(b, null);
  Object.assign(w.answer, { [gone.endpoint]: 410, [busy.endpoint]: 503, [refused.endpoint]: 403, [off.endpoint]: 0 }); w.state.news = { latest: '7.43', notes: { patch: '7.43', items: {}, heroes: { 1: [{ v: '7.43', on: 'base', es: 'x', en: 'x' }] } } as unknown as News['notes'] }; await w.push.pass();
  const rows = async () => (await w.db.q('select d.token, p.state, p.error from devices d left join pushes p on p.device_id = d.id order by d.id')).map((r: any) => [r.token, r.state, r.error]); assert.deepEqual(await rows(), [[busy.endpoint, 'wait', null], [refused.endpoint, 'failed', 'web.push.apple.com 403'], [off.endpoint, 'wait', null]]);
  w.answer[busy.endpoint] = 201; w.answer[off.endpoint] = 201; w.got.length = 0; await w.push.pass(); assert.deepEqual(w.got.map((g) => g.url).sort(), [busy.endpoint, off.endpoint].sort()); assert.equal((w.got[0].init.headers as Record<string, string>).urgency, 'high'); assert.deepEqual((await rows()).map((r) => r[1]), ['taken', 'failed', 'taken']);
});
test('turning them off deletes the browser, and the test button reaches only the owner\'s own devices', async () => {
  const w = await world(), boss = await w.join('Jefa', { boss: true }), ana = await w.join('Ana_Test'), mine = browser(), hers = browser('web.push.apple.com', '2'); await w.on(mine, boss.token); await w.on(hers, ana.token);
  assert.equal((await w.call('POST', '/api/owner/push-test', ana.token, {})).status, 403); assert.deepEqual((await w.call('POST', '/api/owner/push-test', boss.token, {})).body, { list: [{ via: 'fcm.googleapis.com', status: '201' }] }); assert.deepEqual(w.got.map((g) => g.url), [mine.endpoint]); assert.equal(mine.open(Buffer.from(w.got[0].init.body as Uint8Array)).title, 'LastHit: prueba');
  assert.equal((await w.call('DELETE', '/api/push', null, { token: hers.token })).status, 200); assert.equal((await w.db.q('select 1 from devices')).length, 1); assert.equal((await w.call('PUT', '/api/push', null, { token: '{"endpoint":"https://evil.example"}' })).status, 422);
});
