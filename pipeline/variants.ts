/**
 * What changes with the enemy: the first skill point, the skill order, the items and the talents.
 * Each choice is counted over all the hero's games, and again over the games with one thing in common: a certain enemy, a kind
 * of lane, or a team of mostly magical or physical heroes. A rate is compared with what the same positions (and, for items,
 * games as long) do on average, so "against X" never means only "in long games" or "as a support".
 * It is written down only when it is far from what chance gives (BAR). Below the minimum there is no line at all.
 */
import { MIN } from '../src/config';
import { STATS } from '../src/creators';
import type { Hero, StaticData, Variant, Variants, When } from '../src/types';
import { rows, sameSkills } from './aggregate';
import type { Pro } from './fetch';
import { damageTypes, type Parsed } from './parsed';

/** One hero in one match, with the five in front. `dmg`: physical, magical and pure damage to heroes. */
export interface Play { m: number; h: number; pos: number; lane: number; won: boolean; d: number; ab: number[]; buy: Map<string, number>; dmg: number[]; foes: Play[] }
/** `z`: how far from chance. `games`: with that enemy or lane. `took`: of those, with this choice. `more`/`less`: times the usual rate. `gap`: points of difference. */
export const BAR = { z: 3.6, games: MIN.against, took: 8, more: 1.25, less: 0.75, gap: 0.06, share: 0.04, up: 5, down: 3 };
const HIDDEN = /^(ward_|recipe|tpscroll|dust$|smoke_of_deceit|clarity|flask|enchanted_mango|faerie_fire|tango|blood_grenade|aghanims_shard$|madstone)/;

const link = (all: Play[]) => { const m = new Map<number, Play[]>(); for (const p of all) { const g = m.get(p.m); if (g) g.push(p); else m.set(p.m, [p]); } return m; };
const buys = (s: string, items: StaticData['items']) => { const o = new Map<string, number>(); for (const x of s.split(',')) { const i = x.lastIndexOf(':'), k = x.slice(0, i), t = Number(x.slice(i + 1)); if (items[k] && !HIDDEN.test(k)) o.set(k, Math.min(o.get(k) ?? Infinity, t)); } return o; };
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

  const shop = list.filter((p) => p.buy.size), names = new Map<string, number>(); for (const p of shop) for (const k of p.buy.keys()) names.set(k, (names.get(k) ?? 0) + 1);
  const mid = (v: number[]) => { const a = v.sort((x, y) => x - y); return a[Math.floor((a.length - 1) / 2)]; };
  const items = [...names].filter(([, k]) => enough(k, shop.length)).map(([k]) => ({ id: k, at: mid(shop.filter((p) => p.buy.has(k)).map((p) => p.buy.get(k)!)), ...pack(shop, team, (p) => p.buy.has(k), long) })).sort((a, b) => b.k - a.k);

  const tal = hero.tal.map((pair) => {
    const ids = pair.map((x) => x.id); if (ids.some((x) => dead.has(x))) return { n: 0, l: [] };
    const games = list.filter((p) => own.get(p)!.some((a) => ids.includes(a))), side = (id: number) => (p: Play) => { const a = own.get(p)!, x = a.indexOf(id), y = a.indexOf(ids.find((z) => z !== id)!); return x >= 0 && (y < 0 || x < y); };
    return { n: games.length, l: games.length ? ids.map((id) => ({ id, ...pack(games, team, side(id), pos) })) : [] };
  });
  const met = (see: Map<Play, When[0][]>) => { const c = new Map<number, number>(); for (const l of see.values()) for (const w of l) if (typeof w === 'number') c.set(w, (c.get(w) ?? 0) + 1); return [...c.values()].filter((x) => x >= BAR.games).length; };
  return { n: list.length, met: [met(lane), met(team)], first: { n: started.length, l: first }, order: { n: deep.length, l: order }, items: { n: shop.length, l: items }, tal };
}

/** Every hero's variants in one sample. `dead`: the talents of a hero that Valve has replaced since. */
export function every(all: Play[], facts: StaticData, abilityIds: Record<string, string>, dead: (h: Hero) => Set<number> = () => new Set()): Record<string, Variants> {
  const same = sameSkills(abilityIds), kind = kinds(all), by = new Map<number, Play[]>(); for (const p of all) { const g = by.get(p.h); if (g) g.push(p); else by.set(p.h, [p]); }
  return Object.fromEntries(facts.heroes.flatMap((h) => { const v = variants(h, by.get(h.id) ?? [], facts, same, kind, dead(h)); return v ? [[h.id, v]] : []; }));
}
/** Leaves only what still exists after Valve changed something. */
export function prune(v: Variants, hero: Hero, facts: StaticData, dead: Set<number>): Variants {
  const legal = new Set([STATS, ...hero.ab.map((a) => a.id)]), known = new Set(facts.heroes.map((h) => h.id));
  const vs = <T extends Variant>({ vs: list, ...x }: T) => { const l = list?.filter((w) => typeof w[0] !== 'number' || known.has(w[0])); return { ...x, ...(l?.length ? { vs: l } : {}) } as unknown as T; };
  return { n: v.n, met: v.met, first: { n: v.first.n, l: v.first.l.filter((x) => legal.has(x.id)).map(vs) }, order: { n: v.order.n, l: v.order.l.map(vs) }, items: { n: v.items.n, l: v.items.l.filter((x) => facts.items[x.id]).map(vs) },
    tal: v.tal.map((t, i) => { const ids = hero.tal[i].map((x) => x.id); return t.l.some((x) => !ids.includes(x.id)) || ids.some((x) => dead.has(x)) ? { n: 0, l: [] } : { n: t.n, l: t.l.map(vs) }; }) };
}
