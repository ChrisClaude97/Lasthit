import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { steps, type Game } from '../pipeline/steps';
import { MIN, THIN } from '../src/config';
import { strings } from '../src/i18n';
import { rolesIn, viewOf, type Side } from '../src/pick';
import { quickOf } from '../src/quick';
import { apart, coreShare, itemPlan, LATE, laneIs, type Plan } from '../src/stats';
import { stepText } from '../src/stepText';
import type { Snapshot, StaticData } from '../src/types';

const live: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), items = facts.items, DAY = 86400, END = 1_800_000_000;
const game = (won: boolean, buy: [string, number][], ago = 20): Game => ({ won, t: END - ago * DAY, first: new Map(buy) }), many = (n: number, g: (i: number) => Game) => Array.from({ length: n }, (_, i) => g(i)), run = (l: Game[]) => steps(l, items, () => false, END);
/** Drow as it is played: Dragon Lance long before Hurricane Pike, and a Force Staff only to finish it. */
const PIKE: [string, number][] = [['dragon_lance', 900], ['force_staff', 1430], ['hurricane_pike', 1450]], MANTA: [string, number][] = [['yasha', 800], ['manta', 1200]];

test('a piece somebody plays with is kept with its minute and what it ends in; one bought to finish the item is not', () => {
  const r = run([...many(30, (i) => game(i < 18, [...PIKE, ...MANTA])), ...many(10, () => game(false, [['dragon_lance', 960]]))]);
  assert.deepEqual(r.parts, [['yasha', 30, 18, 800, 'manta', 30], ['dragon_lance', 40, 18, 900, 'hurricane_pike', 30]]);
});
test('the big items that go together are counted in any order, with games, wins and the piece before each one', () => {
  const r = run([...many(25, (i) => game(i < 15, [...PIKE, ...MANTA, ['black_king_bar', 1900]])), ...many(22, (i) => game(i < 4, [['black_king_bar', 1000], ...PIKE, ...MANTA])), ...many(8, () => game(true, [...PIKE]))]);
  assert.equal(r.sets!.size, 3); assert.equal(r.sets!.of, 47); assert.equal(r.sets!.l.length, 1); const [x] = r.sets!.l; assert.deepEqual([x.n, x.w], [47, 19]);
  assert.deepEqual(new Map(x.k.map((k) => [k[0], k[2]])), new Map<string, string | undefined>([['manta', 'yasha'], ['hurricane_pike', 'dragon_lance'], ['black_king_bar', undefined]]));
});
test('with too few games for three items it says two, and with too few for two it says nothing', () => {
  const two = run(many(20, (i) => game(i < 10, [...PIKE, ...MANTA]))); assert.equal(two.sets!.size, 2); assert.equal(two.sets!.l[0].n, 20); assert.equal(run(many(19, () => game(true, [...PIKE, ...MANTA]))).sets, undefined);
});
test('a piece that the game ended on is not told as a finished item', () => { const r = run([...many(30, () => game(true, [['echo_sabre', 800], ['harpoon', 1500], ['black_king_bar', 1300]])), ...many(25, () => game(false, [['echo_sabre', 800], ['black_king_bar', 1300]]))]); assert.equal(r.sets!.l.length, 1); assert.ok(r.sets!.l[0].k.every((k) => k[0] !== 'echo_sabre')); });
test('the week says what clearly changed, stays quiet about luck and says when it cannot tell', () => {
  const bkb = (n: number, of: number, ago: number) => many(of, (i) => game(i % 2 === 0, i < n ? [['black_king_bar', 1300]] : [['blink', 900]], ago));
  const up = run([...bkb(20, 200, 20), ...bkb(50, 100, 3)]).week!; assert.deepEqual([up.a, up.b], [200, 100]); assert.deepEqual(up.l!.find((x) => x[0] === 'black_king_bar'), ['black_king_bar', 20, 50, 25, 1300]);
  assert.deepEqual(run([...bkb(60, 200, 20), ...bkb(33, 100, 3)]).week!.l, []); const few = run([...bkb(60, 200, 20), ...bkb(33, MIN.week - 1, 3)]).week!; assert.equal(few.l, undefined); assert.equal(few.b, MIN.week - 1);
  assert.equal(steps(many(80, () => ({ won: true, first: new Map() })), items, () => false).week, undefined, 'without dates it says nothing');
});
test('in the real data, no key piece bought by most is missing from the main list any more', () => {
  let pieces = 0; for (const h of facts.heroes) for (const side of ['ranked', 'pro'] as Side[]) for (const r of rolesIn(live, h.id, side)) {
    const v = viewOf(live, h.id, side, r.pos), p = itemPlan(v, items), where = `${h.name} ${side} ${r.pos}`, src = v?.items; if (!p || !src) continue;
    for (const [k, n, , at, to, done] of src.parts ?? []) { assert.ok(done <= n && items[to].of.includes(k), where); if (n / p.n < coreShare(r.pos) || at <= 720 || at > LATE) continue; pieces++; const e: Plan['main'][number] | undefined = p.main.find((x) => x.k === k); assert.ok(e, `${where} hides ${k}`); assert.ok(p.mid.includes(e)); if (e.into) { assert.equal(e.into, to); assert.equal(e.done, done); } }
    assert.ok(p.tail.every((e) => !e.into), where); assert.equal(new Set(p.main.map((e) => e.k)).size, p.main.length, where);
    if (src.sets) { assert.ok(src.sets.l.every((x) => x.n >= MIN.item && x.w <= x.n && x.k.length === src.sets!.size), where); assert.ok(src.sets.l.reduce((a, x) => a + x.n, 0) <= src.sets.of && src.sets.of <= src.n, where); }
    if (src.week) { assert.equal(src.week.a + src.week.b, src.n, where); assert.equal(!!src.week.l, src.week.a >= MIN.week && src.week.b >= MIN.week, where); }
  }
  // The data of before this block has no pieces at all, and the page still works with it.
  if (Object.values(live.heroes).some((h) => Object.values(h.rk?.by ?? {}).some((d) => d.items?.parts))) assert.ok(pieces > 50);
});
test('the first screen shows the lanes when no rival has 300 games, never with too few of them', () => {
  for (const h of facts.heroes) { const q = quickOf(live, h.id, items); if (q.vs.length && q.al.length) { assert.equal(q.lane, undefined, h.name); continue; } for (const [pos, l] of Object.entries(q.lane ?? {})) for (const [k, up] of [['bad', false], ['good', true]] as const) { assert.ok(l[k].length <= 3, h.name); for (const [id, n, gold] of l[k]) { assert.ok(id !== h.id && n >= THIN.lane && (up ? gold > 0 : gold < 0), `${h.name} ${pos}`); assert.notEqual(laneIs(gold, n, Number(pos)), up ? 'bad' : 'good'); } } }
  assert.equal(apart([20, 12], [20, 10]), 0); assert.ok(apart([600, 420], [700, 378]) > 0.15);
});
test('no page says any more that its advice was not reviewed, and both languages have the new words', () => {
  const all = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === 'data' ? [] : all(`${d}/${e.name}`)) : [`${d}/${e.name}`]));
  for (const f of all('src')) assert.doesNotMatch(readFileSync(f, 'utf8'), /Sin revisar para el parche|Not reviewed for patch/, f); for (const l of ['es', 'en'] as const) assert.ok(!('pending' in strings[l]) && stepText[l].piece('A', '3', '4').includes('A'));
  const page = readFileSync('src/hero/Items.tsx', 'utf8'); assert.ok(page.indexOf('<Routes') > 0 && page.indexOf('<Routes') < page.indexOf('<Week') && page.indexOf('<Week') < page.indexOf('<BuildLine')); assert.match(readFileSync('src/hero/Overview.tsx', 'utf8'), /<Routes hero=\{hero\} onSee.*\n\s*<Week hero=\{hero\} brief/);
});
