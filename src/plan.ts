import { across, CAMPS, goods, learned, talentsVs, TOWERS, type Goods, type Learned, type Pick } from './build';
import { MIN } from './config';
import { blocks, firstBig, opens, rolesIn, viewOf, type Side } from './pick';
import { beyond, goldOff, laneIs, pair, type Edge } from './stats';
import type { Hero, Item, Purpose, Snapshot, StaticData } from './types';

export interface Seat { id: number; /** 0 while no position has enough games. */ pos: number; /** How much of its games it plays there. */ share: number; /** Its number from 1 to 5 in this team, never the same as another hero's, even where it has no games. */ spot: number }
/**
 * Who plays what: of every way to share out the five positions, the one these heroes are really played in most. Nobody is put where they have no games:
 * with two heroes of the same position, both keep it. `fixed`: a position somebody already chose, whatever it is.
 */
export function seats(snap: Snapshot, ids: number[], fixed: Record<number, number> = {}): Seat[] {
  const real = new Map(ids.map((id) => [id, rolesIn(snap, id)] as const)), share = new Map(ids.map((id) => [id, new Map(real.get(id)!.map((r) => [r.pos, r.share]))] as const));
  let best: number[] = [], top = -Infinity;
  const go = (i: number, used: number[], sum: number) => {
    if (sum <= top) return; if (i === ids.length) { best = used; top = sum; return; }
    for (const p of [1, 2, 3, 4, 5]) if (!used.includes(p) && (!fixed[ids[i]] || fixed[ids[i]] === p)) go(i + 1, [...used, p], sum + Math.log((share.get(ids[i])!.get(p) ?? 0) + 0.002));
  };
  go(0, [], 0);
  return ids.map((id, i) => { const pos = fixed[id] || (share.get(id)!.has(best[i]) ? best[i] : real.get(id)![0]?.pos ?? 0); return { id, pos, share: share.get(id)!.get(pos) ?? 0, spot: best[i] ?? 0 }; });
}

/** Match lengths compared: below 25, 25, 35, 45, and 55 or more. */
const CUTS = 5;
export interface Reach { /** Win points this team gains over its heroes' usual in each length, less the other team's. */ by: number[]; /** How much of each one can be chance. */ offs: number[]; /** Late less early, and how much of that can be chance. */ late: number; off: number; heroes: number }
/** Which team gains with a long game. Ten heroes added one by one: nobody has enough games with these exact teams. */
export function reach(snap: Snapshot, us: number[], them: number[]): Reach | null {
  const one = (id: number) => { const l = snap.heroes[id]?.len; if (!l || l.length < CUTS || l.some((x) => x[1] < 1)) return null; const n = l.reduce((a, x) => a + x[1], 0), w = l.reduce((a, x) => a + x[2], 0) / n; if (n < MIN.length) return null; return l.map((x) => ({ n: x[1], d: x[2] / x[1] - w })); };
  const a = us.map(one).filter((x) => !!x), b = them.map(one).filter((x) => !!x); if (!a.length || !b.length) return null;
  const by = Array.from({ length: CUTS }, (_, i) => mean(a.map((x) => x[i].d)) - mean(b.map((x) => x[i].d))), join = (l: { n: number; d: number }[]) => { const n = l.reduce((s, x) => s + x.n, 0); return { n, d: l.reduce((s, x) => s + x.d * x.n, 0) / n }; };
  const gap = (x: { n: number; d: number }[]) => { const e = join(x.slice(0, 2)), l = join(x.slice(3)); return { d: l.d - e.d, v: 0.25 / e.n + 0.25 / l.n }; }, ga = a.map(gap), gb = b.map(gap);
  const offs = Array.from({ length: CUTS }, (_, i) => { const v = (l: { n: number }[][]) => l.reduce((s, x) => s + 0.25 / x[i].n, 0) / l.length ** 2; return 1.96 * Math.sqrt(v(a) + v(b)); });
  return { by, offs, late: mean(ga.map((x) => x.d)) - mean(gb.map((x) => x.d)), off: 1.96 * Math.sqrt(ga.reduce((s, x) => s + x.v, 0) / ga.length ** 2 + gb.reduce((s, x) => s + x.v, 0) / gb.length ** 2), heroes: a.length + b.length };
}
const mean = (l: number[]) => l.reduce((a, x) => a + x, 0) / l.length;

/** A hero that lives off the jungle: how much of its gold comes from camps, and when its first big item is ready. */
export interface Farmer { id: number; pos: number; camps: number; n: number; big?: { k: string; at: number; n: number } }
const gamesIn = (snap: Snapshot, id: number, side: Side) => (side === 'ranked' ? snap.heroes[id]?.rk : snap.heroes[id]);
export function farmers(snap: Snapshot, team: Seat[], items: Record<string, Item>): Farmer[] {
  return team.filter((x) => x.pos && x.pos <= 3).flatMap((x) => {
    const d = gamesIn(snap, x.id, opens(snap, x.id)), f = d?.farm?.[x.pos], camps = f?.src.neutral ?? 0; if (!f || f.n < MIN.farm || camps < CAMPS) return [];
    const b = firstBig(d, x.pos, items); return [{ id: x.id, pos: x.pos, camps, n: f.n, ...(b ? { big: { k: b.k, at: b.at, n: b.n } } : {}) }];
  }).sort((a, b) => b.camps - a.camps);
}
/** `time`: nothing says that a long game helps, but one of ours needs calm minutes until its first big item. */
export type Goal = 'early' | 'even' | 'late' | 'time';
export interface Todo { k: 'block' | 'item' | 'lane' | 'worst' | 'towers' | 'spike' | 'rotate' | 'attack' | 'defend'; id?: number; foe?: number; at?: number; item?: string; v?: number; /** Margin of `v`. */ off?: number; n?: number }
/** `slow`: the reason to go early is their farm, and no early stretch is good by length. `long`: time is needed, but the last stretches aren't good either. */
export type Stretch = 'mid' | 'soon' | 'lateMid' | 'last' | 'slow' | 'long';
export interface GamePlan { goal: Goal; /** What decides it. */ why: 'length' | 'farm' | 'none'; reach: Reach | null; /** The stretch the goal points at, when only one of its two is good. */ only?: Stretch; theirs: Farmer[]; ours: Farmer[]; todo: Todo[] }
/** Below this many win points a difference changes nothing somebody would notice. */
const POINTS = 0.03;
/** One jungle hero against another: from here up one of them clearly lives more off the camps. */
const MORE = 0.03;
/** With this much of its gold from camps, taking them away hurts whoever else farms. */
const LIVES = 0.2;
/** What to play for, from what these heroes really do in matches of 7,000 MMR or more. */
export function gamePlan(snap: Snapshot, us: Seat[], them: Seat[], items: Record<string, Item>): GamePlan | null {
  if (!us.length || !them.length) return null;
  const r = reach(snap, us.map((x) => x.id), them.map((x) => x.id)), theirs = farmers(snap, them, items), ours = farmers(snap, us, items), sure = !!r && beyond(r.late, Math.max(r.off, POINTS)), most = (l: Farmer[]) => l[0]?.camps ?? 0;
  const goal: Goal = sure ? (r.late < 0 ? 'early' : 'late') : most(ours) > most(theirs) + MORE && ours[0].big ? 'time' : most(theirs) > Math.min(most(ours) + MORE, LIVES) ? 'early' : 'even', why = sure ? 'length' : goal === 'even' ? 'none' : 'farm';
  const todo: Todo[] = [], big = theirs.find((x) => x.big);
  if (theirs[0]) todo.push({ k: 'block', foe: theirs[0].id, v: theirs[0].camps, n: theirs[0].n });
  if (big && goal !== 'late' && goal !== 'time') todo.push({ k: 'item', foe: big.id, item: big.big!.k, at: big.big!.at, n: big.big!.n });
  const lanes = us.flatMap((x) => { const d = gamesIn(snap, x.id, opens(snap, x.id)), l = x.pos ? d?.lane?.[x.pos] : undefined; return them.flatMap((y) => { const v = l && l.n >= MIN.lane && across(x.pos, y.pos) ? l.vs[y.id] : undefined; return v && v[0] >= MIN.laneVs ? [{ id: x.id, foe: y.id, n: v[0], v: v[2], off: goldOff(v[0], x.pos), is: laneIs(v[2], v[0], x.pos) }] : []; }); }).sort((a, b) => b.v - a.v);
  for (const [k, x] of [['lane', lanes.find((x) => x.is === 'good')], ['worst', [...lanes].reverse().find((x) => x.is === 'bad')]] as const) if (x) todo.push({ k, id: x.id, foe: x.foe, n: x.n, v: x.v, off: x.off });
  if (goal === 'early') {
    todo.push({ k: 'rotate' }); const t = us.flatMap((x) => { const o = viewOf(snap, x.id, opens(snap, x.id), x.pos)?.obj; return o && o.n >= MIN.farm && o.tower >= TOWERS ? [{ id: x.id, v: o.tower, n: o.n }] : []; }).sort((a, b) => b.v - a.v)[0]; if (t) todo.push({ k: 'towers', ...t }); todo.push({ k: 'attack' });
  } else {
    const core = ours.find((x) => x.big) ?? carry(snap, us, items); if (core?.big) todo.push({ k: 'spike', id: core.id, item: core.big.k, at: core.big.at, n: core.big.n }); todo.push({ k: goal === 'even' ? 'attack' : 'defend' });
  }
  // "Early" and "late" are two stretches each. When only one of them is good, the goal is that one, and the other is said with its number.
  // Under zero as the screen shows it, in tenths. With both under zero, it is the least bad of the two.
  const [a, b, , d, e] = (r?.by ?? []).map((v) => Math.round(1000 * v)), two = (x: number, y: number, first: Stretch, second: Stretch) => (x < 0 && y < 0 ? (x > y ? first : second) : x < 0 ? second : y < 0 ? first : undefined);
  const only = goal === 'early' ? (why === 'farm' && a < 0 && b < 0 ? 'slow' : two(a, b, 'soon', 'mid')) : goal === 'late' ? two(d, e, 'lateMid', 'last') : goal === 'time' && d < 0 && e < 0 ? 'long' : undefined;
  return { goal, why, reach: r, ...(only ? { only } : {}), theirs, ours, todo };
}
function carry(snap: Snapshot, team: Seat[], items: Record<string, Item>): Farmer | undefined {
  const c = team.find((x) => x.pos === 1) ?? team.find((x) => x.pos === 2), b = c && firstBig(gamesIn(snap, c.id, opens(snap, c.id)), c.pos, items);
  return c && b ? { id: c.id, pos: c.pos, camps: 0, n: b.of, big: { k: b.k, at: b.at, n: b.n } } : undefined;
}

/** What one hero does in this match, in its position and against the ones in front. Everything comes from real games: what is missing stays missing. */
export interface HeroPlan {
  side: Side; b: ReturnType<typeof blocks>; /** Whether the hero is really played there. If not there is no build, and none is borrowed. */ real: boolean;
  goods: Goods | null; learned: Learned | null; /** Talents chosen more against one of them. */ tal: Pick[]; duels: { id: number; e: Edge }[];
}
export function heroPlan(snap: Snapshot, hero: Hero, pos: number, foes: Hero[], items: Record<string, Item>, purposes: StaticData['purposes'] | Record<Purpose, string[]>): HeroPlan {
  const side = opens(snap, hero.id), b = blocks(hero, snap, items, side, pos), ids = foes.map((x) => x.id), real = !!pos && rolesIn(snap, hero.id, side).some((r) => r.pos === pos && r.n >= MIN.role);
  return {
    side, b, real, goods: real ? goods(snap, hero.id, side, pos, foes, items, purposes) : null, learned: real ? learned(snap, hero, side, pos, ids) : null, tal: real ? talentsVs(snap, hero, side, pos, ids) : [],
    duels: ids.flatMap((id) => { const e = pair(snap, hero.id, id, 'vs'); return e ? [{ id, e }] : []; }).sort((a, z) => a.e.lift - z.e.lift),
  };
}
