import assert from 'node:assert/strict';
import test from 'node:test';
import { readJson } from '../pipeline/files';
import { AGE, LIMITS } from '../server/app';
import { channel, picture, video } from '../server/videos';
import { buildFile, buildProblem, canTake, emptyBuild, lettersOf, levelsOf } from '../src/creators';
import { DAYS, facts, guide, HOUR, ids, start, YT } from './server';

const err = (r: { status: number; body: any }) => `${r.status} ${r.body.error ?? 'ok'}`;

test('accounts: sign up, log in, recover with the code, change password, delete', async () => {
  const s = await start(), a = await s.join('Niño_Test');
  assert.equal(a.me.name, 'Niño_Test'); assert.match(a.recovery, /^(\w{4}-){3}\w{4}$/);
  assert.equal(err(await s.call('POST', '/api/signup', null, { name: 'niño_test', password: 'a long password', age: true, rules: true })), '409 taken');
  const all: [object, string][] = [[{ name: 'ab' }, 'name'], [{ name: 'LastHit' }, 'reserved'], [{ name: 'a b c' }, 'name'], [{ name: 'Fu ck'.replace(' ', '') }, 'words'], [{ password: 'short' }, 'password'], [{ age: false }, 'age'], [{ rules: undefined }, 'rules']];
  for (const [b, e] of all) assert.equal((await s.call('POST', '/api/signup', null, { ...{ name: 'Prueba', password: 'a long password', age: true, rules: true }, ...b })).body.error, e);
  assert.equal(err(await s.call('POST', '/api/login', null, { name: 'NIÑO_test', password: 'wrong password' })), '403 wrong');
  assert.equal(err(await s.call('POST', '/api/login', null, { name: 'nobody', password: 'wrong password' })), '403 wrong');
  const b = (await s.call('POST', '/api/login', null, { name: 'NIÑO_test', password: 'a long password' })).body;
  assert.equal((await s.call('GET', '/api/state', b.token)).body.me.name, 'Niño_Test');
  assert.equal(err(await s.call('POST', '/api/recover', null, { name: 'Niño_Test', code: 'AAAA-AAAA-AAAA-AAAA', password: 'another password' })), '403 wrongCode');
  const c = (await s.call('POST', '/api/recover', null, { name: 'Niño_Test', code: a.recovery.toLowerCase().replaceAll('-', ' '), password: 'another password' })).body;
  assert.notEqual(c.recovery, a.recovery);
  assert.equal((await s.call('GET', '/api/state', b.token)).body.me, null, 'other devices are signed out');
  assert.equal(err(await s.call('POST', '/api/recover', null, { name: 'Niño_Test', code: a.recovery, password: 'another password' })), '403 wrongCode', 'a code works once');
  assert.equal(err(await s.call('POST', '/api/me/delete', c.token, { password: 'no' })), '403 wrong');
  assert.equal(err(await s.call('POST', '/api/me/delete', c.token, { password: 'another password' })), '200 ok');
  assert.equal(Number((await s.db.q('select count(*) n from users'))[0].n), 0);
});
test('passwords, tokens and recovery codes are never stored as they are', async () => {
  const s = await start(), a = await s.join('Prueba1');
  const all = JSON.stringify([await s.db.q('select * from users'), await s.db.q('select * from sessions')]);
  for (const x of ['a long password', a.token, a.recovery, a.recovery.replaceAll('-', '')]) assert.ok(!all.includes(x));
});
test('with sign-ups closed nobody gets in except the owner with the code', async () => {
  const s = await start({ signups: false });
  assert.equal(err(await s.call('POST', '/api/signup', null, { name: 'Prueba', password: 'a long password', age: true, rules: true })), '403 closed');
  assert.equal(err(await s.call('POST', '/api/signup', null, { name: 'Prueba', password: 'a long password', age: true, rules: true, code: 'guess' })), '403 code');
  assert.equal((await s.join('Prueba', { code: 'test-owner-code' })).me.owner, true);
  for (let i = 0; i < 5; i++) await s.call('POST', '/api/signup', null, { code: `guess${i}` });
  assert.equal(err(await s.call('POST', '/api/signup', null, { code: 'guess' })), '429 limit');
});
test('publishing: needs an account, checks every field, and shows up in searches', async () => {
  const s = await start(), a = await s.join('Creador1');
  assert.equal(err(await s.call('POST', '/api/guides', null, guide())), '401 login');
  for (const [b, e] of [[{ hero: 9999 }, 'hero'], [{ pos: 7 }, 'pos'], [{ title: 'abc' }, 'short'], [{ body: 'corto' }, 'short'], [{ body: 'x'.repeat(6001) }, 'long'], [{ title: 'Mi canal algo.com' }, 'link'], [{ body: `${guide().body} s h i t` }, 'words'], [{ build: { ...emptyBuild(), order: 'QQ' } }, 'build']] as const)
    assert.equal((await s.call('POST', '/api/guides', a.token, guide(b))).body.error, e);
  const g = (await s.call('POST', '/api/guides', a.token, guide())).body;
  assert.equal(g.state, 'live');
  const list = (await s.call('GET', `/api/guides?hero=${ids.invoker}`)).body.list;
  assert.deepEqual([list.length, list[0].by.name, list[0].patch, list[0].old, list[0].likes], [1, 'Creador1', '7.42', false, 0]);
  assert.equal((await s.call('GET', `/api/guides?hero=${ids.pudge}`)).body.list.length, 0);
  assert.deepEqual((await s.call('GET', '/api/search?q=creadór')).body.list.map((p: any) => [p.name, p.guides]), [['Creador1', 1]]);
  assert.equal((await s.call('GET', '/api/search?q=%25%25')).body.list.length, 0);
});
test('one like per account, even many at once, and never on your own guide', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'), c = await s.join('Lector2'), g = (await s.call('POST', '/api/guides', a.token, guide())).body.id;
  assert.equal(err(await s.call('POST', `/api/guides/${g}/like`)), '401 login');
  assert.equal(err(await s.call('POST', `/api/guides/${g}/like`, a.token)), '403 ownLike');
  await Promise.all([b, b, b, c, c].map((x) => s.call('POST', `/api/guides/${g}/like`, x.token)));
  assert.equal((await s.call('GET', `/api/guides/${g}`, b.token)).body.likes, 2);
  assert.deepEqual((await s.call('DELETE', `/api/guides/${g}/like`, b.token)).body, { liked: false, likes: 1 });
  await s.call('POST', '/api/me/delete', c.token, { password: 'a long password' });
  assert.equal((await s.call('GET', `/api/guides/${g}`)).body.likes, 0, 'a deleted account takes its likes along');
});
test('order and filters: most liked, newest, role, current patch', async () => {
  const s = await start(), a = await s.join('Creador1', { code: 'test-owner-code' }), b = await s.join('Lector1');
  s.world.patch = '7.41'; const old = (await s.call('POST', '/api/guides', a.token, guide({ title: 'Guía del parche viejo' }))).body.id;
  s.world.patch = '7.42'; s.later(HOUR); const now = (await s.call('POST', '/api/guides', a.token, guide({ title: 'Guía del parche nuevo', pos: 4, body: `${guide().body} Otra.` }))).body.id;
  await s.call('POST', `/api/guides/${old}/like`, b.token);
  const get = async (q: string) => (await s.call('GET', `/api/guides?hero=${ids.invoker}${q}`)).body.list.map((x: any) => x.id);
  assert.deepEqual(await get(''), [old, now]); assert.deepEqual(await get('&sort=new'), [now, old]); assert.deepEqual(await get('&pos=2'), [old]); assert.deepEqual(await get('&now=1'), [now]);
  assert.equal((await s.call('GET', `/api/guides/${old}`)).body.old, true, 'an older patch is marked');
  await s.call('PUT', `/api/guides/${old}`, a.token, guide({ title: 'Guía del parche viejo 2' }));
  assert.equal((await s.call('GET', `/api/guides/${old}`)).body.old, true, 'fixing a typo does not make it current');
  await s.call('PUT', `/api/guides/${old}`, a.token, guide({ title: 'Guía del parche viejo 2', checked: true }));
  assert.equal((await s.call('GET', `/api/guides/${old}`)).body.old, false, 'the author said it holds on the new patch');
});
test('a later patch never changes what a guide says: talents and items keep the names the author saw', async () => {
  let f = facts; const s = await start({ facts: () => f }), a = await s.join('Creador1'), h = facts.heroes.find((x) => x.id === ids.invoker)!;
  const g = (await s.call('POST', '/api/guides', a.token, guide({ build: { order: '', tal: [1, null, null, null], items: { start: [], early: [], core: ['blink'], late: [] } } }))).body.id;
  f = { ...facts, items: Object.fromEntries(Object.entries(facts.items).filter(([k]) => k !== 'blink')), heroes: facts.heroes.map((x) => (x.id === h.id ? { ...x, tal: [[...x.tal[0]].reverse(), ...x.tal.slice(1)] as typeof x.tal } : x)) };
  const { build } = (await s.call('GET', `/api/guides/${g}`)).body;
  assert.deepEqual([build.names.tal[0].es, build.names.items.blink.es], [h.tal[0][1].es, facts.items.blink.es]);
});
test('new accounts: one guide a day and no links until three days old or verified', async () => {
  const s = await start(), a = await s.join('Creador1');
  const r = await s.call('POST', '/api/guides', a.token, guide({ videos: [YT] }));
  assert.equal(err(r), '403 young'); assert.equal(r.body.from, (s.clock.t + AGE) / 1000);
  assert.equal(err(await s.call('PATCH', '/api/me', a.token, { channels: ['youtube.com/@test'] })), '403 young');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide())), '200 ok');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide())), '409 twice');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ hero: ids.pudge }))), '429 limitGuides');
  s.later(AGE);
  const g = (await s.call('POST', '/api/guides', a.token, guide({ hero: ids.pudge, videos: [YT, 'https://vm.tiktok.com/ZMabcdef/', 'twitch.tv/videos/123456789', `${YT}?t=5`] }))).body.id;
  const v = (await s.call('GET', `/api/guides/${g}`)).body.videos;
  assert.deepEqual(v.map((x: any) => [x.p, x.thumb]), [['youtube', 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'], ['tiktok', 'https://p16-sign.tiktokcdn-us.com/x.jpg'], ['twitch', null]], 'the same video once, and no picture from other places');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ hero: 1, videos: ['https://evil.example/watch?v=dQw4w9WgXcQ'] }))), '422 video');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ hero: 1, videos: ['https://youtu.be/AAAAAAAAAAA'] }))), '422 gone');
  assert.equal((await s.call('PATCH', '/api/me', a.token, { channels: ['youtube.com/@test'] })).body.photo, 'https://yt3.googleusercontent.com/pic=s900');
  await s.call('POST', '/api/guides', a.token, guide({ hero: 2 })); await s.call('POST', '/api/guides', a.token, guide({ hero: 3 }));
  assert.equal((await s.call('POST', '/api/guides', a.token, guide({ hero: 4 }))).body.max, LIMITS.guides);
});
test('comments: filter, daily limit, no copies, no floods, and the author can delete theirs', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'), g = (await s.call('POST', '/api/guides', a.token, guide())).body.id;
  const say = (t: string, x = b) => s.call('POST', `/api/guides/${g}/comments`, x.token, { body: t });
  assert.equal(err(await say('Buena guía')), '200 ok'); assert.equal(err(await say('Otra cosa')), '429 fast'); s.later(20_000);
  assert.equal(err(await say('BUENA guía')), '409 twice'); assert.equal(err(await say('mira algo.com')), '422 link'); assert.equal(err(await say('5h1t guide')), '422 words');
  for (let i = 0; i < LIMITS.commentsNew - 1; i++) { assert.equal(err(await say(`Comentario ${i}`)), '200 ok'); s.later(20_000); }
  assert.equal(err(await say('Uno más')), '429 limitComments');
  const list = (await s.call('GET', `/api/guides/${g}`, b.token)).body; assert.equal(list.comments, LIMITS.commentsNew); assert.equal(list.list.length, LIMITS.commentsNew);
  assert.equal(err(await s.call('DELETE', `/api/comments/${list.list[0].id}`, a.token)), '404 none'); assert.equal(err(await s.call('DELETE', `/api/comments/${list.list[0].id}`, b.token)), '200 ok');
});
test('following: one notice per new guide, only once it can be read', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'), o = await s.join('Jefe', { code: 'test-owner-code' });
  assert.equal(err(await s.call('POST', '/api/users/Lector1/follow', b.token)), '403 self');
  await s.call('POST', '/api/users/creador1/follow', b.token); await s.call('POST', '/api/users/creador1/follow', b.token);
  const g = (await s.call('POST', '/api/guides', a.token, guide({ title: 'El caballero negro del mid' }))).body;
  assert.equal(g.state, 'review'); assert.equal((await s.call('GET', '/api/state', b.token)).body.unread, 0);
  assert.equal((await s.call('GET', `/api/guides/${g.id}`, b.token)).status, 404); assert.equal((await s.call('GET', `/api/guides/${g.id}`, a.token)).status, 200);
  const q = (await s.call('GET', '/api/owner/queue', o.token)).body.list; assert.deepEqual(q.map((x: any) => [x.kind, x.id, x.state]), [['guide', g.id, 'review']]);
  await s.call('POST', '/api/owner/act', o.token, { action: 'approve', kind: 'guide', ref: g.id });
  await s.call('PUT', `/api/guides/${g.id}`, a.token, guide());
  const n = (await s.call('GET', '/api/notices', b.token)).body.list; assert.deepEqual(n.map((x: any) => [x.kind, x.by, x.hero, x.pos]), [['guide', 'Creador1', ids.invoker, 2]]);
  assert.equal((await s.call('GET', '/api/users/creador1', b.token)).body.followers, 1);
  await s.call('POST', '/api/notices/read', b.token); assert.equal((await s.call('GET', '/api/state', b.token)).body.unread, 0);
});
test('numbers for the creator: views once a day per person, video taps, likes, followers per guide', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'); s.later(AGE);
  const g = (await s.call('POST', '/api/guides', a.token, guide({ videos: [YT] }))).body.id;
  for (const t of [a.token, b.token, b.token, null, null]) { await s.call('POST', `/api/guides/${g}/view`, t); await s.call('POST', `/api/guides/${g}/click`, t, { i: 0 }); }
  await s.call('POST', `/api/guides/${g}/view`, null, {}, 'elsewhere');
  await s.call('POST', `/api/guides/${g}/like`, b.token); await s.call('POST', '/api/users/Creador1/follow', b.token, { guide: g });
  s.later(DAYS); await s.call('POST', `/api/guides/${g}/view`, b.token);
  const want = { views: 4, clicks: 2, views7: 4, clicks7: 2, likes: 1, likes7: 1, follows: 1, follows7: 1 };
  assert.deepEqual((await s.call('GET', '/api/mine', a.token)).body.list[0].stats, want);
  s.later(8 * DAYS); assert.deepEqual((await s.call('GET', '/api/mine', a.token)).body.list[0].stats, { ...want, views7: 0, clicks7: 0, likes7: 0, follows7: 0 });
  await s.app.tidyUp(); assert.equal((await s.db.q('select * from visits')).length, 0);
});
test('ranking: most total likes, most liked this week, new creators', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Creador2'), r = [await s.join('Lector1'), await s.join('Lector2'), await s.join('Lector3')];
  const g1 = (await s.call('POST', '/api/guides', a.token, guide())).body.id; for (const x of r) await s.call('POST', `/api/guides/${g1}/like`, x.token);
  s.later(31 * DAYS); const g2 = (await s.call('POST', '/api/guides', b.token, guide())).body.id; await s.call('POST', `/api/guides/${g2}/like`, r[0].token);
  const k = (await s.call('GET', '/api/ranking')).body;
  assert.deepEqual(k.top.map((p: any) => [p.name, p.likes]), [['Creador1', 3], ['Creador2', 1]]); assert.deepEqual(k.week.map((x: any) => [x.id, x.week]), [[g2, 1]]); assert.deepEqual(k.fresh.map((p: any) => p.name), ['Creador2']);
});
test('reports: five accounts with some age hide a guide, the owner decides, and decides once', async () => {
  const s = await start(), a = await s.join('Creador1'), g = (await s.call('POST', '/api/guides', a.token, guide())).body.id, r = [];
  for (let i = 0; i < 6; i++) r.push(await s.join(`Lector${i}`));
  const report = (x: any) => s.call('POST', '/api/report', x.token, { kind: 'guide', ref: g, reason: 'spam' }), seen = async () => (await s.call('GET', `/api/guides/${g}`)).status;
  for (const x of r) await report(x); assert.equal(await seen(), 200, 'brand-new accounts cannot take a guide down');
  s.later(AGE); for (let i = 0; i < 3; i++) await report(r[0]); assert.equal(await seen(), 404);
  const o = await s.join('Jefe', { code: 'test-owner-code' }), q = (await s.call('GET', '/api/owner/queue', o.token)).body.list; assert.equal(q[0].reports.length, 6);
  await s.call('POST', '/api/owner/act', o.token, { action: 'approve', kind: 'guide', ref: g }); assert.equal(await seen(), 200);
  for (const x of r) await report(x); assert.equal(await seen(), 200, 'already checked by a person');
});
test('owner tools: only the owner, and ban, verify, feature and delete do what they say', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'), o = await s.join('Jefe', { code: 'test-owner-code' }), act = (action: string, kind: string, ref: unknown, t = o.token) => s.call('POST', '/api/owner/act', t, { action, kind, ref });
  const g = (await s.call('POST', '/api/guides', a.token, guide())).body.id; await s.call('POST', `/api/guides/${g}/comments`, b.token, { body: 'Un comentario' });
  for (const p of ['queue', 'log']) assert.equal(err(await s.call('GET', `/api/owner/${p}`, b.token)), '403 owner');
  assert.equal(err(await act('ban', 'user', 'Creador1', b.token)), '403 owner'); assert.equal(err(await act('ban', 'user', 'Jefe')), '403 self');
  await act('verify', 'user', 'Creador1'); assert.equal((await s.call('GET', `/api/guides/${g}`)).body.by.verified, true);
  assert.equal(err(await s.call('PATCH', '/api/me', a.token, { channels: ['twitch.tv/test_1'] })), '200 ok', 'verified accounts may post links at once');
  await act('feature', 'guide', g); assert.equal((await s.call('GET', '/api/home')).body.featured.id, g);
  await act('ban', 'user', 'Creador1');
  assert.equal((await s.call('GET', `/api/guides/${g}`)).status, 404); assert.equal((await s.call('GET', '/api/home')).body.featured, null); assert.equal((await s.call('GET', '/api/users/Creador1')).status, 404);
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide())), '401 login'); assert.equal(err(await s.call('POST', '/api/login', null, { name: 'Creador1', password: 'a long password' })), '403 banned');
  await act('unban', 'user', 'Creador1'); assert.equal((await s.call('GET', `/api/guides/${g}`)).status, 200);
  await act('delete', 'guide', g); assert.equal((await s.call('GET', `/api/guides/${g}`)).status, 404); assert.equal((await s.call('GET', '/api/home')).body.featured, null);
  assert.deepEqual((await s.call('GET', '/api/owner/log', o.token)).body.list.map((x: any) => x.action), ['delete', 'unban', 'ban', 'feature', 'verify']);
});
test('blocking hides a person both ways of writing', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'), g = (await s.call('POST', '/api/guides', a.token, guide())).body.id;
  await s.call('POST', '/api/users/Creador1/block', b.token); assert.equal((await s.call('GET', `/api/guides?hero=${ids.invoker}`, b.token)).body.list.length, 0); assert.deepEqual((await s.call('GET', '/api/blocked', b.token)).body.list, ['Creador1']);
  await s.call('POST', '/api/users/Lector1/block', a.token); assert.equal(err(await s.call('POST', `/api/guides/${g}/comments`, b.token, { body: 'Hola a todos' })), '403 blocked');
});
test('nobody touches somebody else\'s guide, and guessing passwords is slowed down', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'), g = (await s.call('POST', '/api/guides', a.token, guide())).body.id;
  assert.equal(err(await s.call('PUT', `/api/guides/${g}`, b.token, guide())), '403 notYours'); assert.equal(err(await s.call('DELETE', `/api/guides/${g}`, b.token)), '403 notYours'); assert.equal((await s.call('GET', '/api/guides/1%27')).status, 404);
  for (let i = 0; i < LIMITS.logins; i++) await s.call('POST', '/api/login', null, { name: 'Creador1', password: `guess ${i} guess` }, `ip${i}`);
  assert.equal(err(await s.call('POST', '/api/login', null, { name: 'Creador1', password: 'a long password' }, 'x')), '429 limit');
});
test('only YouTube, Twitch and TikTok links, rebuilt from their id', () => {
  assert.deepEqual(video('https://www.youtube.com/watch?v=dQw4w9WgXcQ&list=x'), { p: 'youtube', id: 'dQw4w9WgXcQ', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' });
  assert.equal((video('youtube.com/shorts/dQw4w9WgXcQ') as any).id, 'dQw4w9WgXcQ'); assert.equal((video('https://clips.twitch.tv/Some-Clip_1') as any).p, 'twitch');
  for (const x of ['https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ', 'javascript:alert(1)', 'https://user@youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/"><script>', 'https://example.com', 'https://youtube.com:8080/watch?v=dQw4w9WgXcQ', '']) assert.equal(video(x), null, x);
  assert.equal(channel('https://www.twitch.tv/videos/1'), null); assert.equal(channel('tiktok.com/@some.one')?.url, 'https://www.tiktok.com/@some.one');
  assert.equal(picture('https://i.ytimg.com.evil.example/x.jpg'), null); assert.equal(picture('http://i.ytimg.com/x.jpg'), null);
});
test('skill orders follow the rules of the game for all heroes', () => {
  for (const h of facts.heroes) {
    let order = ''; for (const _ of levelsOf(h)) { const k = ['R', 'T', 'Q', 'W', 'E'].find((x) => canTake(h, order, x)); if (!k) break; order += k; }
    assert.ok(order.length >= 18, `${h.name}: ${order}`); assert.equal(buildProblem(h, { ...emptyBuild(), order }, facts.items), null);
  }
  const p = facts.heroes.find((h) => h.key === 'pudge')!; for (const bad of ['QQ', 'QWQR', 'QWEQEQR'.replace('R', 'T'), 'X', 'qw']) assert.equal(buildProblem(p, { ...emptyBuild(), order: bad }, facts.items), 'order', bad);
  assert.equal(buildProblem(p, { ...emptyBuild(), items: { ...emptyBuild().items, core: ['toString'] } }, facts.items), 'items');
});
test('the game file has the structure Dota 2 saves, and no character it chokes on', () => {
  const hero = facts.heroes.find((h) => h.key === 'pudge')!;
  const f = buildFile({ hero, title: 'Mi "guía"\\', pos: 4, patch: '7.42', by: 'Creador1', url: 'https://x/g/1', at: 1_797_978_963, build: { order: 'WQQEQRQWWT', tal: [1, null, null, 0], items: { start: ['tango', 'tango'], early: [], core: ['blink'], late: [] } } });
  assert.equal(f.name, 'pudge_1797978963.build');
  // Same reader as the game: "key" "value" or "key" { ... }.
  const tok = [...f.body.matchAll(/"([^"\n]*)"|([{}])/g)].map((m) => m[2] ?? { s: m[1] }); let i = 0;
  const read = (): any => { const out: [string, any][] = []; while (i < tok.length && tok[i] !== '}') { const k = (tok[i++] as any).s; if (tok[i] === '{') { i++; out.push([k, read()]); i++; } else out.push([k, (tok[i++] as any).s]); } return out; };
  const at = (x: any, k: string) => x.find((r: any) => r[0] === k)?.[1], g = at(read(), 'guidedata'); assert.equal(i, tok.length);
  assert.ok(!f.body.includes('\\')); assert.equal(at(g, 'Hero'), 'pudge'); assert.equal(at(g, 'Title'), "Mi 'guía'/"); assert.equal(at(g, 'Role'), '#DOTA_HeroGuide_Role_Support'); assert.equal(at(g, 'GuideFormatVersion'), '2');
  assert.deepEqual(at(at(at(g, 'ItemBuild'), 'Items'), '#DOTA_Item_Build_Starting_Items'), [['item', 'item_tango'], ['item', 'item_tango']]);
  const order = at(at(g, 'AbilityBuild'), 'AbilityOrder'); assert.deepEqual(order.slice(0, 3), [['1', 'pudge_rot'], ['2', 'pudge_meat_hook'], ['3', 'pudge_meat_hook']]);
  assert.deepEqual(order.slice(-2).map((r: any) => r[0]), ['27', '30']); assert.equal(order.at(-2)[1], hero.tal[0][1].code);
});
test('feedback: anybody can write, only the owner reads, a few a day, and nothing odd gets stored', async () => {
  const s = await start(), boss = await s.join('Jefa', { code: 'test-owner-code' }), ana = await s.join('Ana_Test');
  const say = (b: object, token?: string | null, who?: string) => s.call('POST', '/api/feedback', token, { kind: 'error', text: 'El talento del nivel 15 no es ese', lang: 'es', ...b }, who);
  assert.equal(err(await say({ about: { hero: ids.pudge, tab: 1, patch: '7.42', data: 1797000000, extra: '<script>' } })), '200 ok');
  assert.equal(err(await say({ kind: 'idea', text: 'Me gustaría ver los objetos neutrales', about: { hero: 99999, tab: 'x', patch: 'DROP TABLE' } }, ana.token)), '200 ok');
  for (const b of [{ kind: 'ad' }, { text: 'no' }, { text: 'a'.repeat(1001) }]) assert.match(err(await say(b)), /^4(00|22)/);
  assert.match(err(await s.call('GET', '/api/owner/feedback', null)), /^40[13]/); assert.match(err(await s.call('GET', '/api/owner/feedback', ana.token)), /^403/);
  const got = (await s.call('GET', '/api/owner/feedback', boss.token)).body; assert.equal(got.open, 2);
  const idea = got.list.find((x: any) => x.kind === 'idea'), bug = got.list.find((x: any) => x.kind === 'error');
  assert.deepEqual([bug.about, bug.by ?? null, idea.by?.name ?? idea.by], [{ hero: ids.pudge, tab: 1, patch: '7.42', data: 1797000000 }, null, 'Ana_Test']); assert.deepEqual(idea.about, {});
  assert.match(err(await s.call('POST', `/api/owner/feedback/${bug.id}`, ana.token, { done: true })), /^403/); assert.equal(err(await s.call('POST', `/api/owner/feedback/${bug.id}`, boss.token, { done: true })), '200 ok');
  assert.equal((await s.call('GET', '/api/owner/feedback', boss.token)).body.open, 1);
  for (let i = 0; i < LIMITS.feedback; i++) assert.equal((await say({}, null, 'one-phone')).status, 200, `number ${i}`); assert.equal((await say({}, null, 'one-phone')).status, 429); s.later(DAYS); assert.equal((await say({}, null, 'one-phone')).status, 200);
  assert.equal(err(await s.call('POST', '/api/me/delete', ana.token, { password: 'a long password' })), '200 ok'); assert.ok(!JSON.stringify((await s.call('GET', '/api/owner/feedback', boss.token)).body).includes('Ana_Test'), 'the name goes with the account');
});
test('invitations: a personal link counts the friends who joined, never who they are, and gives nothing', async () => {
  const s = await start(), ana = await s.join('Ana_Test'); assert.deepEqual((await s.call('GET', '/api/invite', ana.token)).body, { friends: 0 }); assert.match(err(await s.call('GET', '/api/invite')), /^401/);
  const page = (await s.call('GET', '/api/invite/ana_test')).body; assert.equal(page.name, 'Ana_Test'); assert.ok(!('friends' in page)); assert.equal((await s.call('GET', '/api/invite/nadie_aqui')).status, 404);
  const beto = await s.join('Beto_Test', { from: 'ANA_test' }); await s.join('Caro_Test', { from: 'nadie_aqui' }); await s.join('Dani_Test');
  assert.deepEqual((await s.call('GET', '/api/invite', ana.token)).body, { friends: 1 }); assert.ok(beto.token, 'a wrong or missing name never stops a sign-up');
  assert.equal(err(await s.call('POST', '/api/me/delete', ana.token, { password: 'a long password' })), '200 ok'); assert.equal((await s.call('GET', '/api/state', beto.token)).body.me.name, 'Beto_Test');
});
