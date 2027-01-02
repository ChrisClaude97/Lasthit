/**
 * One hero, one position, the enemies in front: what it buys, how it skills and what it plays for. No React here.
 *
 * It starts from the hero's own games in that position, never from another one. Each enemy then moves it with what is proven against them, from the closest
 * games there are: this hero in this position, this hero in any position, or every hero of this position. Somebody else's build is never shown instead: a
 * position without enough games has no build, and the page says how many games there are.
 */
import { MIN } from './config';
import { firstBig, gamesAt, opens, power, rolesIn, viewOf, type Side } from './pick';
import { answers, coreShare, itemPlan, KIT } from './stats';
import type { Ability, Hero, HeroView, Item, Purpose, Snapshot, When } from './types';

/** `own`: this hero in this position. `hero`: this hero in all its positions. `role`: every hero of this position. */
export type By = 'own' | 'hero' | 'role';
/** How often something is chosen against one enemy (`took` of `n` games) and how often is usual in the same games against anybody else. */
export interface Proof { by: By; foe: When[0]; took: number; n: number; was: number }
export interface Piece {
  k: string; /** How many of it, when it is more than one. */ q?: number; /** Second of the match when it is bought, on average. */ at: number; /** Games of the position that bought it, and their part. */ n: number; share: number;
  /** The same part once every proven change is added. An estimate: nobody has enough games against these exact enemies. */ now: number;
  proofs: Proof[]; /** The skill of theirs it answers, by Valve's words. */ use?: { purpose: Purpose; why: { h: Hero; a: Ability }[] };
  /** `in`: it is in the build because of them. `out`: it leaves the build because of them. */ move?: 'in' | 'out';
}
export interface Goods { n: number; start: Piece[]; /** What the start costs. */ gold: number; /** Optional whole starting purchase of this position, when enough games repeat it. */ altStart?: { l: Piece[]; gold: number; same: number; n: number }; early: Piece[]; kit: Piece[]; core: Piece[]; /** The boots that this week took the place of others. */ turn?: string; /** Bought only in part of the games, and right against these enemies. */ vs: Piece[]; /** What leaves the build against them. */ out: Piece[] }

const odds = (p: number) => Math.log(p / (1 - p)), back = (x: number) => 1 / (1 + Math.exp(-x)), inside = (p: number) => Math.min(0.98, Math.max(0.01, p));
/** The most a single enemy, and all of them together, can move an item. */
const ONE = 1.3, ALL = 1.8;
/** Below this part of the games an item isn't really bought in this position, whatever the enemy. */
const REAL = 0.04;
/** An item that answers a skill of theirs needs at least this part of the games to be worth a line. */
const WORTH = 0.05;
/** The enemies, and what they are together: three or more of magical damage, or four or more of physical, as in the games that are compared. */
export function facing(snap: Snapshot, foes: number[]): When[0][] {
  const [phys, magic] = snap.kinds ?? [[], []], has = (l: number[]) => foes.filter((x) => l.includes(x)).length; return [...foes, ...(has(magic) >= 3 ? ['magic' as const] : []), ...(has(phys) >= 4 ? ['phys' as const] : [])];
}
/** What is proven of one item against one enemy: the closest games win, and only one source counts. */
function proof(snap: Snapshot, hero: number, d: HeroView, side: Side, k: string, foe: When[0]): Proof | null {
  const v = d.var && d.var.n >= MIN.variants ? d.var.items.l.find((x) => x.id === k)?.vs?.find((w) => w[0] === foe) : undefined; if (v) return { by: 'own', foe, took: v[2], n: v[1], was: v[3] };
  if (side !== 'ranked') return null; // What follows is from 7k+ matches only, and the two are never added.
  const of = (by: By, x: { n: number; i?: [string, number, number][] } | undefined): Proof | null => { const l = x?.i?.find((y) => y[0] === k); return l ? { by, foe, took: l[1], n: x!.n, was: l[2] } : null; };
  const wide = snap.swaps?.[d.role ?? 0]?.[foe]; return of('hero', snap.heroes[hero]?.turn?.[foe]) ?? of('role', wide && { n: wide.n, i: wide.l });
}
export const lift = (p: Proof) => Math.max(-ONE, Math.min(ONE, odds(inside(p.took / p.n)) - odds(inside(p.was))));

/** The items of a hero in one position, moved by the enemies in front. With nobody in front it is what it usually buys. */
export function goods(snap: Snapshot, hero: number, side: Side, pos: number, foes: Hero[], items: Record<string, Item>, purposes: Record<Purpose, string[]>): Goods | null {
  const d = viewOf(snap, hero, side, pos), plan = itemPlan(d, items); if (!d || !plan) return null;
  const who = facing(snap, foes.map((h) => h.id)), told = answers(foes), CORE = coreShare(pos), EARLY = 0.2;
  const piece = (k: string, at: number, n: number, share: number): Piece => {
    const proofs = who.flatMap((f) => proof(snap, hero, d, side, k, f) ?? []).sort((a, b) => Math.abs(lift(b)) - Math.abs(lift(a))), sum = Math.max(-ALL, Math.min(ALL, proofs.reduce((a, p) => a + lift(p), 0)));
    const g = told.find((x) => purposes[x.purpose].includes(k)); return { k, at, n, share, now: proofs.length ? back(odds(inside(share)) + sum) : share, proofs, ...(g ? { use: { purpose: g.purpose, why: g.why } } : {}) };
  };
  const base = { start: plan.start, early: plan.early, core: plan.core }, had = new Set([...base.early, ...base.core].map((x) => x.k)), kit = plan.kit.map((e) => piece(e.k, e.at, e.n, e.share)).sort((a, b) => b.now - a.now);
  // Everything really bought in this position, whether it is in the usual build or not.
  const pool = [...plan.early, ...plan.core, ...plan.flex, ...plan.late].filter((e) => e.share >= REAL && !KIT.includes(e.k)).map((e) => piece(e.k, e.at, e.n, e.share)), bar = (x: Piece) => (x.at <= 720 ? EARLY : CORE);
  const stays = pool.filter((x) => (had.has(x.k) ? x.now >= bar(x) * 0.85 : x.now >= bar(x) && x.proofs.some((p) => lift(p) > 0))).map((x): Piece => (had.has(x.k) ? x : { ...x, move: 'in' })), left = pool.filter((x) => had.has(x.k) && !stays.some((y) => y.k === x.k)).map((x): Piece => ({ ...x, move: 'out' }));
  const inBuild = new Set(stays.map((x) => x.k)), part = (x: Piece, l: Piece[]) => l.some((y) => y !== x && items[y.k]?.of.includes(x.k));
  /** Right against them: proven, or an answer to one of their skills. The clearest first, and never two for the same reason when there are others. */
  const extra = pool.filter((x) => !inBuild.has(x.k) && !had.has(x.k) && (x.proofs.reduce((a, p) => a + lift(p), 0) > 0.15 || (x.use && x.share >= WORTH && x.n >= MIN.item && !x.proofs.some((p) => lift(p) < 0))));
  const worth = (x: Piece) => (x.proofs.length ? 2 + (x.now - x.share) * 4 : 0) + (x.use ? 1 + Math.min(1, x.use.why.length / 4) : 0) + x.now, vs: Piece[] = [];
  for (const x of extra.filter((y) => !part(y, extra) && !part(y, stays)).sort((a, b) => worth(b) - worth(a))) if (vs.length < 5 && (x.proofs.length || vs.filter((y) => y.use?.purpose === x.use?.purpose).length < 2)) vs.push({ ...x, move: 'in' });
  const time = (a: Piece, b: Piece) => a.at - b.at, cheap = (e: (typeof plan.start)[number]) => ({ ...piece(e.k, 0, Math.round(e.share * plan.n), e.share), ...(e.q > 1 ? { q: e.q } : {}) });
  return { n: plan.n, start: base.start.map(cheap), gold: plan.opens.gold, ...(plan.opens.alt ? { altStart: { l: plan.opens.alt.l.map((e) => ({ ...piece(e.k, 0, e.n, e.share), ...(e.q > 1 ? { q: e.q } : {}) })), gold: plan.opens.alt.gold, same: plan.opens.alt.same, n: plan.opens.n } } : {}), kit, early: stays.filter((x) => x.at <= 720).sort(time), core: stays.filter((x) => x.at > 720).sort(time), vs: vs.sort(time), out: left, ...(plan.turn ? { turn: plan.turn.up } : {}) };
}

/** A change somebody would notice: two points of a hundred. */
const STEP = 0.02;
export const moved = (x: Piece) => !!x.move || Math.abs(x.now - x.share) >= STEP;
/** Whether the enemies in front change anything of these items. When they don't, the page says it in words. */
export const changes = (g: Goods) => [...g.start, ...g.early, ...g.kit, ...g.core, ...g.vs, ...g.out].some(moved);

/** The items that go up against these enemies, each with its clearest proof about one of them. For the live panel, where there is no room for the whole build. */
export const moreVs = (g: Goods | null, foes: number[]): { x: Piece; p: Proof }[] => (g ? [...g.early, ...g.core, ...g.vs] : []).flatMap((x) => { const p = x.proofs.find((y) => typeof y.foe === 'number' && foes.includes(y.foe) && lift(y) > 0); return p ? [{ x, p }] : []; }).sort((a, b) => lift(b.p) - lift(a.p));

/** One change in the points of a skill that is proven against an enemy: `now` points at a level, instead of the usual `was`. */
export interface Shift { foe: number; /** 0 to 2: Q, W or E. */ skill: number; level: number; now: number; was: number; n: number }
export interface Learned {
  /** The builds of this position, most used first, and which one goes against these enemies. */ builds: { n: number; w: number; tot: number; order: [level: number, id: number, took: number, got: number][] }[]; pick: number;
  /** Games of this position against these enemies, and how many ended in each build. */ met: number; took: number[]; /** Why the pick isn't the most used one. */ why: 'usual' | 'games' | 'shift';
  shifts: Shift[];
}
/** Games of the usual share that weigh as much as the ones against these enemies: with few of those, the usual build stays. */
const PRIOR = 40;
/** How many times more used against them a build has to be to go before the usual one. */
const AHEAD = 1.1;
const pointsAt = (order: Learned['builds'][number]['order'], id: number, level: number) => order.filter((o) => o[0] <= level && o[1] === id).length;
export function learned(snap: Snapshot, hero: Hero, side: Side, pos: number, foes: number[]): Learned | null {
  const d = viewOf(snap, hero.id, side, pos), builds = (d?.skills ?? []).filter((b) => b.n >= MIN.build); if (!builds.length) return null;
  const rows = foes.flatMap((f) => { const x = d!.orders?.vs[f]; return x ? [x] : []; }), met = rows.reduce((a, r) => a + r[0], 0), took = builds.map((_, i) => rows.reduce((a, r) => a + (r[i + 1] ?? 0), 0));
  const shifts = side !== 'ranked' ? [] : foes.flatMap((foe) => { const t = snap.heroes[hero.id]?.turn?.[foe]; return (t?.s ?? []).map(([skill, level, now, was]) => ({ foe, skill, level, now, was, n: t!.n })); });
  const share = builds.map((b, i) => ((b.n / b.tot) * PRIOR + took[i]) / (PRIOR + met));
  // The builds that already do what is proven against them go up, by how much of the change they make.
  const main = hero.ab.filter((a) => !a.own).slice(0, 3).map((a) => a.id), push = builds.map((b) => shifts.reduce((a, s) => { const mean = builds.reduce((m, x, i) => m + share[i] * pointsAt(x.order, main[s.skill], s.level), 0) / share.reduce((m, x) => m + x, 0); return a + (s.now - s.was) * (pointsAt(b.order, main[s.skill], s.level) - mean); }, 0) / Math.max(1, new Set(shifts.map((s) => s.foe)).size));
  const best = (l: number[]) => l.reduce((a, x, i) => (x > l[a] * AHEAD ? i : a), 0), games = best(share), pick = shifts.length ? best(share.map((x, i) => x * Math.exp(Math.max(-1, Math.min(1, push[i]))))) : games;
  return { builds, pick, met, took, why: pick === 0 ? 'usual' : pick === games ? 'games' : 'shift', shifts };
}
/** The clearest change of each skill, one line for each enemy. */
export function clearest(l: Shift[]): Shift[] {
  const best = new Map<string, Shift>(); for (const s of l) { const k = `${s.foe}|${s.skill}`, was = best.get(k); if (!was || Math.abs(s.now - s.was) > Math.abs(was.now - was.was)) best.set(k, s); }
  return [...best.values()].sort((a, b) => Math.abs(b.now - b.was) - Math.abs(a.now - a.was));
}

const first = (snap: Snapshot, id: number, side: Side, pos: number) => { const b = viewOf(snap, id, side, pos)?.skills?.[0]; return b && b.n >= MIN.build && b.order.length >= 9 ? { pos, n: b.n, tot: b.tot, key: b.order.map((o) => o[1]).join() } : null; };
/** The other positions of the hero whose most used order is this very one. It happens, and the page says that each one got there with its own games. */
export function sameOrder(snap: Snapshot, id: number, side: Side, pos: number) {
  const mine = first(snap, id, side, pos); if (!mine) return null;
  const l = rolesIn(snap, id, side).flatMap((r) => (r.pos === pos ? [] : first(snap, id, side, r.pos) ?? [])).filter((x) => x.key === mine.key); return l.length ? { mine, others: l } : null;
}

/** The other positions where this hero buys exactly the same, each from its own games. The two supports of some heroes do, and the page says it so it doesn't look like a copy. */
export function sameItems(snap: Snapshot, id: number, side: Side, pos: number, items: Record<string, Item>, purposes: Record<Purpose, string[]>): { pos: number; n: number }[] {
  const of = (p: number) => shape(goods(snap, id, side, p, [], items, purposes), null).items, mine = of(pos); return !mine ? [] : rolesIn(snap, id, side).filter((r) => r.pos !== pos && of(r.pos) === mine).map((r) => ({ pos: r.pos, n: gamesAt(snap, id, side, r.pos) }));
}

/** A talent chosen more against one enemy. */
export interface Pick { level: number; id: number; by: By; foe: When[0]; took: number; n: number; was: number }
export function talentsVs(snap: Snapshot, hero: Hero, side: Side, pos: number, foes: number[]): Pick[] {
  const d = viewOf(snap, hero.id, side, pos), who = facing(snap, foes), levelOf = (id: number) => { const i = hero.tal.findIndex((t) => t.some((x) => x.id === id)); return i < 0 ? 0 : 10 + 5 * i; };
  const own = d?.var && d.var.n >= MIN.variants ? d.var.tal.flatMap((r) => r.l.flatMap((x) => (x.vs ?? []).filter((w) => who.includes(w[0]) && power(w) > 0).map((w): Pick => ({ level: levelOf(x.id), id: x.id, by: 'own', foe: w[0], took: w[2], n: w[1], was: w[3] })))) : [];
  const all = side !== 'ranked' ? [] : who.flatMap((f) => (snap.heroes[hero.id]?.turn?.[f]?.t ?? []).filter((t) => t[1] / t[2] > t[3]).map((t): Pick => ({ level: levelOf(t[0]), id: t[0], by: 'hero', foe: f, took: t[1], n: t[2], was: t[3] })));
  const out: Pick[] = []; for (const x of [...own, ...all].filter((y) => y.level).sort((a, b) => b.took / b.n - b.was - (a.took / a.n - a.was))) if (!out.some((y) => y.level === x.level && y.foe === x.foe)) out.push(x); return out.sort((a, b) => a.level - b.level);
}

/** What one hero plays for in its position. Every line is a number of its own games, and with enemies in front the ones about them come first. */
export type Aim =
  | { k: 'hits'; v: number; n: number } | { k: 'big'; item: string; at: number; took: number; n: number } | { k: 'towers'; v: number; n: number } | { k: 'fights'; v: number; n: number } | { k: 'camps'; v: number; n: number }
  | { k: 'ward'; at: number | null; obs: number; sen: number; n: number } | { k: 'stack'; v: number; n: number } | { k: 'kit'; items: [string, number][]; n: number }
  | { k: 'lane'; foe: number; gold: number; won: number; n: number } | { k: 'laneFew'; foe: number } | { k: 'before'; foe: number; item: string; at: number; n: number } | { k: 'block'; foe: number; v: number; n: number } | { k: 'unseen'; foes: number[]; items: [string, number][]; n: number };
export interface Rival { id: number; pos: number }
/** Whose numbers are compared in a lane (`lanes` in pipeline/aggregate.ts): core with core, support with support, mid with mid. Nothing is known of the other pairs. */
export const across = (a: number, b: number) => b === [0, 3, 2, 1, 5, 4][a];
/** From here up a core takes clearly more from camps than most in its position. */
export const CAMPS = 0.17;
/** A hero that really takes towers, in damage a game. */
export const TOWERS = 4000;
export function aims(snap: Snapshot, hero: Hero, side: Side, pos: number, them: Rival[], heroes: Map<number, Hero>, items: Record<string, Item>): Aim[] {
  const d = viewOf(snap, hero.id, side, pos), at = String(pos); if (!d || !pos || gamesAt(snap, hero.id, side, pos) < MIN.proGames) return [];
  const lane = d.lane?.[at], farm = d.farm?.[at], first = firstBig(d, pos, items), o = d.obj && d.obj.n >= MIN.farm ? d.obj : undefined, v = d.sight && d.sight.n >= MIN.farm ? d.sight : undefined, plan = itemPlan(d, items);
  const theirs = (id: number, p: number) => { const x = viewOf(snap, id, opens(snap, id), p), f = x?.farm?.[p]; return { camps: f && f.n >= MIN.farm ? f.src.neutral ?? 0 : 0, n: f?.n ?? 0, big: firstBig(x, p, items) }; };
  const cores = them.filter((x) => x.pos >= 1 && x.pos <= 3).map((x) => ({ ...x, ...theirs(x.id, x.pos) })), jungle = [...cores].sort((a, b) => b.camps - a.camps)[0], soonest = cores.filter((x) => x.big).sort((a, b) => a.pos - b.pos)[0];
  const front: Aim[] = them.filter((x) => across(pos, x.pos)).map((x): Aim => { const r = lane && lane.n >= MIN.lane ? lane.vs[x.id] : undefined; return r && r[0] >= MIN.laneVs ? { k: 'lane', foe: x.id, gold: r[2], won: r[1] / r[0], n: r[0] } : { k: 'laneFew', foe: x.id }; }), known = front.filter((x) => x.k === 'lane'), blind = front.filter((x) => x.k === 'laneFew');
  const hidden = them.filter((x) => heroes.get(x.id)?.ab.some((a) => a.inv)), sees = plan ? (['ward_sentry', 'dust', 'gem'] as const).flatMap((k): [string, number][] => { const e = plan.by.get(k); return e && e[1] / plan.n >= 0.05 ? [[k, e[1] / plan.n]] : []; }) : [];
  const out: Aim[] = [];
  if (pos >= 4) {
    out.push(...known);
    if (v) out.push({ k: 'ward', at: v.first, obs: v.obs, sen: v.sen, n: v.n });
    if (jungle && jungle.camps >= CAMPS) out.push({ k: 'block', foe: jungle.id, v: jungle.camps, n: jungle.n });
    if (hidden.length && sees.length) out.push({ k: 'unseen', foes: hidden.map((x) => x.id), items: sees, n: plan!.n });
    if (farm && farm.n >= MIN.farm && farm.stacks >= 0.5) out.push({ k: 'stack', v: farm.stacks, n: farm.n });
    if (plan) { const l = (['smoke_of_deceit', 'dust', 'blood_grenade'] as const).flatMap((k): [string, number][] => { const e = plan.by.get(k); return e && e[1] / plan.n >= 0.3 ? [[k, e[1] / plan.n]] : []; }); if (l.length && !hidden.length) out.push({ k: 'kit', items: l, n: plan.n }); }
    if (o) out.push({ k: 'fights', v: o.fights, n: o.n });
  } else {
    if (lane && lane.n >= MIN.lane) out.push({ k: 'hits', v: lane.lh[1], n: lane.n });
    out.push(...known);
    if (first) out.push({ k: 'big', item: first.k, at: first.at, took: first.n, n: first.of });
    if (soonest?.big) out.push({ k: 'before', foe: soonest.id, item: soonest.big.k, at: soonest.big.at, n: soonest.big.n });
    if (farm && farm.n >= MIN.farm && (farm.src.neutral ?? 0) >= CAMPS) out.push({ k: 'camps', v: farm.src.neutral, n: farm.n });
    if (o && o.tower >= TOWERS) out.push({ k: 'towers', v: o.tower, n: o.n }); else if (o) out.push({ k: 'fights', v: o.fights, n: o.n });
  }
  // What nobody can say goes last.
  return [...out, ...blind];
}
/** Everything of a build that a person can see, in one line: two builds are the same when their lines are the same. */
export const shape = (g: Goods | null, l: Learned | null) => ({
  items: g ? [g.start, g.early, g.kit, g.core, g.vs].map((x) => x.map((y) => y.k).join(',')).join('|') : '', skills: l ? l.builds[l.pick].order.map((o) => o[1]).join('-') : '',
});
