import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createPush, newer, PATIENCE, type News } from '../server/push';
import { FEATURES } from '../src/features';
import { creatorsText, isQuiet, local, mineText, names, patchText } from '../src/notify';
import type { Notes } from '../src/types';
import { DAYS, facts, guide, HOUR, ids, ORIGIN, start } from './server';

const MIN = 60_000, NY = 'America/New_York', phone = (n: string | number) => `ExponentPushToken[test-phone-${n}]`;
interface Sent { to: string; title: string; body: string; data: { url: string }; channelId: string; ttl: number; sound?: string; priority: string }
const notes = (patch: string, heroes: Record<number, string>): Notes => ({ patch, items: {}, heroes: Object.fromEntries(Object.entries(heroes).map(([h, v]) => [h, [{ v, on: 'base', es: 'x', en: 'x' }]])) });
/** The server with a stand-in for Expo. The clock starts on Tuesday 22 December 2026 at 10:00 in New York. */
async function world(news: News = { latest: '7.42a', notes: null }) {
  const s = await start(), sent: Sent[] = [], answers: Record<string, any> = {}, state = { news, down: false, gone: new Set<string>(), receipts: 0 };
  const get = (async (url: string, init: RequestInit) => {
    if (state.down) return new Response('busy', { status: 503 });
    const body = JSON.parse(String(init.body)); assert.ok(url.startsWith('https://exp.host/--/api/v2/push/'));
    if (url.endsWith('getReceipts')) { state.receipts++; return new Response(JSON.stringify({ data: Object.fromEntries(body.ids.filter((i: string) => answers[i]).map((i: string) => [i, answers[i]])) })); }
    assert.ok(body.length <= 100); return new Response(JSON.stringify({ data: body.map((m: Sent) => { if (state.gone.has(m.to)) return { status: 'error', message: 'gone', details: { error: 'DeviceNotRegistered' } }; sent.push(m); return { status: 'ok', id: `ticket-${sent.length}` }; }) }));
  }) as unknown as typeof fetch;
  const push = createPush({ app: s.app, origin: ORIGIN, heroes: () => facts.heroes, news: () => state.news, get });
  const keys: Record<string, string | undefined> = {};
  /** Like the app: it keeps the key the server gave this device and sends it from then on. */
  const on = async (n: string | number, token: string | null, more = {}) => { const r = await s.call('PUT', '/api/push', token, { token: phone(n), secret: keys[n], lang: 'es', tz: NY, fav: [], patch: true, creators: true, mine: true, quiet: [22, 8], ...more }); keys[n] = r.body.secret ?? keys[n]; return r; };
  const off = (n: string | number) => s.call('DELETE', '/api/push', null, { token: phone(n), secret: keys[n] });
  const take = async () => { await push.pass(); return sent.splice(0); };
  await push.pass();
  return { ...s, push, sent, state, answers, on, off, keys, take };
}
test('the three texts, in both languages, always with names', () => {
  assert.deepEqual(patchText('es', '7.43', ['Invoker', 'Axe'], true), { title: 'Parche 7.43 ya está en LastHit', body: 'Cambiaron 2 de tus héroes favoritos: Invoker y Axe.' });
  assert.equal(patchText('en', '7.43', ['Invoker'], true).body, '1 of your favorite heroes changed: Invoker.'); assert.equal(patchText('es', '7.43', ['Invoker'], true).body, 'Cambió 1 de tus héroes favoritos: Invoker.');
  assert.equal(patchText('es', '7.43', [], true).body, 'Ninguno de tus héroes favoritos cambió.'); assert.match(patchText('es', '7.43', null, true).body, /Todavía no tenemos la lista/);
  assert.equal(creatorsText('es', [{ by: 'Ana', hero: 'Invoker', pos: 2 }]).body, 'Ana subió una guía nueva de Invoker medio.'); assert.equal(creatorsText('en', [{ by: 'Ana', hero: 'Invoker', pos: 2 }]).body, 'Ana posted a new Invoker mid guide.');
  assert.deepEqual(creatorsText('es', [{ by: 'Ana', hero: 'Invoker', pos: 2 }, { by: 'Beto', hero: 'Axe', pos: 3 }]), { title: '2 guías nuevas de 2 creadores que sigues', body: 'Ana (Invoker medio) y Beto (Axe línea difícil).' });
  assert.equal(mineText('es', [{ hero: 'Pudge', likes: 12, comments: 0 }], true).body, 'Tu guía de Pudge recibió 12 me gusta hoy.'); assert.equal(mineText('en', [{ hero: 'Pudge', likes: 1, comments: 2 }], false).body, 'Your Pudge guide got 1 like and 2 comments since yesterday.');
  assert.equal(names(['A', 'B', 'C', 'D', 'E'], 'es'), 'A, B, C y 2 más');
  assert.ok(isQuiet(23, [22, 8]) && isQuiet(7, [22, 8]) && !isQuiet(8, [22, 8]) && !isQuiet(21, [22, 8]) && isQuiet(3, [1, 5]) && !isQuiet(5, [1, 5]) && !isQuiet(3, null));
  assert.deepEqual(local(Date.UTC(2026, 11, 23, 3), NY), { day: '2026-12-22', hour: 22, minute: 0 }); assert.ok(newer('7.43', '7.42b') && newer('7.42a', '7.42') && !newer('7.42a', '7.42a') && !newer('7.42', '7.42a'));
});
test('a new patch is told at once, once, with the number of favorite heroes that changed, and opens their changes', async () => {
  const w = await world(); await w.on(1, null, { fav: [ids.invoker, ids.pudge, 2] }); await w.on(2, null, { lang: 'en', fav: [ids.pudge] }); await w.on(3, null, { patch: false, fav: [ids.invoker] }); await w.on(4, null);
  assert.deepEqual(await w.take(), [], 'no patch, no message');
  w.state.news = { latest: '7.43', notes: notes('7.43', { [ids.invoker]: '7.43', 2: '7.43', 9: '7.43' }) };
  const got = await w.take(), by = (n: number) => got.find((m) => m.to === phone(n));
  assert.equal(got.length, 3); assert.equal(by(1)!.title, 'Parche 7.43 ya está en LastHit'); assert.match(by(1)!.body, /^Cambiaron 2 de tus héroes favoritos: Invoker y Axe\.$/); assert.equal(by(1)!.data.url, `/patch/${ids.invoker}`); assert.equal(by(1)!.priority, 'high');
  assert.equal(by(2)!.title, 'Patch 7.43 is now in LastHit'); assert.equal(by(2)!.body, 'None of your favorite heroes changed.'); assert.equal(by(3), undefined); assert.equal(by(4)!.data.url, '/patch');
  w.later(HOUR); assert.deepEqual(await w.take(), [], 'never twice');
  w.state.news = { latest: '7.43a', notes: notes('7.43', { [ids.invoker]: '7.43', [ids.pudge]: '7.43a' }) };
  assert.deepEqual((await w.take()).map((m) => [m.to, m.body]).sort(), [[phone(1), 'Cambió 1 de tus héroes favoritos: Pudge.'], [phone(2), '1 of your favorite heroes changed: Pudge.']], 'a letter only for who plays the hero, and only its own changes');
});
test('a patch without its list of changes waits a while and then says so; at night it waits for the morning', async () => {
  const w = await world(); await w.on(1, null, { fav: [ids.invoker] }); w.state.news = { latest: '7.43', notes: notes('7.42', { [ids.invoker]: '7.42' }) };
  assert.deepEqual(await w.take(), []); w.later(PATIENCE); assert.match((await w.take())[0].body, /Todavía no tenemos la lista/);
  w.later(9.5 * HOUR); /* 22:30 */ w.state.news = { latest: '7.43a', notes: notes('7.43', { [ids.invoker]: '7.43a' }) }; await w.on(2, null, { fav: [ids.invoker], quiet: null }); await w.on(3, null, { fav: [ids.invoker], tz: 'Asia/Tokyo' });
  assert.deepEqual((await w.take()).map((m) => m.to), [phone(2), phone(3)], 'awake: no quiet hours, or daytime there'); w.later(8 * HOUR); assert.deepEqual(await w.take(), []); w.later(2 * HOUR); assert.deepEqual((await w.take()).map((m) => m.to), [phone(1)], 'after 8:00');
});
test('a big change of the app is told once per device, only to who wants it; what was already out the first time is not told', async () => {
  const w = await world(), big = FEATURES.find((f) => f.big)!.big!; await w.on(1, null, { app: true }); await w.on(2, null, { lang: 'en', app: true }); await w.on(3, null, { app: false });
  assert.deepEqual(await w.take(), [], 'already out when the server started');
  await w.app.db.q("update settings set value = '\"before\"' where key = 'push_app'");
  const got = await w.take(); assert.deepEqual(got.map((m) => [m.to, m.body, m.data.url]).sort(), [[phone(1), `${big.es}.`, '/news'], [phone(2), `${big.en}.`, '/news']]);
  assert.deepEqual(await w.take(), [], 'never twice');
  assert.ok(FEATURES.every((f) => !f.big || (f.big.es.length <= 140 && f.big.en.length <= 140)), 'short enough for a phone');
});
test('creators they follow: one a day at most, grouped, and nothing they already saw', async () => {
  const w = await world(), fan = await w.join('Fan'), ana = await w.join('Ana'), beto = await w.join('Beto'); w.later(4 * DAYS); await w.on(1, fan.token); await w.on(2, fan.token, { creators: false }); await w.on(3, ana.token);
  for (const n of ['Ana', 'Beto']) await w.call('POST', `/api/users/${n}/follow`, fan.token, {});
  const post = async (who: { token: string }, more = {}) => { const r = await w.call('POST', '/api/guides', who.token, guide({ body: `${JSON.stringify(more)} Texto de prueba con más de cuarenta letras.`, ...more })); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body.id as number; };
  const first = await post(ana, { title: 'Primera de Ana' }); assert.deepEqual(await w.take(), [], 'waits a little to group'); w.later(31 * MIN);
  const one = await w.take(); assert.equal(one.length, 1); assert.equal(one[0].to, phone(1)); assert.equal(one[0].body, 'Ana subió una guía nueva de Invoker medio.'); assert.equal(one[0].data.url, `/g/${first}`); assert.equal(one[0].channelId, 'creators'); assert.ok(one[0].ttl <= 12 * 3600 && one[0].ttl > 11 * 3600);
  await post(ana, { title: 'Segunda de Ana', hero: ids.pudge, pos: 4 }); await post(beto, { title: 'Una de Beto', hero: 2, pos: 3 }); w.later(3 * HOUR); assert.deepEqual(await w.take(), [], 'the second message of the day never goes');
  w.later(21 * HOUR); const two = await w.take(); assert.equal(two.length, 1); assert.equal(two[0].title, '2 guías nuevas de 2 creadores que sigues'); assert.equal(two[0].body, 'Ana (Pudge soporte 4) y Beto (Axe línea difícil).'); assert.equal(two[0].data.url, '/notices');
  w.later(DAYS); await post(ana, { title: 'Tercera de Ana', pos: 1 }); await w.call('POST', '/api/notices/read', fan.token, {}); w.later(HOUR); assert.deepEqual(await w.take(), [], 'already read in the app');
  const gone = await post(beto, { title: 'Otra de Beto', pos: 1 }); await w.call('DELETE', `/api/guides/${gone}`, beto.token); w.later(HOUR); assert.deepEqual(await w.take(), [], 'a deleted guide says nothing');
});
test('likes and comments: one summary in the evening, only for who wrote the guide', async () => {
  const w = await world(), ana = await w.join('Ana'), fans = await Promise.all([1, 2, 3].map((i) => w.join(`Fan${i}`))); w.later(4 * DAYS); await w.on(1, ana.token, { creators: false }); await w.on(2, fans[0].token);
  const id = (await w.call('POST', '/api/guides', ana.token, guide({ hero: ids.pudge, pos: 4 }))).body.id; for (const f of fans) await w.call('POST', `/api/guides/${id}/like`, f.token, {}); await w.call('POST', `/api/guides/${id}/comments`, fans[0].token, { body: 'Me sirvió mucho, gracias' }); await w.call('POST', `/api/guides/${id}/comments`, ana.token, { body: 'Gracias a ti por leerla' });
  assert.deepEqual(await w.take(), [], 'never one per like'); w.later(9 * HOUR + 5 * MIN); /* 19:05 */
  const got = await w.take(); assert.equal(got.length, 1); assert.equal(got[0].to, phone(1)); assert.equal(got[0].body, 'Tu guía de Pudge recibió 3 me gusta y 1 comentario hoy.'); assert.equal(got[0].data.url, `/g/${id}`); assert.equal(got[0].sound, undefined);
  w.later(DAYS); assert.deepEqual(await w.take(), [], 'a day without likes says nothing');
});
test('turning one kind off stops only that one; turning everything off forgets the phone', async () => {
  const w = await world(); await w.on(1, null, { fav: [ids.invoker] }); w.state.down = true; w.state.news = { latest: '7.43', notes: notes('7.43', { [ids.invoker]: '7.43' }) }; assert.deepEqual(await w.take(), []);
  await w.on(1, null, { fav: [ids.invoker], patch: false }); w.state.down = false; assert.deepEqual(await w.take(), [], 'turned off while it waited');
  assert.equal((await w.off(1)).status, 200); assert.equal((await w.db.q('select count(*)::int n from devices'))[0].n, 0);
  assert.equal((await w.call('PUT', '/api/push', null, { token: 'hello' })).body.error, 'token'); assert.equal((await w.on(1, null, { quiet: [25, 3] })).status, 422);
  await w.on(5, null, { tz: 'Mars/Base', fav: [ids.invoker, 99999, 'x'] }); const [d] = await w.db.q('select tz, fav from devices'); assert.deepEqual(d, { tz: 'UTC', fav: [ids.invoker] });
});
test('Expo down: it goes later, once. A deleted app: the phone is forgotten', async () => {
  const w = await world(); for (const n of [1, 2, 3]) await w.on(n, null, { fav: [ids.invoker] }); w.state.news = { latest: '7.43', notes: notes('7.43', { [ids.invoker]: '7.43' }) };
  w.state.down = true; assert.deepEqual(await w.take(), []); w.state.down = false; w.state.gone.add(phone(2)); w.later(5 * MIN); assert.deepEqual((await w.take()).map((m) => m.to), [phone(1), phone(3)]);
  assert.deepEqual((await w.db.q('select token from devices order by id')).map((d: any) => d.token), [phone(1), phone(3)]);
  w.answers['ticket-1'] = { status: 'ok' }; w.answers['ticket-2'] = { status: 'error', message: 'x', details: { error: 'DeviceNotRegistered' } }; w.later(20 * MIN); assert.deepEqual(await w.take(), []); assert.equal(w.state.receipts, 1);
  assert.deepEqual((await w.db.q('select d.token, p.state from devices d join pushes p on p.device_id = d.id')), [{ token: phone(1), state: 'taken' }]);
  w.later(181 * DAYS); await w.push.tidy(); assert.equal((await w.db.q('select count(*)::int n from devices'))[0].n, 0, 'half a year without opening the app');
});
test('two servers at the same time send one message', async () => {
  const w = await world(); await w.on(1, null, { fav: [ids.invoker] }); const other: Sent[] = [], twin = createPush({ app: w.app, origin: ORIGIN, heroes: () => facts.heroes, news: () => w.state.news, get: (async (_u: string, i: RequestInit) => { const b = JSON.parse(String(i.body)); other.push(...b); return new Response(JSON.stringify({ data: b.map(() => ({ status: 'ok', id: 'z' })) })); }) as unknown as typeof fetch });
  w.state.news = { latest: '7.43', notes: notes('7.43', { [ids.invoker]: '7.43' }) }; await Promise.all([w.push.pass(), twin.pass()]); assert.equal(w.sent.length + other.length, 1);
});
test('there is no kind of notification to sell or to call people back', async () => {
  const w = await world(); await w.on(1, null); await assert.rejects(w.db.q("insert into pushes (device_id, kind, key, title, body, url, at) values (1, 'promo', 'promo:1', 'x', 'x', '/', now())"));
});
test('which notifications they want belongs to the account: chosen on any device, it changes at once on the ones that get them', async () => {
  const w = await world(), a = await w.join('Creador1'), b = await w.join('Creador2'), state = async () => (await w.call('GET', '/api/state', a.token)).body.me, kinds = async () => (await w.db.q('select token, patch, creators, mine, app, quiet_from, quiet_to from devices order by id')).map((d: any) => [d.token, d.patch, d.creators, d.mine, d.app, d.quiet_from, d.quiet_to]);
  assert.equal((await state()).alerts, null, 'nothing chosen yet'); await w.on(1, a.token); await w.on(2, b.token); await w.on(3, null);
  const want = { patch: true, creators: false, mine: false, app: false, quiet: null }, r = await w.call('PATCH', '/api/me', a.token, { alerts: want }); assert.deepEqual([r.status, r.body.alerts, r.body.prefs], [200, want, null], 'the heroes were never chosen');
  assert.deepEqual(await kinds(), [[phone(1), true, false, false, false, null, null], [phone(2), true, true, true, false, 22, 8], [phone(3), true, true, true, false, 22, 8]], "only that account's devices");
  // The heroes and this choice are kept apart: saving one never erases the other.
  await w.call('PATCH', '/api/me', a.token, { prefs: { fav: [ids.invoker], roles: [2] } }); assert.deepEqual([(await state()).prefs, (await state()).alerts], [{ fav: [ids.invoker], roles: [2] }, want]);
  await w.call('PATCH', '/api/me', a.token, { alerts: { patch: 'yes', mine: true, quiet: [23, 7] } }); assert.deepEqual((await state()).alerts, { patch: false, creators: false, mine: true, app: false, quiet: [23, 7] }); assert.deepEqual((await state()).prefs, { fav: [ids.invoker], roles: [2] });
  assert.equal((await w.call('PATCH', '/api/me', a.token, { alerts: { quiet: [25, 3] } })).status, 422); assert.deepEqual((await state()).alerts.quiet, [23, 7]);
  assert.equal(JSON.stringify((await w.call('GET', '/api/users/Creador1')).body).includes('alerts'), false);
});
test('the three switches are on the page of every browser, whether or not notifications can arrive there', () => {
  const f = readFileSync('src/AlertsUI.tsx', 'utf8'), page = f.slice(f.indexOf('export function AlertsSettings')); assert.equal(page.split('return (').length, 2, 'one page, with no early way out');
  assert.match(page, /\{KINDS\.map\(/); assert.match(page, /on=\{a\.choice\[k\]\} onChange=\{\(v\) => turn\(k, v\)\}/); for (const x of ['src/screens/Settings.tsx', 'src/creators/People.tsx']) assert.match(readFileSync(x, 'utf8'), /<AlertsSettings/, x);
});
