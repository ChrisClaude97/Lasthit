/**
 * One ranked game of theirs, point by point: what went well and what went badly, always with the number behind it. What they did goes next to players
 * of their own medal; the guide (7,000 MMR or more and pro) is only a reference. What OpenDota doesn't record is not said. Never a score.
 * LastHit's own suggestion is never held against them: if they bought it, played it well and lost, the mistake is LastHit's and it is written down as such.
 */
import { goods, lift, type Goods, type Piece } from '../build';
import { has, inside } from '../coach/shop';
import { BIG, MIN } from '../config';
import { viewOf, type Side } from '../pick';
import { fell, itemPlan, phaseOf } from '../stats';
import { big, keyOf, normOf, orderOf, picksOf, type Clash, type Facts, type Key, type Mine, type Order, type Took } from '../ten';
import type { HeroView, Norm, Snapshot } from '../types';

export type Code = 'lh0' | 'lh1' | 'lh2' | 'gpm' | 'dead0' | 'dead1' | 'dead2' | 'alone' | 'bkb' | 'key' | 'fight' | 'wards' | 'order' | 'build';
/** `v`: 1 went well, -1 went badly, 0 as usual, null when nobody can say. `z`: how far from usual, for the order. Half of the players of their medal are between the two of `q`. */
export interface Point { k: Code; v: 1 | 0 | -1 | null; z: number; mine?: number; usual?: number; q?: [number, number]; n?: number; /** Why there is no number: their medal has too few games, OpenDota didn't record it, or the game ended before. */ no?: 'medal' | 'record' | 'short' }
/** One expensive item they bought, next to when the guide has it. `is`: LastHit suggested it for this match, it is in the guide of the hero but not for this match, or it isn't there. */
export interface Bought { id: string; at: number; is: 'yes' | 'guide' | 'no'; high?: [at: number, n: number]; pro?: [at: number, n: number] }
/** What they bought against what LastHit suggests for that hero, position and enemies. `good`: followed and won. `play`: followed and lost, with something else that went badly (`cause`). `app`: followed, nothing of that went badly, and lost: LastHit's own mistake. `you`: most of it was something else, and lost. `free`: no verdict. */
export interface Build { side: Side; n: number; rows: Bought[]; v: 'good' | 'app' | 'play' | 'you' | 'free' | 'none'; cause?: Code; /** Suggested for that match, in time for it, and not bought. */ miss: { id: string; foe?: number }[]; /** Another item of the same hero in the guide, for the next time. */ other?: { id: string; share: number; n: number } }
/** A lost fight where they died right before an expensive item, or one that was won right after getting it. `gap`: seconds between the two. */
export interface Timing { f: Clash; id: string; gap: number; good: boolean }
export interface Judged { g: Mine; points: Point[]; norm?: Norm; key: Key | null; build: Build | null; timings: Timing[]; fights: { n: number; there: number; won: number; dead: number } | null; order: Order | null; picks: Took[]; /** Deaths by stretch, and how many of them outside a team fight. */ dead: { n: number; out: number | null }[] }

const quart = (x: number, [a, b, c]: [number, number, number], less = false): Pick<Point, 'v' | 'z'> => { const z = c > a ? ((less ? b - x : x - b) * 1.349) / (c - a) : 0; return { z, v: (less ? x >= c : x <= a) && c > a ? -1 : (less ? x <= b : x >= b) ? 1 : 0 }; };
/** Next to a mean: within one time what chance alone moves it, it is as usual. */
const mean = (x: number, u: number, less: boolean): Pick<Point, 'v' | 'z'> => { const z = (less ? u - x : x - u) / Math.sqrt(Math.max(u, 0.5)); return { z, v: z >= 0.67 ? 1 : z <= -0.67 ? -1 : 0 }; };
/** An item that comes this soon after a lost fight was worth the wait; a fight this soon after getting one uses it. */
export const WAIT = 120, FRESH = 180;
/** From two of every three on, they bought what LastHit suggests; under half, something else. */
const FOLLOWED = 2 / 3, OTHER = 0.5;
/** What can go badly with the right items in the bag: that they came late, that they were not used, or too little gold. */
const PLAY: Code[] = ['key', 'bkb', 'fight', 'gpm'];

/** Their expensive items in order, without the pieces of another one they finished. */
const bags = (g: Mine, items: Facts['items']) => { const l = g.buy.filter(([k]) => big(k, items)).sort((a, b) => a[1] - b[1]); return l.filter(([k]) => !l.some(([y]) => y !== k && inside(k, y, items))); };
const row = (d: HeroView | undefined, k: string): [number, number] | undefined => { const e = d?.items?.list.find((x) => x[0] === k); return e && e[1] >= MIN.item ? [e[3], e[1]] : undefined; };

export function buildOf(g: Mine, snap: Snapshot, facts: Facts, points: Point[]): Build | null {
  if (!g.pos) return null; const items = facts.items, foes = g.foes.flatMap(([id]) => facts.heroes.find((h) => h.id === id) ?? []), of = (side: Side) => goods(snap, g.h, side, g.pos, foes, items, facts.purposes);
  let side: Side = 'ranked', x: Goods | null = of('ranked'); if (!x) { side = 'pro'; x = of('pro'); } if (!x) return null;
  const d = viewOf(snap, g.h, side, g.pos), high = viewOf(snap, g.h, 'ranked', g.pos), pro = viewOf(snap, g.h, 'pro', g.pos), all = d?.items?.n ?? 0, late: Piece[] = (itemPlan(d, items)?.tail ?? []).filter((y) => y.plan).map((y) => ({ k: y.k, at: y.at, n: y.n, share: y.share, now: y.share, proofs: [] }));
  const told = [...x.early, ...x.kit, ...x.core, ...x.vs, ...late], bought = bags(g, items), keys = bought.map(([k]) => k);
  // A piece on the way to a suggested item, or something bigger made with one, is the suggestion too.
  const is = (k: string): Bought['is'] => (told.some((y) => y.k === k || inside(k, y.k, items) || inside(y.k, k, items)) ? 'yes' : (d?.items?.list ?? []).some((y) => y[0] === k && y[1] / all >= 0.04) ? 'guide' : 'no');
  const rows = bought.map(([id, at]): Bought => { const h = row(high, id), p = row(pro, id); return { id, at, is: is(id), ...(h ? { high: h } : {}), ...(p ? { pro: p } : {}) }; }), yes = rows.filter((r) => r.is === 'yes').length / Math.max(1, rows.length), end = bought[bought.length - 1]?.[1] ?? 0;
  const against = (y: Piece) => y.proofs.find((q) => typeof q.foe === 'number' && lift(q) > 0)?.foe as number | undefined, miss = [...x.vs, ...x.core].filter((y) => items[y.k].c >= BIG && y.at <= end && !has(keys, y.k, items) && !keys.some((k) => inside(k, y.k, items))).map((y) => ({ id: y.k, ...(against(y) ? { foe: against(y) } : {}) })).filter((y, i, l) => l.findIndex((q) => q.id === y.id) === i && !l.some((q) => inside(y.id, q.id, items))).slice(0, 3);
  const cause = PLAY.find((k) => points.some((p) => p.k === k && p.v === -1)), v: Build['v'] = !rows.length ? 'none' : yes >= FOLLOWED ? (g.won ? 'good' : cause ? 'play' : 'app') : yes < OTHER && !g.won ? 'you' : 'free';
  const next = v === 'app' ? (d?.items?.list ?? []).filter((y) => big(y[0], items) && y[1] >= MIN.item && y[1] / all >= 0.1 && !has(keys, y[0], items) && is(y[0]) !== 'yes').sort((a, b) => b[1] - a[1])[0] : undefined;
  return { side, n: x.n, rows, v, miss, ...(v === 'play' ? { cause } : {}), ...(next ? { other: { id: next[0], share: next[1] / all, n: next[1] } } : {}) };
}

export function judge(g: Mine, snap: Snapshot, facts: Facts, medal: number): Judged {
  const norm = normOf(snap, g.pos, medal), points: Point[] = [], put = (k: Code, x: Omit<Point, 'k' | 'z' | 'v'> & Partial<Pick<Point, 'v' | 'z'>>) => { points.push({ k, z: 0, v: null, ...x }); };
  const inner = (q: [number, number, number]) => ({ usual: q[1], q: [q[0], q[2]] as [number, number] }), from = (a: number | null, b: number | null) => (a === null || b === null ? null : b - a);
  // Last hits are what a core does. A support is not told off for leaving them.
  if (g.pos > 0 && g.pos < 4) ([['lh0', g.lh10, norm?.lh10, 600], ['lh1', from(g.lh10, g.lh[0]), norm?.farm?.[0], 1200], ['lh2', from(g.lh[0], g.lh[1]), norm?.farm?.[1], 1800]] as const).forEach(([k, mine, q, end]) => (mine === null ? put(k, { no: g.d < end ? 'short' : 'record' }) : !q ? put(k, { mine, no: 'medal' }) : put(k, { mine, ...inner(q), n: norm!.n, ...quart(mine, q) })));
  if (norm) put('gpm', { mine: g.gpm, ...inner(norm.gpm), n: norm.n, ...quart(g.gpm, norm.gpm) }); else put('gpm', { mine: g.gpm, no: 'medal' });
  const f = g.how ? fell(g.how, g.dead) : null, dead = [0, 1, 2].map((ph) => ({ n: g.dead.filter((s) => phaseOf(s) === ph).length, out: f ? f[ph].out : null }));
  // Few deaths in a stretch say something only when the stretch was played whole.
  dead.forEach((x, ph) => { const k = `dead${ph}` as Code, u = norm?.dead?.[ph + 1]; if (g.d < [0, 600, 1500][ph]) put(k, { no: 'short' }); else if (u === undefined) put(k, { mine: x.n, no: 'medal' }); else { const y = mean(x.n, u, true); put(k, { mine: x.n, usual: u, n: norm!.dead![0], ...y, ...(y.v === 1 && g.d < [600, 1500, 2100][ph] ? { v: 0 as const } : {}) }); } });
  if (!f) put('alone', { no: 'record' }); else { const mine = f.reduce((a, x) => a + x.out, 0); if (norm?.out === undefined) put('alone', { mine, no: 'medal' }); else put('alone', { mine, usual: norm.out, n: norm.n, ...mean(mine, norm.out, true) }); }
  const bar = g.buy.find(([k]) => k === facts.purposes.immune[0])?.[1];
  if (bar !== undefined) { if (!f) put('bkb', { no: 'record' }); else { const had = f.reduce((a, x) => a + x.had, 0), no = f.reduce((a, x) => a + x.no, 0); put('bkb', { mine: no, n: had, ...(norm?.bkb ? { usual: norm.bkb[1] } : {}), v: no ? -1 : g.d - bar >= 600 ? 1 : 0, z: no ? -no : 0.7 }); } }
  const key = g.pos ? keyOf(g, snap, facts, medal) : null;
  if (key) put('key', key.usual && key.by !== 'any' ? { mine: key.at, ...inner(key.usual), n: key.n, ...quart(key.at, key.usual, true) } : { mine: key.at, no: 'medal' });
  const bought = bags(g, facts.items), timings: Timing[] = [];
  for (const x of g.fights ?? []) if (x[5]) {
    const soon = bought.find(([, at]) => at > x[1] && at - x[1] <= WAIT), new_ = [...bought].reverse().find(([, at]) => at <= x[0] && x[0] - at <= FRESH);
    if (x[2] > x[3] && x[4] && soon) timings.push({ f: x, id: soon[0], gap: soon[1] - x[1], good: false }); else if (x[3] > x[2] && new_) timings.push({ f: x, id: new_[0], gap: x[0] - new_[1], good: true });
  }
  if (!g.fights) put('fight', { no: 'record' }); else if (bought.length) { const no = timings.filter((x) => !x.good).length, ok = timings.length - no; put('fight', { mine: no || ok, v: no ? -1 : ok ? 1 : 0, z: no ? -no : ok }); }
  if (g.pos > 3) { const u = norm && norm.wards[0] + norm.wards[1], mine = g.obs + g.sen; if (u) put('wards', { mine, usual: u, n: norm.n, ...mean(mine, u, false) }); else put('wards', { mine, no: 'medal' }); }
  const order = g.pos ? orderOf(g, snap, facts) : null; if (order) { const own = order.k / order.n, top = order.topK / order.n; put('order', { mine: own, usual: top, n: order.n, v: own < 0.1 && top >= 0.4 ? -1 : order.at === order.top ? 1 : 0, z: own < 0.1 && top >= 0.4 ? -0.7 : 0.3 }); }
  const build = buildOf(g, snap, facts, points); if (build && build.v !== 'none') put('build', { v: build.v === 'good' ? 1 : build.v === 'you' ? -1 : 0, z: build.v === 'you' ? -1 : 0.5, n: build.n });
  const there = (g.fights ?? []).filter((x) => x[5]);
  return { g, points, ...(norm ? { norm } : {}), key, build, timings, fights: g.fights ? { n: g.fights.length, there: there.length, won: there.filter((x) => x[3] > x[2]).length, dead: there.filter((x) => x[4]).length } : null, order, picks: g.pos ? picksOf(g, snap, facts) : [], dead };
}
/** What went well or badly, the clearest first. */
export const well = (j: Judged) => j.points.filter((p) => p.v === 1).sort((a, b) => b.z - a.z), badly = (j: Judged) => j.points.filter((p) => p.v === -1).sort((a, b) => a.z - b.z);
