/**
 * What changes with the enemy: the first skill point, the skill order, the items and the talents.
 * Each choice is counted over all the hero's games, and again over the games with one thing in common: a certain enemy, a kind
 * of lane, or a team of mostly magical or physical heroes. A rate is compared with what the same positions (and, for items,
 * games as long) do on average, so "against X" never means only "in long games" or "as a support".
 * It is written down only when it is far from what chance gives (BAR). Below the minimum there is no line at all.
 */
import { MIN } from '../src/config';
import { STATS } from '../src/creators';
import type { Hero, StaticData, Swap, Turn, Variant, Variants, When } from '../src/types';
import { rows, sameSkills } from './aggregate';
import type { Pro } from './fetch';
import { damageTypes, type Parsed } from './parsed';

/** One hero in one match, with the five in front. `dmg`: physical, magical and pure damage to heroes. */
export interface Play { m: number; h: number; pos: number; lane: number; won: boolean; d: number; ab: number[]; buy: Map<string, number>; dmg: number[]; foes: Play[] }
/** `z`: how far from chance. `games`: with that enemy or lane. `took`: of those, with this choice. `more`/`less`: times the usual rate. `gap`: points of difference. */
export const BAR = { z: 3.6, games: MIN.against, took: 8, more: 1.25, less: 0.75, gap: 0.06, share: 0.04, up: 5, down: 3 };
const HIDDEN = /^(ward_|recipe|tpscroll|dust$|smoke_of_deceit|clarity|flask|enchanted_mango|faerie_fire|tango|blood_grenade|madstone)/;
/** The page always has something to say of these two, so it has to know when they were compared and nothing came out. */
const AGHS = ['aghanims_shard', 'ultimate_scepter'];

const link = (all: Play[]) => { const m = new Map<number, Play[]>(); for (const p of all) { const g = m.get(p.m); if (g) g.push(p); else m.set(p.m, [p]); } return m; };
const buys = (s: string, items: StaticData['items']) => { const o = new Map<string, number>(); for (const x of s.split(',')) { const i = x.lastIndexOf(':'), k = x.slice(0, i), t = Number(x.slice(i + 1)); if (items[k]) o.set(k, Math.min(o.get(k) ?? Infinity, t)); } return o; };
export function fromPro(pro: Pro, facts: StaticData): Play[] {
  const types = damageTypes(facts), length = new Map(pro.matches.map((m) => [m.m, m.d])), side = new Map<Play, boolean>(), all = rows(pro).map((r) => {
    const dmg = [0, 0, 0]; for (const [k, v] of Object.entries(r.dmg ?? {})) { const x = types.get(k); if (x !== undefined) dmg[x] += v; }
    const p: Play = { m: r.m, h: r.h, pos: r.pos, lane: r.lane ?? 0, won: r.won, d: length.get(r.m) ?? 0, ab: r.ab ?? [], buy: buys(r.buy ?? '', facts.items), dmg, foes: [] }; side.set(p, r.s < 128); return p;
  });
  for (const g of link(all).values()) for (const p of g) p.foes = g.filter((q) => side.get(q) !== side.get(p));
  return all;
}
export const fromParsed = (list: Parsed[], facts: StaticData): Play[] => list.flatMap(([m, , d, rw, , ten]) => {
  const all = ten.map(([h, pos, lane, ab, buy, a, b, c], i): Play => ({ m, h, pos, lane, won: i < 5 === !!rw, d, ab: ab.split(',').map(Number), buy: buys(buy, facts.items), dmg: [a, b, c], foes: [] }));
  all.forEach((p, i) => { p.foes = i < 5 ? all.slice(5) : all.slice(0, 5); }); return all;
});

/** What each hero's damage mostly is, from its own games here: 0 physical, 1 magical. Heroes in between have none. */
export function kinds(all: Play[]) {
  const sum = new Map<number, number[]>(); for (const p of all) { const s = sum.get(p.h) ?? [0, 0, 0, 0]; for (let i = 0; i < 3; i++) s[i] += p.dmg[i]; s[3]++; sum.set(p.h, s); }
  return new Map([...sum].flatMap(([h, [a, b, c, n]]) => { const t = a + b + c; return n >= 10 && t > 0 && (a / t > 0.5 || b / t > 0.5) ? [[h, a > b ? 0 : 1] as [number, 0 | 1]] : []; }));
}
type Test = { on: (p: Play) => boolean; layer: (p: Play) => string };
/** Everything true of a game that a choice can depend on. */
function facing(p: Play, melee: Map<number, boolean>, kind: Map<number, 0 | 1>, laneOnly: boolean): When[0][] {
  const near = p.lane ? p.foes.filter((f) => f.lane === p.lane) : [], out: When[0][] = (laneOnly ? near : p.foes).map((f) => f.h);
  if (laneOnly) { if (near.length && near.length < 3) { const far = near.filter((f) => !melee.get(f.h)).length; out.push(far === near.length ? 'far' : far ? 'mix' : 'near'); } }
  else { const k = p.foes.map((f) => kind.get(f.h)); if (k.filter((x) => x === 1).length >= 3) out.push('magic'); if (k.filter((x) => x === 0).length >= 4) out.push('phys'); }
  return out;
}
function against(list: Play[], see: Map<Play, When[0][]>, { on, layer }: Test): When[] {
  const base = new Map<string, [number, number]>(); for (const p of list) { const k = layer(p), b = base.get(k) ?? [0, 0]; b[0]++; if (on(p)) b[1]++; base.set(k, b); }
  const got = new Map<When[0], { n: number; k: number; e: number; v: number }>();
  for (const p of list) { const [n, k] = base.get(layer(p))!, r = k / n, y = on(p); for (const w of see.get(p)!) { const g = got.get(w) ?? { n: 0, k: 0, e: 0, v: 0 }; g.n++; if (y) g.k++; g.e += r; g.v += r * (1 - r); got.set(w, g); } }
  const all = [...got].filter(([, g]) => g.n >= BAR.games && g.v > 0).map(([w, g]) => ({ w, ...g, z: (g.k - g.e) / Math.sqrt(g.v), r: g.k / g.n, u: g.e / g.n })).filter((x) => Math.abs(x.z) >= BAR.z && Math.abs(x.r - x.u) >= BAR.gap);
  const line = (x: (typeof all)[number]): When => [x.w, x.n, x.k, Math.round(x.u * 1000) / 1000];
  return [...all.filter((x) => x.z > 0 && x.k >= BAR.took && x.r >= BAR.more * x.u).sort((a, b) => b.z - a.z).slice(0, BAR.up), ...all.filter((x) => x.z < 0 && x.e >= BAR.took && x.r <= BAR.less * x.u).sort((a, b) => a.z - b.z).slice(0, BAR.down)].map(line);
}
const LONG = [25, 35, 45];
/** `dead`: talents Valve has replaced since these games. */
export function variants(hero: Hero, mine: Play[], facts: StaticData, same: Map<number, number>, kind: Map<number, 0 | 1>, dead = new Set<number>()): Variants | undefined {
  const list = mine.filter((p) => p.pos), melee = new Map(facts.heroes.map((h) => [h.id, h.melee])), main = hero.ab.filter((a) => !a.own).map((a) => a.id);
  if (!list.length) return undefined;
  // Too few to say anything: only how many there are, so the page can say so.
  if (list.length < MIN.variants) { const none = () => ({ n: 0, l: [] }); return { n: list.length, met: [0, 0], first: none(), order: none(), items: none(), tal: hero.tal.map(none) }; }
  const lane = new Map(list.map((p) => [p, facing(p, melee, kind, true)])), team = new Map(list.map((p) => [p, facing(p, melee, kind, false)]));
  const pos = (p: Play) => `${p.pos}`, long = (p: Play) => `${p.pos}|${LONG.filter((x) => p.d >= x * 60).length}`, won = (l: Play[]) => l.filter((p) => p.won).length;
  const own = new Map(list.map((p) => [p, p.ab.map((a) => same.get(a) ?? a)])), enough = (k: number, n: number) => k >= BAR.took && k / n >= BAR.share;
  const pack = (games: Play[], see: Map<Play, When[0][]>, on: (p: Play) => boolean, layer: (p: Play) => string): Variant => { const y = games.filter(on), vs = against(games, see, { on, layer }); return { k: y.length, w: won(y), ...(vs.length ? { vs } : {}) }; };

  const started = list.filter((p) => main.includes(own.get(p)![0]) || own.get(p)![0] === STATS), one = (id: number) => (p: Play) => own.get(p)![0] === id;
  const first = [...new Set(started.map((p) => own.get(p)![0]))].map((id) => ({ id, ...pack(started, lane, one(id), pos) })).filter((x) => enough(x.k, started.length)).sort((a, b) => b.k - a.k);

  const deep = list.filter((p) => own.get(p)!.length >= 9), basic = hero.ab.slice(0, 3).map((a) => a.id);
  const key = new Map(deep.map((p) => { const a = own.get(p)!.slice(0, 9); return [p, basic.map((id) => a.filter((x) => x === id).length).join('')] as const; }));
  const order = [...new Set(key.values())].map((k) => ({ at: k, ...pack(deep, team, (p) => key.get(p) === k, pos) })).filter((x) => enough(x.k, deep.length)).sort((a, b) => b.k - a.k).slice(0, 4);

  const shop = list.filter((p) => p.buy.size), names = new Map<string, number>(); for (const p of shop) for (const k of p.buy.keys()) if (!HIDDEN.test(k)) names.set(k, (names.get(k) ?? 0) + 1);
  const mid = (v: number[]) => { const a = v.sort((x, y) => x - y); return a[Math.floor((a.length - 1) / 2)]; };
  const items: Variants['items']['l'] = [...names].filter(([, k]) => enough(k, shop.length)).map(([k]) => ({ id: k, at: mid(shop.filter((p) => p.buy.has(k)).map((p) => p.buy.get(k)!)), ...pack(shop, team, (p) => p.buy.has(k), long) })), still = items.filter((x) => AGHS.includes(x.id) && !x.vs).map((x) => x.id);

  const tal = hero.tal.map((pair) => {
    const ids = pair.map((x) => x.id); if (ids.some((x) => dead.has(x))) return { n: 0, l: [] };
    const games = list.filter((p) => own.get(p)!.some((a) => ids.includes(a))), side = (id: number) => (p: Play) => { const a = own.get(p)!, x = a.indexOf(id), y = a.indexOf(ids.find((z) => z !== id)!); return x >= 0 && (y < 0 || x < y); };
    return { n: games.length, l: games.length ? ids.map((id) => ({ id, ...pack(games, team, side(id), pos) })) : [] };
  });
  const met = (see: Map<Play, When[0][]>) => { const c = new Map<number, number>(); for (const l of see.values()) for (const w of l) if (typeof w === 'number') c.set(w, (c.get(w) ?? 0) + 1); return [...c.values()].filter((x) => x >= BAR.games).length; };
  return { n: list.length, met: [met(lane), met(team)], first: { n: started.length, l: first }, order: { n: deep.length, l: order }, items: { n: shop.length, l: items.filter((x) => x.vs).sort((a, b) => b.k - a.k), same: still }, tal };
}

/** Every hero's variants in one sample, each position on its own: what a core changes says nothing about the same hero as a support. */
export function every(all: Play[], facts: StaticData, abilityIds: Record<string, string>): Record<string, Record<string, Variants>> {
  const same = sameSkills(abilityIds), kind = kinds(all), by = new Map<number, Play[]>(); for (const p of all) { const g = by.get(p.h); if (g) g.push(p); else by.set(p.h, [p]); }
  return Object.fromEntries(facts.heroes.map((h) => [h.id, Object.fromEntries([1, 2, 3, 4, 5].flatMap((pos) => { const mine = (by.get(h.id) ?? []).filter((p) => p.pos === pos), v = mine.length >= MIN.role ? variants(h, mine, facts, same, kind) : undefined; return v ? [[pos, v]] : []; }))]));
}

/**
 * How often each item is bought against each enemy, and how often the same heroes in the same positions buy it in games as long, whoever is in front.
 * The furthest from chance first. `z`: how far.
 */
function shopping(all: Play[], see: Map<Play, When[0][]>): Map<When[0], { n: number; l: { k: string; took: number; e: number; z: number }[] }> {
  const list = all.filter((p) => p.pos && p.buy.size), names = [...new Set(list.flatMap((p) => [...p.buy.keys()]))].filter((k) => !/^(recipe|tpscroll)/.test(k)), at = new Map(names.map((k, i) => [k, i])), N = names.length;
  const base = new Map<number, { n: number; k: Float64Array }>(), layer = (p: Play) => (p.h * 8 + p.pos) * 8 + LONG.filter((x) => p.d >= x * 60).length, got = new Map<When[0], { n: number; k: Float64Array; e: Float64Array; v: Float64Array }>();
  for (const p of list) { let b = base.get(layer(p)); if (!b) base.set(layer(p), (b = { n: 0, k: new Float64Array(N) })); b.n++; for (const x of p.buy.keys()) { const i = at.get(x); if (i !== undefined) b.k[i]++; } }
  for (const b of base.values()) for (let i = 0; i < N; i++) b.k[i] /= b.n;
  for (const p of list) {
    const r = base.get(layer(p))!.k, has = [...p.buy.keys()].flatMap((x) => at.get(x) ?? []);
    for (const w of see.get(p)!) { let g = got.get(w); if (!g) got.set(w, (g = { n: 0, k: new Float64Array(N), e: new Float64Array(N), v: new Float64Array(N) })); g.n++; for (const i of has) g.k[i]++; for (let i = 0; i < N; i++) { g.e[i] += r[i]; g.v[i] += r[i] * (1 - r[i]); } }
  }
  return new Map([...got].map(([w, g]) => [w, { n: g.n, l: names.map((k, i) => ({ k, took: g.k[i], e: g.e[i], z: g.v[i] > 1e-9 ? (g.k[i] - g.e[i]) / Math.sqrt(g.v[i]) : 0 })).sort((a, b) => Math.abs(b.z) - Math.abs(a.z)) }]));
}

/** One hero in all its positions. There are many more comparisons than above, so a change has to be further from chance. `points`: skill points of difference, on average. */
export const OWN = { z: 4, /** For skill points and talents, that move less and are asked at several levels. */ firm: 4.6, games: MIN.against, took: 8, gap: 0.05, more: 1.25, less: 0.75, points: 0.15, up: 5, down: 4 };
/** Hero levels where the skill points are compared. */
const STEPS = [3, 5, 7, 9];
/** What the players of each hero change against each enemy: every game is compared with the same hero in the same position (and, for items, in games as long). */
export function turns(all: Play[], facts: StaticData, abilityIds: Record<string, string>): Record<string, Record<string, Turn>> {
  const same = sameSkills(abilityIds), kind = kinds(all), by = new Map<number, Play[]>(); for (const p of all) if (p.pos) { const g = by.get(p.h); if (g) g.push(p); else by.set(p.h, [p]); }
  return Object.fromEntries(facts.heroes.map((hero) => {
    const list = by.get(hero.id) ?? [], out = new Map<When[0], Turn>(), see = new Map(list.map((p) => [p, facing(p, new Map(), kind, false)])), met = new Map<When[0], number>(); for (const l of see.values()) for (const w of l) met.set(w, (met.get(w) ?? 0) + 1);
    const put = (w: When[0], f: (t: Turn) => void) => { let t = out.get(w); if (!t) out.set(w, (t = { n: met.get(w)! })); f(t); };
    /** Every enemy where a number of the game is far from the usual of its layer. */
    const test = (games: Play[], of: (p: Play) => number, layer: (p: Play) => string, tell: (w: When[0], x: { n: number; sum: number; mean: number; usual: number; z: number }) => void) => {
      const base = new Map<string, [number, number, number]>(); for (const p of games) { const b = base.get(layer(p)) ?? [0, 0, 0], y = of(p); b[0]++; b[1] += y; b[2] += y * y; base.set(layer(p), b); }
      const got = new Map<When[0], [number, number, number, number]>(); for (const p of games) { const [n, s, q] = base.get(layer(p))!, u = s / n, v = q / n - u * u; for (const w of see.get(p)!) { let g = got.get(w); if (!g) got.set(w, (g = [0, 0, 0, 0])); g[0]++; g[1] += of(p); g[2] += u; g[3] += v; } }
      for (const [w, [n, sum, e, v]] of got) if (n >= OWN.games && v > 1e-9) { const z = (sum - e) / Math.sqrt(v); if (Math.abs(z) >= OWN.firm) tell(w, { n, sum, mean: sum / n, usual: e / n, z }); }
    };
    const pos = (p: Play) => `${p.pos}`, r2 = (x: number) => Math.round(100 * x) / 100, r3 = (x: number) => Math.round(1000 * x) / 1000, far = (mean: number, usual: number) => Math.abs(mean - usual) >= OWN.gap && (mean > usual ? mean >= OWN.more * usual : mean <= OWN.less * usual);
    const deep = list.map((p) => [p, p.ab.map((a) => same.get(a) ?? a)] as const).filter(([, ab]) => ab.length >= 9), own = new Map(deep), games = deep.map(([p]) => p);
    hero.ab.slice(0, 3).forEach((a, i) => { for (const l of STEPS) test(games, (p) => own.get(p)!.slice(0, l).filter((x) => x === a.id).length, pos, (w, x) => { if (Math.abs(x.mean - x.usual) >= OWN.points) put(w, (t) => (t.s ??= []).push([i, l, r2(x.mean), r2(x.usual)])); }); });
    for (const [w, { n, l }] of shopping(list, see)) if (n >= OWN.games) {
      const sure = l.filter((x) => Math.abs(x.z) >= OWN.z && Math.max(x.took, x.e) >= OWN.took && far(x.took / n, x.e / n)); if (!sure.length) continue;
      put(w, (t) => { t.i = [...sure.filter((x) => x.z > 0).slice(0, OWN.up), ...sure.filter((x) => x.z < 0).slice(0, OWN.down)].map((x) => [x.k, x.took, r3(x.e / n)]); });
    }
    for (const pair of hero.tal) { const ids = pair.map((x) => x.id), chose = list.filter((p) => p.ab.some((a) => ids.includes(a))), first = (p: Play) => p.ab.find((a) => ids.includes(a)); for (const id of ids) test(chose, (p) => (first(p) === id ? 1 : 0), pos, (w, x) => { if (x.mean > x.usual && x.sum >= OWN.took && far(x.mean, x.usual)) put(w, (t) => (t.t ??= []).push([id, x.sum, x.n, r3(x.usual)])); }); }
    return [hero.id, Object.fromEntries(out)];
  }));
}

/** For all the heroes of one position together there are thousands of games against each enemy, so smaller changes are already sure. `gap`: points of difference. */
export const WIDE = { z: 3.1, gap: 0.015, more: 1.15, less: 0.85, took: 20, up: 12, down: 8 };
/**
 * What the players of each position buy more or less against each enemy. Every game is compared with the same hero in the same position and in games as long,
 * so it is never only that the enemy meets certain heroes. Few heroes have enough games of their own against every enemy, and these fill the gap, always with their name.
 */
export function swaps(all: Play[]): Record<string, Record<string, Swap>> {
  const kind = kinds(all), out: Record<string, Record<string, Swap>> = {};
  for (const pos of [1, 2, 3, 4, 5]) {
    const list = all.filter((p) => p.pos === pos), see = new Map(list.map((p) => [p, facing(p, new Map(), kind, false)]));
    out[pos] = Object.fromEntries([...shopping(list, see)].filter(([, g]) => g.n >= MIN.swap).flatMap(([w, g]) => {
      const l = g.l.filter((x) => Math.abs(x.z) >= WIDE.z && Math.abs(x.took - x.e) >= WIDE.gap * g.n && Math.max(x.took, x.e) >= WIDE.took && (x.z > 0 ? x.took >= WIDE.more * x.e : x.took <= WIDE.less * x.e));
      const best = [...l.filter((x) => x.z > 0).slice(0, WIDE.up), ...l.filter((x) => x.z < 0).slice(0, WIDE.down)]; return best.length ? [[w, { n: g.n, l: best.map((x) => [x.k, x.took, Math.round((1000 * x.e) / g.n) / 1000] as [string, number, number]) }]] : [];
    }));
  }
  return out;
}
