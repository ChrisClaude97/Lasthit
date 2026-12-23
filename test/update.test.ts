import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Base } from '../pipeline/base';
import { renew, translate } from '../pipeline/base';
import { fetchRanked, type ProPlayer, type RankedMatch } from '../pipeline/fetch';
import { readJson, stamp } from '../pipeline/files';
import { newest, noted, order, patchNotes } from '../pipeline/notes';
import { github, notify, type Hub } from '../pipeline/notify';
import { disk } from '../pipeline/static';
import { due, ENOUGH, fail, FILES, update, type Files, type World } from '../pipeline/update';
import { roleLevels, words, type Valve } from '../pipeline/valve';
import type { Status } from '../src/types';

/** A pretend patch 99.1 on top of today's real game files: one hero new, one item new, one item gone, one skill renamed. */
const HOUR = 3600, OLD = '99.0', NEW = '99.1', REL = 4_000_000_000, SINCE = REL - 30 * 86400;
const real: Record<string, any> = Object.fromEntries(['abilities', 'ability_ids', 'hero_abilities', 'heroes', 'items', 'patch', 'patchnotes'].map((f) => [f, disk(f)]));
const base0: Base = readJson(FILES.base);
const world0 = { ...real, patch: [...real.patch, { name: OLD, date: new Date(SINCE * 1000).toISOString() }], patchnotes: { ...real.patchnotes, '99_0': { heroes: {}, items: {}, general: [] } } };
const axe = base0.heroes.find((h) => h.key === 'axe'), skill = real.ability_ids[axe.ab[0].id], GONE = 'dagon', HERO = 9999;
const world1 = {
  ...world0, patch: [...world0.patch, { name: NEW, date: new Date(REL * 1000).toISOString() }],
  abilities: { ...real.abilities, [skill]: { ...real.abilities[skill], dname: 'Big Shout' } },
  heroes: { ...real.heroes, [HERO]: { ...real.heroes[axe.id], id: HERO, name: 'npc_dota_hero_tester', localized_name: 'Tester' } },
  hero_abilities: { ...real.hero_abilities, npc_dota_hero_tester: real.hero_abilities.npc_dota_hero_axe },
  items: { ...real.items, test_blade: { dname: 'Test Blade', cost: 3000, created: true, components: ['blink', null], abilities: [{ type: 'active', title: 'x', description: 'x' }] } },
  patchnotes: { ...world0.patchnotes, '99_1': { heroes: { axe: { [skill]: ['Renamed'] } }, items: { [GONE]: ['Item removed from the game'], test_blade: ['New Item'] }, general: [] } },
};
const T = (rows: [string, string][]) => new Map(rows.map(([a, b]) => [a.toLowerCase(), b]));
const say = (patch: string): Valve => ({
  heroes: T([['npc_dota_hero_tester:n', 'Tester']]), hero: async () => ({ cx: 2, roles: [['Carry', 3]] }),
  ab: { en: T([[`dota_tooltip_ability_${skill}`, 'Big Shout']]), es: T([[`dota_tooltip_ability_${skill}`, 'Gran Grito'], ['dota_tooltip_ability_item_test_blade', 'Hoja de Prueba']]) },
  notes: { en: T([[`DOTA_Patch_${patch.replace('.', '_')}_axe_${skill}`, 'Now louder'], [`DOTA_Patch_${patch.replace('.', '_')}_axe_talent`, 'Level 10 Talent +5 to +6']]), es: T([[`DOTA_Patch_${patch.replace('.', '_')}_axe_${skill}`, 'Ahora se oye más']]) },
});
const dc = (w: Record<string, any>) => (f: string) => w[f];
const ids = base0.heroes.map((h) => h.id as number);
/** Ranked matches, newest first, `n` of them after `from`. Every hero shows up. */
const many = (n: number, from: number, to: number, extra: number[] = []): RankedMatch[] => { const all = [...ids, ...extra]; return Array.from({ length: n }, (_, i) => { const p = Array.from({ length: 10 }, (_, k) => all[(i * 7 + k * 13) % all.length]); return { t: Math.floor(to - ((to - from) * i) / n), rw: i % 2 === 0, rank: 45, d: 2400, r: p.slice(0, 5), e: p.slice(5) }; }).filter((m) => new Set([...m.r, ...m.e]).size === 10); };
const OBJ = [['npc_dota_badguys_tower1_mid', 700, null], ['CHAT_MESSAGE_ROSHAN_KILL', 1000, 2], ['CHAT_MESSAGE_MINIBOSS_KILL', 1200, 2], ['CHAT_MESSAGE_ROSHAN_KILL', 1500, 2], ['npc_dota_badguys_melee_rax_mid', 1700, null]].map(([k, t, team]) => ({ k, t, team })) as { t: number; k: string; team: number | null }[];
const pros = (n: number, from: number) => ({
  matches: Array.from({ length: n }, (_, i) => ({ m: from + i, rw: true, t: from + i * 60, d: 1800, tower: null, bans: [ids[20]], obj: OBJ })),
  players: Array.from({ length: n }, (_, i) => Array.from({ length: 10 }, (_, k): ProPlayer => ({ m: from + i, s: k < 5 ? k : 123 + k, h: ids[k], lane: [1, 2, 3, 3, 1][k % 5], role: [1, 2, 3, 3, 1][k % 5], gpm: 600 - 60 * (k % 5), xpm: 500, nw: 9000, g: Array.from({ length: 31 }, (_, x) => x * 500), lh: Array.from({ length: 31 }, (_, x) => x * 7), dn: Array(11).fill(1), xp: Array.from({ length: 11 }, (_, x) => x * 500), gr: { 0: 600, 12: 3000, 13: 9000 }, stacks: 0, neutrals: 0, td: 0, tk: 0, rk: 0, tp: 0.5, obs: 0, sen: 0, dmg: { null: 100 }, ab: null, buy: `blink:700,${GONE}:900`, wards: null }))).flat(),
});
/** The day before the patch: everything is 99.0 and in order. */
const start = async (): Promise<Files> => {
  const at = REL - 5 * HOUR, blank: Status = { schema: 1, checkedAt: at - 30 * HOUR, ok: true, at: 0, patch: OLD, notes: '', live: { id: OLD, latest: OLD, first: 0, seen: 0, pro: 0 }, log: [] };
  const files: Files = { ...(Object.fromEntries(Object.entries(FILES).map(([k, f]) => [k, readJson(f)])) as unknown as Files), status: blank };
  files.previous = stamp({ ...files.previous, patch: '98.9', fills: OLD });
  files.snapshot = { ...files.snapshot, patch: { id: OLD, latest: OLD, since: SINCE }, generatedAt: at - 30 * HOUR, sources: { ranked: { ...files.snapshot.sources.ranked, matches: 2000 }, pro: { ...files.snapshot.sources.pro, matches: 40 } } };
  const r = await update(put({ files, now: at })); assert.ok(r.files.snapshot, JSON.stringify(r.rows)); return { ...files, ...r.files };
};
const put = (o: Partial<World> & { files: Files; now: number }): World => ({
  least: 1000, dc: dc(world0), valve: async () => say(OLD), patches: async () => [{ patch: OLD, n: 40, first: SINCE + 60 }], pro: async (p) => (p === OLD ? pros(40, SINCE + 60) : pros(5, REL + 9 * HOUR)),
  ranked: async (want, since, until = Infinity) => many(2000, REL - 40 * HOUR, o.now).filter((m) => m.t >= since && m.t < until).slice(0, want), missing: async () => [], ...o,
});
const inbox = () => { const list: { n: number; title: string; label: string; open: boolean; body: string[] }[] = []; const hub: Hub = { list: async (l) => list.filter((x) => x.open && x.label === l).map((x) => ({ number: x.n, title: x.title })), open: async (title, body, label) => { list.push({ n: list.length + 1, title, label, open: true, body: [body] }); return list.length; }, comment: async (n, b) => { list[n - 1].body.push(b); }, close: async (n) => { list[n - 1].open = false; } }; return { list, hub }; };

test('patch numbers and Valve text files are read right', () => {
  assert.deepEqual(['7.42a', '7.43', '7.42', '7.9'].sort((a, b) => order(a) - order(b)), ['7.9', '7.42', '7.42a', '7.43']); assert.equal(newest(['7.42', '7.42b', '7.42a']), '7.42b');
  const w = words('"lang"{\n\t"DOTA_Tooltip_ability_X"\t"Uno\u00a0dos"\n\t"dota_tooltip_ability_x"\t"otro"\r\n\t"DOTA_Tooltip_ability_y""a \\"b\\"<br>c"\n', 'dota_tooltip_ability_'); assert.deepEqual([...w], [['dota_tooltip_ability_x', 'Uno dos'], ['dota_tooltip_ability_y', 'a "b" c']]);
  assert.deepEqual(roleLevels('\t"Role"\t"Carry,Escape"\n\t"Rolelevels"\t"3,1"\n\t"Complexity"\t"2"'), { cx: 2, roles: [['Carry', 3], ['Escape', 1]] }); assert.equal(roleLevels('"Role" "Carry"'), null);
  assert.equal(translate('+15% Slow for 3s', '+{s:a}%% Slow for {s:b}s', '{s:b} s de +{s:a} %% de lentitud'), '3 s de +15 % de lentitud'); assert.equal(translate('+15 Other', '+{s:a} Damage', 'x'), null);
  assert.equal(noted(say(NEW)), NEW);
});
test('the same game files give exactly the facts we already have', async () => {
  const { base, news } = await renew(base0, dc(real), say(OLD)); assert.deepEqual(news, { heroes: [], items: [], gone: [], english: [], review: [], stop: [], later: [] });
  assert.deepEqual(base.heroes.map((h) => [h.id, h.name, h.ab.map((a: any) => [a.id, a.es]), h.tal.map((t: any) => t.map((x: any) => [x.id, x.es]))]), base0.heroes.map((h) => [h.id, h.name, h.ab.map((a: any) => [a.id, a.es]), h.tal.map((t: any) => t.map((x: any) => [x.id, x.es]))])); assert.deepEqual(Object.keys(base.items), Object.keys(base0.items));
});
test('the hourly look writes nothing when nothing is new, and the daily round is due once a day from 9:00 UTC', async () => {
  const files = await start(), now = files.snapshot.generatedAt; const r = await update(put({ files, now: now + HOUR / 2 }));
  assert.deepEqual([r.files, r.news], [{}, []]);
  const day = 86400 * 20000; assert.equal(due(day + 9.4 * HOUR, day + 23 * HOUR), false); assert.equal(due(day + 9.4 * HOUR, day + 32 * HOUR), false); assert.equal(due(day + 9.4 * HOUR, day + 33.1 * HOUR), true);
});
test('a whole patch change: seen, waiting, a failure, the switch, and the owner told once about each', async () => {
  let files = await start(); const { list, hub } = inbox(), told: string[] = [], hold = files.snapshot;
  const go = async (o: Partial<World> & { now: number }) => { const r = await update(put({ files, ...o })); files = { ...files, ...r.files }; told.push(...(await notify({ news: r.news, review: r.review, status: files.status }, hub))); return r; };
  // 1. Valve's files know the patch before OpenDota does.
  let r = await go({ now: REL + HOUR, valve: async () => say(NEW) });
  assert.deepEqual([files.status.live.id, files.status.live.seen, files.status.wait, files.status.live.first], [NEW, REL + HOUR, 'facts', 0]); assert.equal(files.snapshot, hold); assert.equal(files.notes.patch, NEW); assert.deepEqual(files.notes.heroes[axe.id].map((n) => [n.on, n.es]), [['Q', 'Ahora se oye más'], ['talent', 'Level 10 Talent +5 to +6']]);
  assert.deepEqual(r.news, [{ at: REL + HOUR, k: 'patch', id: NEW, first: 0 }]); assert.ok(list[0].title.includes(NEW) && list[0].body[0].includes('2096-10-02'));
  assert.deepEqual((await go({ now: REL + 2 * HOUR, valve: async () => say(NEW) })).files, {}, 'an hour later there is nothing to add');
  // 2. The game files arrive, but there are too few matches. The old numbers stay, clean of the new patch's matches.
  const two = [{ patch: NEW, n: 5, first: REL + 9 * HOUR }, { patch: OLD, n: 40, first: SINCE + 60 }], seen = { dc: dc(world1), valve: async () => say(NEW), patches: async () => two };
  files.snapshot = { ...files.snapshot, sources: { ...files.snapshot.sources, ranked: { ...files.snapshot.sources.ranked, to: REL + 60 } } };
  await go({ now: REL + 10 * HOUR, ...seen }); const few = files.status.live.ranked!;
  assert.deepEqual([files.status.wait, files.status.live.pro, files.status.soon], ['matches', 5, [{ id: HERO, key: 'tester', name: 'Tester' }]]); assert.ok(few > 0 && few < ENOUGH); assert.equal(files.snapshot.patch.id, OLD); assert.ok(files.snapshot.sources.ranked.to < REL);
  // 3. Enough matches, but a check fails: the good data stays and the owner hears about it.
  const good = files.snapshot, lots = { ...seen, ranked: async (want: number, since: number, until = Infinity) => many(ENOUGH + 5000, REL + 1, REL + 20 * HOUR, [HERO]).filter((m) => m.t >= since && m.t < until).slice(0, want) };
  const bad = { ...lots, pro: async (p: string) => (p === OLD ? { ...pros(40, SINCE + 60), players: pros(40, SINCE + 60).players.slice(1) } : pros(5, REL + 9 * HOUR)) };
  r = await go({ now: REL + 20 * HOUR, ...bad }); assert.ok(!files.status.ok && files.status.fail!.what.includes('ten per match')); assert.equal(files.snapshot, good); assert.equal(files.static.patch, OLD); assert.deepEqual([files.status.at, files.status.patch], [good.generatedAt, OLD]);
  r = await go({ now: REL + 24 * HOUR, ...bad }); assert.deepEqual(r.news, [], 'the same failure is told once');
  // Ranked matches come first; the first pro match can take a week. The switch must work with none.
  const none = await update(put({ files, now: REL + 26 * HOUR, ...lots, force: true, patches: async () => [{ patch: OLD, n: 40, first: SINCE + 60 }], pro: async (p: string) => (p === OLD ? pros(40, SINCE + 60) : pros(0, 0)) }));
  assert.deepEqual([none.files.snapshot?.patch.id, none.files.snapshot?.sources.pro.matches, none.files.snapshot?.game?.first], [NEW, 0, {}], JSON.stringify(none.rows)); assert.ok(!/null,null/.test(JSON.stringify(none.files.snapshot)));
  // 4. The switch: win rates move together, the old pro games stay apart with their own patch.
  await go({ now: REL + 28 * HOUR, ...lots });
  assert.deepEqual([files.snapshot.patch.id, files.static.patch, files.previous.patch, files.previous.fills, files.previous.source.matches, files.snapshot.sources.pro.matches], [NEW, NEW, OLD, NEW, 40, 5]); assert.ok(files.snapshot.sources.ranked.from >= REL && files.snapshot.sources.ranked.matches >= ENOUGH);
  assert.equal(files.status.fail, undefined); assert.equal(files.status.wait, undefined);
  const a = files.static.heroes.find((h) => h.id === axe.id)!, n = files.static.heroes.find((h) => h.id === HERO)!;
  assert.deepEqual([a.ab[0].en, a.ab[0].es, a.ab[1].es], ['Big Shout', 'Gran Grito', axe.ab[1].es]); assert.deepEqual([n.name, n.cx, files.snapshot.heroes[HERO].items, files.previous.heroes[HERO]], ['Tester', 2, undefined, undefined]);
  assert.ok(!files.static.items[GONE] && files.previous.gone[GONE]); assert.deepEqual([files.static.items.test_blade.es, files.static.items.test_blade.of], ['Hoja de Prueba', ['blink']]);
  assert.deepEqual(files.previous.heroes[ids[0]].gone, [[GONE, 40]]);
  assert.deepEqual(files.status.log.map((e) => e.k), ['fixed', 'switch', 'fail', 'items', 'heroes', 'patch', 'data']); assert.deepEqual(list.map((x) => [x.label, x.open]), [['parche', false], ['por-revisar', true], ['fallo-de-datos', false]], told.join('\n'));
  assert.ok(list.flatMap((x) => x.body).every((b) => !/undefined|NaN|null/.test(b)));
  assert.deepEqual((await go({ now: REL + 28.5 * HOUR, ...lots })).files, {});
});
test('when Valve files are unclear about a known hero nothing changes; a new hero just waits for a person', async () => {
  const files = await start(), broken = (key: string) => ({ ...world1, hero_abilities: { ...world1.hero_abilities, [key]: { ...world1.hero_abilities[key as 'npc_dota_hero_axe'], abilities: ['generic_hidden'] } } });
  const ranked = async (w: number, s: number, u = Infinity) => many(ENOUGH + 5000, REL + 1, REL + 20 * HOUR).filter((m) => m.t >= s && m.t < u).slice(0, w), o = { files, now: REL + 20 * HOUR, valve: async () => say(NEW), ranked };
  let r = await update(put({ ...o, dc: dc(broken('npc_dota_hero_axe')) })); assert.ok(r.files.status!.fail!.what.includes('axe')); assert.ok(!r.files.snapshot && !r.files.static);
  r = await update(put({ ...o, dc: dc(broken('npc_dota_hero_tester')) })); assert.equal(r.files.snapshot!.patch.id, NEW); assert.deepEqual(r.files.status!.soon, [{ id: HERO, key: 'tester', name: 'Tester' }]); assert.ok(r.review.some((x) => x.includes('tester')));
});
test('OpenDota not answering: quiet on an hourly look, noted when data is due, told only after a day', async () => {
  const files = await start(), at = files.snapshot.generatedAt, down = { patches: async () => { throw new Error('OpenDota: HTTP 500'); } };
  assert.deepEqual((await update(put({ files, now: at + HOUR, ...down }))).files, {});
  let r = await update(put({ files, now: at + 25 * HOUR, ...down })); assert.ok(r.files.status!.fail && !r.news.length); const f2 = { ...files, ...r.files };
  r = await update(put({ files: f2, now: at + 31 * HOUR, ...down })); assert.deepEqual(r.news.map((e) => e.k), ['fail']); assert.equal(r.files.status!.fail!.since, at + 25 * HOUR);
  r = await update(put({ files: { ...f2, ...r.files }, now: at + 35 * HOUR })); assert.deepEqual(r.news.map((e) => e.k), ['data', 'fixed']); assert.equal(r.files.status!.fail, undefined);
});
test('a small patch (99.0a) refreshes the facts and keeps the older games', async () => {
  const files = await start(), w = { ...world0, abilities: world1.abilities, patchnotes: { ...world0.patchnotes, '99_0a': { heroes: { axe: { [skill]: ['x'] } }, items: {}, general: [] } } };
  const r = await update(put({ files, now: REL - HOUR, dc: dc(w), valve: async () => say('99.0a') }));
  assert.deepEqual([r.files.static!.patch, r.files.snapshot!.patch, r.files.status!.live.latest, r.files.previous!.patch], ['99.0a', { id: OLD, latest: '99.0a', since: SINCE }, '99.0a', '98.9']); assert.deepEqual(r.news.map((e) => e.k), ['letter', 'data']);
});
test('a short or empty answer from OpenDota never replaces good data, even when what arrived adds up', async () => {
  const files = await start(), good = files.snapshot, now = good.generatedAt + 30 * HOUR, old = good.sources.ranked.matches; assert.deepEqual([old, good.sources.pro.matches], [2000, 40]);
  const cases: [string, Partial<World>, RegExp][] = [
    ['no ranked matches', { ranked: async () => [] }, /only 0 ranked matches, the minimum is 1000/], ['half of the ranked matches', { ranked: async () => many(1200, SINCE + 60, now) }, /1200 ranked matches, but the last good data has 2000: at least 1800/],
    ['below the real minimum', { least: undefined, ranked: async () => many(ENOUGH - 1, SINCE + 60, now) }, /only 149999 ranked matches, the minimum is 150000/],
    ['no pro matches', { pro: async () => pros(0, 0) }, /0 of 40 arrived with their ten players/], ['half of the pro matches', { pro: async () => ({ ...pros(20, SINCE + 60), asked: 40 }) }, /20 of 40/],
    ['a pro list shorter than the last one', { patches: async () => [{ patch: OLD, n: 20, first: SINCE + 60 }], pro: async () => pros(20, SINCE + 60) }, /20 pro matches, but the last good data has 40: at least 36/],
    ['matches with nine players', { pro: async () => { const p = pros(40, SINCE + 60); return { ...p, players: p.players.filter((x) => x.s !== 0) }; } }, /0 of 40 arrived with their ten players/],
  ];
  for (const [name, o, why] of cases) {
    const r = await update(put({ files, now, ...o })); assert.deepEqual([r.files.snapshot, r.files.static, r.files.previous], [undefined, undefined, undefined], name);
    assert.equal(r.files.status!.ok, false, name); assert.match(r.files.status!.fail!.what, why, name); assert.equal(r.files.status!.at, good.generatedAt, `${name}: the date on screen is still the one of the good data`);
  }
  const one = await update(put({ files, now })); assert.equal(one.files.snapshot!.sources.ranked.matches, 2000); assert.equal(one.files.status!.ok, true);
});
test('one incomplete pro match in a hundred is left out and noted, without stopping the update', async () => {
  const files = await start(), p = pros(200, SINCE + 60), r = await update(put({ files, now: files.snapshot.generatedAt + 30 * HOUR, patches: async () => [{ patch: OLD, n: 200, first: SINCE + 60 }], pro: async () => ({ ...p, players: p.players.slice(1), asked: 200 }) }));
  assert.equal(r.files.snapshot!.sources.pro.matches, 199); assert.ok(r.review.some((x) => x.startsWith('1 de 200 partidas profesionales')));
});
test('ranked matches: an answer that comes cut or empty is an error, and the real end of the list is not', async () => {
  const line = (id: number) => `${REL + id} 1 45 2000 1,2,3,4,5 6,7,8,9,10`, table = (from: number, o: { short?: number; cut?: boolean; end?: number } = {}) => (async (q: string) => {
    if (q.startsWith('select max')) return [{ b: String(from + 1) }]; if (q.startsWith('select min(match_id) b')) return [{ b: String(o.end ?? 1) }];
    const below = Number(/match_id < (\d+)/.exec(q)![1]), n = Math.max(0, Math.min(100_000, o.short && below <= o.short ? 0 : below - (o.end ?? 1))), k = Math.min(n, 5), ids = Array.from({ length: k }, (_, i) => below - 1 - i);
    return [{ lo: n ? String(below - n) : null, n, k, s: k ? (o.cut ? ids.slice(1) : ids).map(line).join('|') : null }];
  }) as never;
  assert.equal((await fetchRanked(12, 0, Infinity, table(400_000))).length, 12); assert.equal((await fetchRanked(100, 0, Infinity, table(250_000))).length, 15, 'the list ends there');
  await assert.rejects(fetchRanked(100, 0, Infinity, table(400_000, { short: 200_001 })), /stopped early, with 10 of 100/); await assert.rejects(fetchRanked(12, 0, Infinity, table(400_000, { cut: true })), /came cut, 4 of 5/);
  await assert.rejects(fetchRanked(12, 0, Infinity, (async () => [{ b: null }]) as never), /came empty/);
});
test('undoing a round keeps the last good data and says why', () => {
  const s = { ...(readJson(FILES.status) as Status) }, r = fail({ ...s, checkedAt: 5 }, s, 5, 'The tests failed', { files: {}, news: [], review: [], rows: [] });
  assert.deepEqual([r.files.status!.ok, r.files.status!.fail, r.files.status!.at, r.news.length], [false, { since: 5, what: 'The tests failed', told: true }, s.at, 1]);
});
test('patch notes: longest names first, so one hero never gets the notes of another', () => {
  const files = readJson(FILES.static), v = say(NEW); v.notes.en = T([['dota_patch_99_1_shadow_shaman', 'a'], ['dota_patch_99_1_shadow_demon_2', 'b'], ['dota_patch_99_1_item_blink_2', 'c'], ['dota_patch_99_1_axe_info', 'no'], ['dota_patch_99_10_axe', 'no']]);
  const n = patchNotes(NEW, files, base0, [], v), of = (k: string) => n.heroes[files.heroes.find((h: any) => h.key === k).id];
  assert.deepEqual([of('shadow_shaman')?.[0].en, of('shadow_demon')?.[0].en, of('axe'), n.items.blink[0].en], ['a', 'b', undefined, 'c']);
});
test('notices use the GitHub API with the owner assigned', async () => {
  const calls: { url: string; o: any }[] = [], hub = github('me/app', 'tok', 'me', (async (url: string, o: any) => { calls.push({ url, o }); return { ok: true, json: async () => (o.method === 'GET' ? [] : { number: 7 }) }; }) as any);
  assert.equal(await hub.open('t', 'b', 'parche'), 7); assert.equal(calls[0].url, 'https://api.github.com/repos/me/app/issues'); assert.deepEqual(JSON.parse(calls[0].o.body), { title: 't', body: 'b', labels: ['parche'], assignees: ['me'] });
  await assert.rejects(github('a/b', 't', 'a', (async () => ({ ok: false, status: 403, text: async () => 'no' })) as any).list('x'), /403/);
});
