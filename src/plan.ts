import { MIN } from './config';
import { bought, useful, type Answer } from './panel/live';
import { blocks, opens, power, variantsOf, type Side } from './pick';
import { pair, rate, total, type Edge } from './stats';
import type { Hero, Item, Purpose, Snapshot, StaticData, When } from './types';

export interface Seat { id: number; /** 0 while no position has enough games. */ pos: number; /** How much of its games it plays there. */ share: number }
/**
 * Who plays what: of every way to share out the five positions, the one these heroes are really played in most.
 * `fixed`: a position somebody already chose.
 */
export function seats(snap: Snapshot, ids: number[], fixed: Record<number, number> = {}): Seat[] {
  const share = new Map(ids.map((id) => { const h = snap.heroes[id], rows = [h?.rk?.pos, h?.pos].find((r) => (r ?? []).reduce((a, x) => a + x[1], 0) >= MIN.position) ?? [], n = rows.reduce((a, x) => a + x[1], 0); return [id, new Map(rows.map((r) => [r[0], r[1] / n]))] as const; }));
  let best: number[] = [], top = -Infinity;
  const go = (i: number, used: number[], sum: number) => {
    if (sum <= top) return; if (i === ids.length) { best = used; top = sum; return; }
    for (const p of [1, 2, 3, 4, 5]) if (!used.includes(p) && (!fixed[ids[i]] || fixed[ids[i]] === p)) go(i + 1, [...used, p], sum + Math.log((share.get(ids[i])!.get(p) ?? 0) + 0.002));
  };
  go(0, [], 0);
  return ids.map((id, i) => { const s = share.get(id)!.get(best[i]) ?? 0; return { id, pos: s || fixed[id] ? best[i] ?? 0 : 0, share: s }; });
}

/** Match lengths compared: below 25, 25, 35, 45, and 55 or more. */
const CUTS = 5;
export interface Reach { /** Win points this team gains over its heroes' usual in each length, less the other team's. */ by: number[]; /** Late less early, and how much of that can be chance. */ late: number; off: number; heroes: number }
/** Which team gains with a long game. Ten heroes added one by one: nobody has enough games with these exact teams. */
export function reach(snap: Snapshot, us: number[], them: number[]): Reach | null {
  const one = (id: number) => { const l = snap.heroes[id]?.len; if (!l || l.length < CUTS || l.some((x) => x[1] < 1)) return null; const n = l.reduce((a, x) => a + x[1], 0), w = l.reduce((a, x) => a + x[2], 0) / n; if (n < MIN.length) return null; return l.map((x) => ({ n: x[1], d: x[2] / x[1] - w })); };
  const a = us.map(one).filter((x) => !!x), b = them.map(one).filter((x) => !!x); if (!a.length || !b.length) return null;
  const by = Array.from({ length: CUTS }, (_, i) => mean(a.map((x) => x[i].d)) - mean(b.map((x) => x[i].d))), join = (l: { n: number; d: number }[]) => { const n = l.reduce((s, x) => s + x.n, 0); return { n, d: l.reduce((s, x) => s + x.d * x.n, 0) / n }; };
  const gap = (x: { n: number; d: number }[]) => { const e = join(x.slice(0, 2)), l = join(x.slice(3)); return { d: l.d - e.d, v: 0.25 / e.n + 0.25 / l.n }; }, ga = a.map(gap), gb = b.map(gap);
  return { by, late: mean(ga.map((x) => x.d)) - mean(gb.map((x) => x.d)), off: 1.96 * Math.sqrt(ga.reduce((s, x) => s + x.v, 0) / ga.length ** 2 + gb.reduce((s, x) => s + x.v, 0) / gb.length ** 2), heroes: a.length + b.length };
}
const mean = (l: number[]) => l.reduce((a, x) => a + x, 0) / l.length;

/** A hero that lives off the jungle: how much of its gold comes from camps, and when its first big item is ready. */
export interface Farmer { id: number; pos: number; camps: number; n: number; big?: { k: string; at: number; n: number } }
/** From here up a core takes clearly more from camps than most in its position. */
const CAMPS = 0.17;
const gamesIn = (snap: Snapshot, id: number, side: Side) => (side === 'ranked' ? snap.heroes[id]?.rk : snap.heroes[id]);
export function farmers(snap: Snapshot, team: Seat[], items: Record<string, Item>): Farmer[] {
  return team.filter((x) => x.pos && x.pos <= 3).flatMap((x) => {
    const d = gamesIn(snap, x.id, opens(snap, x.id)), f = d?.farm?.[x.pos], camps = f?.src.neutral ?? 0; if (!f || f.n < MIN.farm || camps < CAMPS) return [];
    const b = d?.big?.[x.pos], l = b && b.n >= MIN.proGames ? b.l[0] : undefined; return [{ id: x.id, pos: x.pos, camps, n: f.n, ...(b && l && items[l[0]] ? { big: { k: l[0], at: l[3], n: l[1] } } : {}) }];
  }).sort((a, b) => b.camps - a.camps);
}
/** `time`: nothing says that a long game helps, but one of ours needs calm minutes until its first big item. */
export type Goal = 'early' | 'even' | 'late' | 'time';
export interface Todo { k: 'block' | 'item' | 'lane' | 'worst' | 'towers' | 'spike' | 'rotate' | 'attack' | 'defend'; id?: number; foe?: number; at?: number; item?: string; v?: number; n?: number }
export interface GamePlan { goal: Goal; /** What decides it. */ why: 'length' | 'farm' | 'none'; reach: Reach | null; theirs: Farmer[]; ours: Farmer[]; todo: Todo[] }
/** Below this many win points a difference changes nothing somebody would notice. */
const POINTS = 0.03;
/** One jungle hero against another: from here up one of them clearly lives more off the camps. */
const MORE = 0.03;
/** With this much of its gold from camps, taking them away hurts whoever else farms. */
const LIVES = 0.2;
/** Gold between two heroes at minute 10 changes about this much from one game to the next. */
const SWING = 1300;
/** A hero that really takes towers, in damage a game. */
const TOWERS = 4000;
/** What to play for, from what these heroes really do in matches of 7,000 MMR or more. */
export function gamePlan(snap: Snapshot, us: Seat[], them: Seat[], items: Record<string, Item>): GamePlan | null {
  if (!us.length || !them.length) return null;
  const r = reach(snap, us.map((x) => x.id), them.map((x) => x.id)), theirs = farmers(snap, them, items), ours = farmers(snap, us, items), sure = !!r && Math.abs(r.late) > Math.max(r.off, POINTS), most = (l: Farmer[]) => l[0]?.camps ?? 0;
  const goal: Goal = sure ? (r.late < 0 ? 'early' : 'late') : most(ours) > most(theirs) + MORE && ours[0].big ? 'time' : most(theirs) > Math.min(most(ours) + MORE, LIVES) ? 'early' : 'even', why = sure ? 'length' : goal === 'even' ? 'none' : 'farm';
  const todo: Todo[] = [], big = theirs.find((x) => x.big);
  if (theirs[0]) todo.push({ k: 'block', foe: theirs[0].id, v: theirs[0].camps, n: theirs[0].n });
  if (big && goal !== 'late' && goal !== 'time') todo.push({ k: 'item', foe: big.id, item: big.big!.k, at: big.big!.at, n: big.big!.n });
  const lanes = us.flatMap((x) => { const d = gamesIn(snap, x.id, opens(snap, x.id)), l = x.pos ? d?.lane?.[x.pos] : undefined; return them.flatMap((y) => { const v = l && l.n >= MIN.lane && facing(x.pos, y.pos) ? l.vs[y.id] : undefined; return v && v[0] >= MIN.laneVs ? [{ id: x.id, foe: y.id, n: v[0], v: v[2] }] : []; }); }).sort((a, b) => b.v - a.v);
  const sureLane = lanes.filter((x) => Math.abs(x.v) > (1.96 * SWING) / Math.sqrt(x.n)), good = sureLane.find((x) => x.v > 0), bad = sureLane.reverse().find((x) => x.v < 0); if (good) todo.push({ k: 'lane', ...good }); if (bad) todo.push({ k: 'worst', ...bad });
  if (goal === 'early') {
    todo.push({ k: 'rotate' }); const t = us.flatMap((x) => { const o = gamesIn(snap, x.id, opens(snap, x.id))?.obj; return o && o.n >= MIN.farm && o.tower >= TOWERS ? [{ id: x.id, v: o.tower, n: o.n }] : []; }).sort((a, b) => b.v - a.v)[0]; if (t) todo.push({ k: 'towers', ...t }); todo.push({ k: 'attack' });
  } else {
    const core = ours.find((x) => x.big) ?? firstBig(snap, us, items); if (core?.big) todo.push({ k: 'spike', id: core.id, item: core.big.k, at: core.big.at, n: core.big.n }); todo.push({ k: goal === 'even' ? 'attack' : 'defend' });
  }
  return { goal, why, reach: r, theirs, ours, todo };
}
/** Who stands in front of whom in the lanes: safe against off, mid against mid. */
const facing = (a: number, b: number) => (a === 2 ? b === 2 : a === 1 || a === 5 ? b === 3 || b === 4 : b === 1 || b === 5);
function firstBig(snap: Snapshot, team: Seat[], items: Record<string, Item>): Farmer | undefined {
  const c = team.find((x) => x.pos === 1) ?? team.find((x) => x.pos === 2), b = c && gamesIn(snap, c.id, opens(snap, c.id))?.big?.[c.pos], l = b && b.n >= MIN.proGames ? b.l[0] : undefined;
  return c && b && l && items[l[0]] ? { id: c.id, pos: c.pos, camps: 0, n: b.n, big: { k: l[0], at: l[3], n: l[1] } } : undefined;
}

/** What one hero does in this match. Everything comes from its own games: what is missing stays missing. */
export interface HeroPlan {
  side: Side; b: ReturnType<typeof blocks>;
  /** Skill choices players change against one of these enemies. */ skills: { id: number; at: string; w: When }[]; tal: { level: number; id: number; w: When }[];
  /** Items they buy more against these enemies. */ more: Answer[]; /** Items it buys that answer a skill of theirs. */ use: ReturnType<typeof useful>;
  big: [string, number, number, number, number][]; bigN: number; duels: { id: number; e: Edge }[]; wr: number | null;
}
export function heroPlan(snap: Snapshot, hero: Hero, pos: number, foes: Hero[], items: Record<string, Item>, purposes: StaticData['purposes'] | Record<Purpose, string[]>): HeroPlan {
  const side = opens(snap, hero.id), b = blocks(hero, snap, items, side), v = variantsOf(snap, hero.id, side), ids = foes.map((x) => x.id), hits = (w?: When[]) => (w ?? []).filter((x) => typeof x[0] === 'number' && ids.includes(x[0]) && power(x) > 0).sort((a, z) => power(z) - power(a)).slice(0, 1);
  const skills = v ? [...v.first.l.flatMap((x) => hits(x.vs).map((w) => ({ id: x.id, at: '', w }))), ...v.order.l.flatMap((x) => hits(x.vs).map((w) => ({ id: 0, at: x.at, w })))].sort((a, z) => power(z.w) - power(a.w)).slice(0, 3) : [];
  const tal = v ? v.tal.flatMap((x, i) => x.l.flatMap((y) => hits(y.vs).map((w) => ({ level: 10 + 5 * i, id: y.id, w })))).sort((a, z) => power(z.w) - power(a.w)).slice(0, 3) : [], big = b.now?.big?.[String(pos)];
  return {
    side, b, skills, tal, more: bought(v, ids, items).slice(0, 5), use: useful(foes, b.now as never, items, purposes), big: big && big.n >= MIN.proGames ? big.l.slice(0, 2).filter((x) => items[x[0]]) : [], bigN: big?.n ?? 0,
    duels: ids.flatMap((id) => { const e = pair(snap, hero.id, id, 'vs'); return e ? [{ id, e }] : []; }).sort((a, z) => a.e.lift - z.e.lift), wr: rate(total(snap.heroes[hero.id]?.br), MIN.bracket),
  };
}
