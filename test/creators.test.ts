import assert from 'node:assert/strict';
import test from 'node:test';
import { readJson } from '../pipeline/files';
import { AGE, LIMITS } from '../server/app';
import { channel, picture, video } from '../server/videos';
import { buildFile, buildProblem, canTake, emptyBuild, lettersOf, ladder, levelsFor, nextPoint, onlyPoints, MAX_SWAPS } from '../src/creators';
import { DAYS, facts, guide, HOUR, ids, mailOf, start, YT } from './server';

const err = (r: { status: number; body: any }) => `${r.status} ${r.body.error ?? 'ok'}`;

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
  const s = await start(), a = await s.join('Creador1', { boss: true }), b = await s.join('Lector1');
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
test('situational choices: what, against whom and why, checked one by one and kept with their names', async () => {
  let f = facts; const s = await start({ facts: () => f }), a = await s.join('Creador1', { boss: true }), h = facts.heroes.find((x) => x.id === ids.invoker)!, one = (over = {}) => ({ k: 'item', x: 'blade_mail', vs: [ids.pudge, 'phys'], why: 'Devuelve el daño', ...over });
  const post = (swaps: unknown, more = {}) => s.call('POST', '/api/guides', a.token, guide({ build: { ...emptyBuild(), swaps }, ...more })), bad = async (swaps: unknown) => { const r = await post(swaps); return [r.status, r.body.error, r.body.field].join(' '); };
  for (const x of [{ x: '' }, { x: 'toString' }, { k: 'max', x: 'R' }, { k: 'first', x: 'blade_mail' }, { k: 'tal', x: '41' }, { k: 'tal', x: '0' }]) assert.equal(await bad([one(x)]), '422 swap_what swaps', JSON.stringify(x));
  for (const vs of [[], ['nobody'], [99999], [ids.invoker], [1, 2, 3, 4, 5, 6]]) assert.equal(await bad([one({ vs })]), '422 swap_whom swaps', JSON.stringify(vs));
  assert.equal(await bad(Array(MAX_SWAPS + 1).fill(one())), '422 swap_many swaps'); assert.equal(await bad([one({ why: 'mira algo.com' })]), '422 link swaps'); assert.equal(await bad([one({ why: 's h i t' })]), '422 words swaps'); assert.equal(await bad([one({ why: 'x'.repeat(60) })]), '422 spaces swaps');
  for (const x of ['no', 5, { a: 1 }, [null, 'x', 7]]) { const r = await post(x, { title: `Invoker ${JSON.stringify(x)}` }); assert.equal(r.status, 200, JSON.stringify(x)); assert.equal((await s.call('GET', `/api/guides/${r.body.id}`)).body.build, null); await s.call('DELETE', `/api/guides/${r.body.id}`, a.token); }
  const g = (await post([one({ why: '  Devuelve   el daño ' }), { k: 'tal', x: '01', vs: ['magic'], why: '' }, { k: 'item', x: '', vs: [], why: ' ' }])).body.id, read = async () => (await s.call('GET', `/api/guides/${g}`)).body.build;
  const b = await read(); assert.deepEqual(b.swaps, [one(), { k: 'tal', x: '01', vs: ['magic'], why: '' }], 'an empty card is not kept'); assert.equal(b.names.items.blade_mail.es, facts.items.blade_mail.es); assert.deepEqual(b.names.swaps, [null, { en: h.tal[0][1].en, es: h.tal[0][1].es }]);
  f = { ...facts, items: Object.fromEntries(Object.entries(facts.items).filter(([k]) => k !== 'blade_mail')) }; assert.deepEqual(await read(), b, 'a later patch changes nothing in it');
  const held = await s.call('PUT', `/api/guides/${g}`, a.token, guide({ build: { ...emptyBuild(), swaps: [{ k: 'first', x: 'Q', vs: ['far'], why: 'El caballero negro pega fuerte' }] } })); assert.equal(held.status, 200); assert.equal((await s.db.q('select state from guides where id = $1', [g]))[0].state, 'review', 'a doubtful word here waits for a person too');
});
test('new accounts: one guide a day and no links until three days old or verified', async () => {
  const s = await start(), a = await s.join('Creador1');
  const r = await s.call('POST', '/api/guides', a.token, guide({ videos: [YT] }));
  assert.equal(err(r), '403 young'); assert.equal(r.body.from, (s.clock.t + AGE) / 1000);
  assert.equal(err(await s.call('PATCH', '/api/me', a.token, { channels: ['youtube.com/@test'] })), '403 young');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide())), '200 ok');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ body: 'Otro texto de prueba con más de cuarenta letras para que valga.' }))), '409 twice');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ hero: ids.pudge }))), '429 limitGuides');
  s.later(AGE);
  const g = (await s.call('POST', '/api/guides', a.token, guide({ hero: ids.pudge, videos: [YT, 'https://vm.tiktok.com/ZMabcdef/', 'twitch.tv/videos/123456789', `${YT}?t=5`] }))).body.id;
  const v = (await s.call('GET', `/api/guides/${g}`)).body.videos;
  assert.deepEqual(v.map((x: any) => [x.p, x.thumb]), [['youtube', 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'], ['tiktok', `/t/${g}/1?v=7234567890123456789`], ['twitch', null]], 'the same video once');
  assert.equal(await s.app.thumb(g, 1), 'https://p16-sign.tiktokcdn-us.com/x.jpg'); assert.equal(await s.app.thumb(g, 2), null, 'no picture from other places');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ hero: 1, videos: ['https://evil.example/watch?v=dQw4w9WgXcQ'] }))), '422 video');
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide({ hero: 1, videos: ['https://youtu.be/AAAAAAAAAAA'] }))), '422 gone');
  assert.equal((await s.call('PATCH', '/api/me', a.token, { channels: ['youtube.com/@test'] })).body.photo, 'https://yt3.googleusercontent.com/pic=s900');
  await s.call('POST', '/api/guides', a.token, guide({ hero: 2 })); await s.call('POST', '/api/guides', a.token, guide({ hero: 3 }));
  assert.equal((await s.call('POST', '/api/guides', a.token, guide({ hero: 4 }))).body.max, LIMITS.guides);
});
test('the daily number counts only guides that are out: failed tries, lost answers and deleted guides take nothing', async () => {
  const s = await start(), a = await s.join('Creador1'), post = (x: object = {}) => s.call('POST', '/api/guides', a.token, guide(x)), left = async () => (await s.call('GET', '/api/quota', a.token)).body;
  assert.deepEqual(await left(), { max: 1, why: null, edits: null, again: Date.UTC(new Date(s.clock.t).getUTCFullYear(), new Date(s.clock.t).getUTCMonth(), new Date(s.clock.t).getUTCDate() + 1) / 1000, list: [] });
  assert.equal(err(await post({ title: 'x' })), '422 short'); assert.equal(err(await post({ videos: [YT] })), '403 young'); assert.equal(err(await post({ title: 'GuiadepruebaMuse' })), '422 spaces');
  assert.equal(err(await post({ body: 'Estetextonotieneespaciosysellegaasidesdeelteclado' })), '422 spaces');
  assert.equal((await left()).why, null, 'four tries that failed take nothing');
  // The answer never reached them: the second try gets the same guide, not an error and not a copy.
  const [one, two] = await Promise.all([post(), post()]); assert.deepEqual([err(one), err(two)], ['200 ok', '200 ok']); assert.equal(one.body.id, two.body.id);
  const again = await post({ pos: 3 }); assert.equal(again.body.id, one.body.id); assert.equal((await s.call('GET', `/api/guides/${one.body.id}`)).body.pos, 3, 'what they sent last');
  assert.equal((await s.db.q('select 1 from guides')).length, 1);
  const full = await left(); assert.equal(full.why, 'limitGuides'); assert.deepEqual(full.list.map((g: any) => [g.id, g.hero]), [[one.body.id, ids.invoker]]);
  const no = await post({ hero: ids.pudge }); assert.deepEqual([err(no), no.body.max, no.body.again], ['429 limitGuides', 1, full.again]);
  assert.equal(err(await s.call('DELETE', `/api/guides/${one.body.id}`, a.token)), '200 ok'); assert.equal((await left()).why, null, 'deleting it gives the day back');
  assert.equal(err(await post({ hero: ids.pudge })), '200 ok'); s.later(DAYS); assert.equal((await left()).why, null);
  assert.equal((await s.call('GET', '/api/quota')).status, 401);
});
test('publishing and deleting over and over has its own stop, and followers hear only of the first ones', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'); await s.call('POST', '/api/users/Creador1/follow', b.token);
  for (let i = 0; i < LIMITS.posts; i++) { const r = await s.call('POST', '/api/guides', a.token, guide({ title: `Guía de prueba ${i}` })); assert.equal(err(r), '200 ok'); await s.call('PUT', `/api/guides/${r.body.id}`, a.token, guide({ title: `Guía de prueba ${i}b` })); assert.equal((await s.db.q('select 1 from notices')).length, 1, 'one notice, however many times'); await s.call('DELETE', `/api/guides/${r.body.id}`, a.token); }
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide())), '429 limitPosts'); assert.equal((await s.call('GET', '/api/quota', a.token)).body.why, 'limitPosts');
  s.later(DAYS); assert.equal(err(await s.call('POST', '/api/guides', a.token, guide())), '200 ok');
});
test('the changes of a day have their own stop, said before anybody writes', async () => {
  const s = await start(), a = await s.join('Creador1'), g = await s.call('POST', '/api/guides', a.token, guide()), edit = (i: number) => s.call('PUT', `/api/guides/${g.body.id}`, a.token, guide({ title: `Cambio número ${i}` })), left = async () => (await s.call('GET', '/api/quota', a.token)).body;
  for (let i = 0; i < LIMITS.edits; i++) { if (i === LIMITS.edits - 1) assert.equal((await left()).edits, null); assert.equal(err(await edit(i)), '200 ok'); }
  assert.equal((await left()).edits, 'limitEdits'); assert.equal(err(await edit(999)), '429 limitEdits'); assert.equal((await s.call('GET', `/api/guides/${g.body.id}`)).body.title, `Cambio número ${LIMITS.edits - 1}`, 'the guide stays as it was');
  s.later(DAYS); assert.equal((await left()).edits, null); assert.equal(err(await edit(1000)), '200 ok');
});
test('heroes and positions are kept in the account, cleaned, and nobody else sees them', async () => {
  const s = await start(), a = await s.join('Creador1'); assert.equal((await s.call('GET', '/api/state', a.token)).body.me.prefs, null);
  const r = await s.call('PATCH', '/api/me', a.token, { lang: 'en', prefs: { fav: [74, 14, 74, -1, 'x', 1.5], roles: [2, 9, 2] } });
  assert.deepEqual([r.body.prefs, r.body.lang], [{ fav: [74, 14], roles: [2] }, 'en']); assert.deepEqual((await s.call('GET', '/api/state', a.token)).body.me.prefs, { fav: [74, 14], roles: [2] });
  assert.equal(JSON.stringify((await s.call('GET', '/api/users/Creador1')).body).includes('prefs'), false);
  const k = await s.call('PATCH', '/api/me', a.token, { keys: { b: { '1ult': { code: 'Numpad1' }, '3back': { code: 'KeyG', ctrl: true, more: 'x' }, '9ult': { code: 'KeyA' }, '2bkb': { code: 'Escape' } }, bar: true, other: 'x'.repeat(5000) } });
  assert.deepEqual([k.body.keys, k.body.prefs], [{ b: { '1ult': { code: 'Numpad1' }, '3back': { code: 'KeyG', ctrl: true } }, bar: true }, { fav: [74, 14], roles: [2] }], 'only known keys, and the heroes stay'); assert.deepEqual((await s.call('GET', '/api/state', a.token)).body.me.keys, k.body.keys);
  // The row over the game: its place, its size, what it shows and its keys stay in the account, and nothing else gets in.
  const own = { b: { less: { code: 'NumpadSubtract' }, hide: { code: 'NumpadMultiply' } }, bar: true, over: { on: true, size: 125, x: -700, y: 420, show: ['power', 'ult'], till: { power: 20 }, own: true, all: true } }, o = await s.call('PATCH', '/api/me', a.token, { keys: { ...own, over: { ...own.over, junk: 'x' } } });
  assert.deepEqual([o.body.keys, (await s.call('GET', '/api/state', a.token)).body.me.keys], [own, own]);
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
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'), o = await s.join('Jefe', { boss: true });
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
  const o = await s.join('Jefe', { boss: true }), q = (await s.call('GET', '/api/owner/queue', o.token)).body.list; assert.equal(q[0].reports.length, 6);
  await s.call('POST', '/api/owner/act', o.token, { action: 'approve', kind: 'guide', ref: g }); assert.equal(await seen(), 200);
  for (const x of r) await report(x); assert.equal(await seen(), 200, 'already checked by a person');
});
test('owner tools: only the owner, and ban, verify, feature and delete do what they say', async () => {
  const s = await start(), a = await s.join('Creador1'), b = await s.join('Lector1'), o = await s.join('Jefe', { boss: true }), act = (action: string, kind: string, ref: unknown, t = o.token) => s.call('POST', '/api/owner/act', t, { action, kind, ref });
  const g = (await s.call('POST', '/api/guides', a.token, guide())).body.id; await s.call('POST', `/api/guides/${g}/comments`, b.token, { body: 'Un comentario' });
  for (const p of ['queue', 'log']) assert.equal(err(await s.call('GET', `/api/owner/${p}`, b.token)), '403 owner');
  assert.equal(err(await act('ban', 'user', 'Creador1', b.token)), '403 owner'); assert.equal(err(await act('ban', 'user', 'Jefe')), '403 self');
  await act('verify', 'user', 'Creador1'); assert.equal((await s.call('GET', `/api/guides/${g}`)).body.by.verified, true);
  assert.equal(err(await s.call('PATCH', '/api/me', a.token, { channels: ['twitch.tv/test_1'] })), '200 ok', 'verified accounts may post links at once');
  await act('feature', 'guide', g); assert.equal((await s.call('GET', '/api/home')).body.featured.id, g);
  await act('ban', 'user', 'Creador1');
  assert.equal((await s.call('GET', `/api/guides/${g}`)).status, 404); assert.equal((await s.call('GET', '/api/home')).body.featured, null); assert.equal((await s.call('GET', '/api/users/Creador1')).status, 404);
  assert.equal(err(await s.call('POST', '/api/guides', a.token, guide())), '401 login'); assert.equal(err(await s.call('POST', '/api/login', null, { email: mailOf('Creador1'), password: 'a long password' })), '403 banned');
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
  // Ten tries from one place, and twenty from everywhere together.
  const email = mailOf('Creador1'), guess = (i: number, who: string) => s.call('POST', '/api/login', null, { email, password: `guess ${i} guess` }, who);
  for (let i = 0; i < 10; i++) await guess(i, 'one place');
  assert.equal(err(await s.call('POST', '/api/login', null, { email, password: 'a long password' }, 'one place')), '429 limit'); assert.equal((await s.call('POST', '/api/login', null, { email, password: 'a long password' }, 'home')).status, 200);
  for (let i = 0; i < 10; i++) await guess(i, `ip${i}`);
  assert.equal(err(await s.call('POST', '/api/login', null, { email, password: 'a long password' }, 'x')), '429 limit');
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
    let order = ''; for (;;) { const k = ['R', 'Q', 'W', 'E'].find((x) => canTake(h, order, x)); if (!k) break; order += k; }
    assert.equal(order.length, h.key === 'invoker' ? 24 : h.key === 'winter_wyvern' ? 16 : 15, `${h.name}: ${order}`); assert.equal(buildProblem(h, { ...emptyBuild(), order }, facts.items), null);
    // Every level up to 25 is said: a point, attributes the game gives by itself, or only a talent.
    const l = ladder(h, order); assert.deepEqual(l.map((x) => x.level), Array.from({ length: 25 }, (_, i) => i + 1)); assert.deepEqual(l.filter((x) => x.talent).map((x) => x.level), [10, 15, 20, 25]);
    assert.equal(l.reduce((a, x) => a + x.at.length, 0), order.length); if (!['invoker', 'winter_wyvern'].includes(h.key)) assert.equal(l.filter((x) => x.auto).length, 7, h.name);
    assert.ok(l.slice(22).every((x) => !x.at.length && !x.auto)); assert.equal(nextPoint(h, order), null);
  }
  // Since 7.40 a talent costs no point: ten points before level 10, and the ultimate at 6, 12 and 18.
  const axe = facts.heroes.find((h) => h.key === 'axe')!; assert.deepEqual(levelsFor(axe, 'WEEQEREQQQWRWWR'), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 18]); assert.equal(onlyPoints('WEEQEREQQTQ'), 'WEEQEREQQQ');
  const p = facts.heroes.find((h) => h.key === 'pudge')!; for (const bad of ['QQ', 'QWQR', 'WQQEQRQWWT', 'X', 'qw']) assert.equal(buildProblem(p, { ...emptyBuild(), order: bad }, facts.items), 'order', bad);
  assert.equal(buildProblem(p, { ...emptyBuild(), items: { ...emptyBuild().items, core: ['toString'] } }, facts.items), 'items');
});
test('the game file has the structure Dota 2 saves, and no character it chokes on', () => {
  const hero = facts.heroes.find((h) => h.key === 'pudge')!;
  const f = buildFile({ hero, title: 'Mi "guía"\\', pos: 4, patch: '7.42', by: 'Creador1', url: 'https://x/g/1', made: 1_797_978_963, at: 1_798_058_469, build: { order: 'WQQEQRQWWT', tal: [1, null, null, 0], items: { start: ['tango', 'tango'], early: [], core: ['blink'], late: [] } } });
  assert.equal(f.name, 'pudge_1797978963.build'); assert.match(f.body, /"TimeUpdated"\t\t"0x000000006B2C31E5"/);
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
  const s = await start(), boss = await s.join('Jefa', { boss: true }), ana = await s.join('Ana_Test');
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
test('a TikTok video that nobody else can see is refused, and one TikTok says nothing about is not', async () => {
  const s = await start(), a = await s.join('Tomas'), link = (n: number) => `https://www.tiktok.com/@test/video/700000000000000000${n}`; s.later(AGE);
  for (const n of [4, 5, 6]) { const r = await s.call('POST', '/api/guides', a.token, guide({ videos: [YT, link(n)] })); assert.deepEqual([r.status, r.body.error, r.body.at], [422, 'gone', 1], `video ${n}`); }
  const ok = await s.call('POST', '/api/guides', a.token, guide({ videos: [link(1)] })); assert.equal(ok.status, 200, JSON.stringify(ok.body));
  // Another code, or a page that only asks to wait, is TikTok's problem and not the creator's.
  for (const n of [7, 9]) assert.equal((await s.call('PUT', `/api/guides/${ok.body.id}`, a.token, guide({ videos: [link(n)] }))).status, 200, `video ${n}`);
  assert.equal((await s.call('PUT', `/api/guides/${ok.body.id}`, a.token, guide({ videos: [link(4)] }))).status, 422); assert.equal((await s.call('GET', `/api/guides/${ok.body.id}`)).body.videos[0].id, '7000000000000000009', 'the guide keeps the video it had');
});
