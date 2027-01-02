import { MIN, START_GOLD, THIN } from './config';
import type { Ability, Effect, Hero, HeroView, Item, Purpose, Snapshot, Tally } from './types';

export const rate = (t: Tally | undefined, min = 1) => (t && t[0] >= min ? t[1] / t[0] : null);
export const total = (br?: Record<string, Tally>): Tally =>
  Object.values(br ?? {}).reduce<Tally>(([a, b], [n, w]) => [a + n, b + w], [0, 0]);

/** The positions a hero is really played in: one of every ten of its games or more, or one of every twenty with enough games to say something. Most played first. */
export function rolesOf(rows: [number, number, number][] | undefined): { pos: number; n: number; w: number; share: number }[] {
  const all = (rows ?? []).reduce((a, r) => a + r[1], 0); if (all < MIN.position) return [];
  return (rows ?? []).map(([pos, n, w]) => ({ pos, n, w, share: n / all })).filter((r) => r.share >= 0.1 || (r.share >= 0.05 && r.n >= MIN.proGames)).sort((a, b) => b.n - a.n);
}

/** The same list with the win rate of each one, or null while nobody can say. */
export function positions(h?: Pick<HeroView, 'pos'>) { const l = rolesOf(h?.pos); return l.length ? l.map(({ pos, share, n, w }) => ({ pos, share, n, wr: rate([n, w], MIN.position) })) : null; }

/** Lane plus gold rank: the three highest earners are the cores of their lanes, the other two the supports. 0 = unknown. */
export function position(team: { gpm: number | null; role: number | null }[], p: { gpm: number | null; role: number | null }) {
  const core = team.filter((q) => (q.gpm ?? 0) > (p.gpm ?? 0)).length < 3;
  if (p.role === 1) return core ? 1 : 5;
  if (p.role === 2) return core ? 2 : 4;
  return p.role === 3 || p.role === 4 ? (core ? 3 : 4) : 0;
}
/** Where deaths are split: the lane until 10:00, the middle until 25:00, and the end of the game. */
export const phaseOf = (second: number) => (second < 600 ? 0 : second < 1500 ? 1 : 2);

/** A team fight as OpenDota cuts them: three deaths or more, close together. `players`: what each of the ten used in it. */
export interface Fight { start: number; end: number; players: { item_uses?: Record<string, number> | null; deaths?: number; damage?: number; healing?: number }[] }
/** The most seconds Black King Bar takes to be ready again. */
const RECHARGE = 95;
/**
 * How each death of player `i` came, one letter each, and after the bar how many times they used Black King Bar outside team fights.
 * Before buying it: `f` in a team fight, `-` outside. With it: `u` used in that fight, `n` not used in it, `o` outside. In capitals (`N`, `O`) they had
 * used it in another fight so shortly before that it may not have been ready. OpenDota keeps the uses of each fight and of the whole match, never their second.
 */
export function howDied(i: number, dead: number[], bought: number | undefined, uses: number, fights: Fight[]): string {
  const of = (f: Fight) => f.players[i]?.item_uses?.black_king_bar ?? 0, list = [...fights].sort((a, b) => a.start - b.start);
  // Two fights can share some seconds, and then a use is counted in both. Counting it once leaves more uses outside, so nobody is blamed for one we missed.
  let inside = 0, top = 0, end = -Infinity; for (const f of list) { if (f.start > end) { inside += top; top = 0; } top = Math.max(top, of(f)); end = Math.max(end, f.end); } inside += top;
  const one = (t: number) => {
    const here = list.filter((f) => f.start <= t && t <= f.end); if (bought === undefined || t < bought) return here.length ? 'f' : '-';
    if (here.some((f) => of(f) > 0)) return 'u'; const near = list.some((f) => !here.includes(f) && of(f) > 0 && f.start < t && f.end > t - RECHARGE); return here.length ? (near ? 'N' : 'n') : near ? 'O' : 'o';
  };
  return `${dead.map(one).join('')}|${Math.max(0, uses - inside)}`;
}
/** Deaths of one game in one stretch: how many, how many outside team fights, how many with Black King Bar already bought, and of those the ones where it is certain that they did not use it and the ones where they did. */
export interface Fell { n: number; out: number; had: number; no: number; used: number }
/** Outside team fights each use can only have come before one death. So with 3 deaths and 1 use, at least 2 came without it. */
export function fell(how: string, dead: number[]): [Fell, Fell, Fell] {
  const [marks, free] = how.split('|'), of = (ph: number): Fell => { const l = [...marks].filter((_, i) => phaseOf(dead[i]) === ph), k = (s: string) => l.filter((x) => s.includes(x)).length; return { n: l.length, out: k('-oO'), had: k('unNoO'), no: k('n') + Math.max(0, k('o') - Number(free)), used: k('u') }; };
  return [of(0), of(1), of(2)];
}

/** A tenth of a win point is the finest thing on the screen, as `pts` writes it. */
const tenth = (v: number) => Math.round(1000 * v) + 0;
/** A difference bigger than its margin, judged by the two numbers as the screen shows them: 2.9 with a margin of 2.9 is a tie, whatever the hidden decimals say, and a tie proves nothing. */
export const beyond = (v: number, off: number) => Math.abs(tenth(v)) > tenth(off);
/**
 * How much the gold between two lane rivals moves from one game to the next, by position: the standard deviation inside each pair of heroes at minute 10,
 * measured on 12,000 matches of 7.42 read whole (December 25, 2026): 985, 948 and 985 for the cores, 566 for both supports.
 */
const SWING = [0, 985, 950, 985, 570, 570];
/** How far a mean gap of gold can be from the true one with these games. */
export const goldOff = (n: number, pos: number) => Math.round((1.96 * SWING[pos]) / Math.sqrt(n));
/** A lane is even when its whole margin stays under this much gold at minute 10, to one side and to the other. */
export const EVEN = 150;
export type LaneIs = 'good' | 'bad' | 'even' | 'maybe';
/** The one rule for a lane against a rival, everywhere: good or hard only beyond its margin and with enough games, and even only when the margin leaves no room for anything else. The rest isn't known yet. */
export const laneIs = (gold: number, n: number, pos: number): LaneIs => { const g = Math.abs(gold), off = goldOff(n, pos); return g + off <= EVEN ? 'even' : n < THIN.lane || g <= off || g < EVEN ? 'maybe' : gold > 0 ? 'good' : 'bad'; };
export interface Edge { id: number; kind: 'vs' | 'al'; n: number; wr: number; lift: number; solid: boolean }
/** Win points above what both heroes' usual win rates predict. Solid = outside a 95% margin of error, at the precision of the screen. */
export function edge(a: Tally, b: Tally, t: Tally, kind: 'vs' | 'al'): Edge | null {
  if (t[0] < MIN.matchup || !a[0] || !b[0]) return null;
  const wr = t[1] / t[0], wa = a[1] / a[0], wb = b[1] / b[0];
  const lift = kind === 'vs' ? wr - (0.5 + wa - wb) : wr - (wa + wb - 0.5);
  return { id: 0, kind, n: t[0], wr, lift, solid: beyond(lift, margin(t[0])) };
}
export function edges(s: Snapshot, id: number, kind: 'vs' | 'al'): Edge[] {
  const h = s.heroes[id], mine = total(h?.br), out: Edge[] = [];
  for (const [other, t] of Object.entries(h?.[kind] ?? {})) {
    const e = edge(mine, total(s.heroes[other]?.br), t, kind);
    if (e) out.push({ ...e, id: Number(other) });
  }
  return out.sort((a, b) => a.lift - b.lift);
}
/** The ones that go one way, strongest first: the clear ones (`rows`) and, up to `most` in all, the next ones without being sure (`maybe`). Few matchups are clear in one month, and an empty page helps nobody. */
export function leaning(list: Edge[], up: boolean, most = 6): { rows: Edge[]; maybe: Edge[] } {
  const l = (up ? [...list].reverse() : list).filter((e) => (up ? e.lift > 0 : e.lift < 0)), rows = l.filter((e) => e.solid).slice(0, most);
  return { rows, maybe: l.filter((e) => !e.solid).slice(0, most - rows.length) };
}
/** How often two heroes met, whatever the number. */
export const met = (s: Snapshot, a: number, b: number, kind: 'vs' | 'al') => (s.heroes[a]?.[kind]?.[b] ?? s.heroes[b]?.[kind]?.[a])?.[0] ?? 0;
/** A pair counted from either hero's side: B's games against A are A's games against B with the result flipped. */
export function pair(s: Snapshot, a: number, b: number, kind: 'vs' | 'al'): Edge | null {
  const own = s.heroes[a]?.[kind]?.[b], theirs = s.heroes[b]?.[kind]?.[a];
  const t: Tally | undefined = own ?? (theirs && (kind === 'vs' ? [theirs[0], theirs[0] - theirs[1]] : theirs));
  const e = t && edge(total(s.heroes[a]?.br), total(s.heroes[b]?.br), t, kind);
  return e ? { ...e, id: b } : null;
}

const starters = new Set(['boots', 'circlet', 'slippers', 'mantle', 'gauntlets', 'branches', 'quelling_blade']);
/** Wards, smoke, dust and the like: what a support carries for the team. They have a list of their own, so no page of a support is without them. */
export const KIT = ['ward_observer', 'ward_sentry', 'smoke_of_deceit', 'dust', 'blood_grenade', 'gem', 'infused_raindrop'];
/** From this share of the games on, an item bought after the lane is part of the build. Supports buy less and choose more, so theirs is lower, and the page says it. */
/**
 * Whether some of the games win more or less than the rest of the same list: `n` games and `w` wins out of `N` and `W`. `off`: how far the difference can move by chance, 95 of every 100 times.
 * One more win and one more loss on each side: with 20 wins of 20, the plain rule says that there is no luck at all.
 */
export function vsRest(n: number, w: number, N: number, W: number): { wr: number; rest: number; lift: number; off: number; solid: boolean } {
  const part = (a: number, b: number) => { const p = (a + 1) / (b + 2); return (p * (1 - p)) / (b + 2); }, wr = w / n, rest = N > n ? (W - w) / (N - n) : wr, off = 1.96 * Math.sqrt(part(w, n) + part(W - w, N - n)); return { wr, rest, lift: wr - rest, off, solid: Math.abs(wr - rest) > off };
}
/** Under half of the games, a starting purchase is only one of many. */
export const USUAL = 0.5;
/** Kinds of lane need this many times what luck gives before the page says that one matters: there are three of them in hundreds of positions. */
const LANE_SURE = 3.3;
/** Which kind of lane goes with a purchase more or less than the others. `at`: its place in `lane`. Nothing when chance alone can explain it. */
export function laneOf(lane: [number, number][]): { at: number; more: boolean } | null {
  const l = lane.map(([n, k], at) => { const N = lane.reduce((a, x) => a + x[0], 0) - n, K = lane.reduce((a, x) => a + x[1], 0) - k, p = (k + K) / (n + N), v = p * (1 - p) * (1 / n + 1 / N); return { at, n, z: n >= MIN.against && N >= MIN.against && v > 0 ? (k / n - K / N) / Math.sqrt(v) : 0 }; }).sort((a, b) => Math.abs(b.z) - Math.abs(a.z))[0];
  return l && Math.abs(l.z) >= LANE_SURE ? { at: l.at, more: l.z > 0 } : null;
}
/** From this price on an item is a big one, in the whole app. */
export const BIG = 1000;
/** An item is one of the late game when the middle one of its purchases came after this second: minute 27. */
export const LATE = 1620;
export const coreShare = (role: number | undefined) => ((role ?? 0) >= 4 ? 0.2 : 0.3);
/** The first ones of a list for as long as the starting gold lasts. One that no longer fits leaves its place to the next. */
export function within<T extends { k: string; q: number }>(l: T[], items: Record<string, Item>): T[] { let left = START_GOLD; return l.filter((e) => { const c = (items[e.k]?.c ?? Infinity) * e.q; if (c > left) return false; left -= c; return true; }); }
export function itemPlan(h: HeroView | undefined, items: Record<string, Item>) {
  const src = h?.items;
  if (!src || src.n < MIN.proGames) return null;
  type Row = (typeof src.list)[number];
  /** `into`: a piece, with what it mostly ends inside of and in how many of its games. */ interface Told { k: string; share: number; n: number; wr: number | null; at: number; into?: string; done?: number }
  const row = ([k, n, w, at]: Row): Told => ({ k, share: n / src.n, n, wr: rate([n, w], MIN.item), at }), CORE = coreShare(h?.role);
  const by = new Map(src.list.map((e) => [e[0], e]));
  /** As it is on the screen: with 20 % asked for, one that says 20 % is in. */
  const often = (e: Row, of: number) => Math.round((100 * e[1]) / src.n) >= Math.round(100 * of);
  /** The big item most games begin with. The page names it on top, so it is in the plan too, also when fewer than the rest buy it. */
  const own = h?.big?.[String(h.role ?? 0)], lead = own && own.n >= MIN.proGames ? own.l.find((x) => items[x[0]])?.[0] : undefined;
  /** Of two boots, the ones that this week go into more games when until now it was the other way round. */
  const week = src.week, shoes = (week?.l ?? []).filter((e) => items[e[0]]?.of.includes('boots') && items[e[0]].c < 2000 && by.has(e[0])), rise = week && shoes.find((u) => shoes.some((d) => u[2] > d[2] && by.get(u[0])![1] < by.get(d[0])![1])), fall = rise && shoes.filter((d) => rise[2] > d[2] && by.get(rise[0])![1] < by.get(d[0])![1]).sort((a, b) => b[2] - a[2])[0];
  const turn = week && rise && fall ? { up: rise[0], down: fall[0], now: [rise[2] / week.b, fall[2] / week.b] as [number, number], all: [by.get(rise[0])![1] / src.n, by.get(fall[0])![1] / src.n] as [number, number], n: week.b } : null;
  /** A part bought late mostly because something bigger is built from it. */
  const isPart = (e: Row) => e[3] > 720 && src.list.some((t) => items[t[0]]?.of.includes(e[0]) && t[1] >= 0.5 * e[1]);
  /** What each item is bought before the horn, one by one. Together they cost more than there is: half of the players choose one and the other half another. */
  const single = src.list.filter((e) => e[4] / src.n >= 0.15).sort((a, b) => b[4] - a[4]).map((e) => ({ ...row(e), share: e[4] / src.n, q: 1 }));
  // The whole purchase of a real game, which fits in the gold everybody starts with. With too few of those, the most bought ones for as long as the gold lasts.
  const opens = src.open, start = opens ? opens.l.map(([k, q, m]) => { const e = by.get(k); return /* One same count for all of them: the games that say the whole purchase. */ { k, share: m / opens.n, n: m, wr: e ? row(e).wr : null, at: e?.[3] ?? 0, q }; }) : within(single, items), gold = opens?.gold ?? start.reduce((a, e) => a + items[e.k].c * e.q, 0);
  const pool = src.list.filter((e) => items[e[0]] && items[e[0]].k !== 'c' && !starters.has(e[0]) && e[4] / Math.max(1, e[1]) < 0.5 && (e[0] === lead || !isPart(e)));
  const early = pool.filter((e) => e[3] <= 720 && (often(e, 0.2) || e[0] === lead)).sort((a, b) => a[3] - b[3]).map(row);
  /** The pieces it plays with for minutes before the big item: Dragon Lance is a part of Drow's build as much as the Pike it becomes. */
  const held = (src.parts ?? []).filter(([k, n, , at]) => items[k] && (k === lead || (at > 720 && at <= LATE && often([k, n, 0, at, 0], CORE))) && !pool.some((e) => e[0] === k)).map(([k, n, w, at, into, done]): Told => ({ ...row([k, n, w, at, 0]), into, done }));
  const core = [...pool.filter((e) => e[3] > 720 && (often(e, CORE) || e[0] === lead)).map(row), ...held].sort((a, b) => a.at - b.at);
  const rest = pool.filter((e) => e[1] >= MIN.item && !KIT.includes(e[0]) && e[0] !== lead && !often(e, e[3] <= 720 ? 0.2 : CORE)).sort((a, b) => b[1] - a[1]).map(row);
  const kit = KIT.map((k) => by.get(k)).filter((e): e is Row => !!e).filter((e) => e[1] / src.n >= 0.15 && e[1] >= MIN.role).sort((a, b) => b[1] - a[1]).map(row);
  const soon = early.filter((e) => !KIT.includes(e.k)), later = core.filter((e) => !KIT.includes(e.k)), out = new Map([...start, ...single].map((e) => [e.k, e.share]));
  /** The whole build in one list: what comes after the lane and, of the first minutes, what costs as much as a big item. Kaya at minute 10 is as much a part of it as the boots at 17. */
  const main = [...soon.filter((e) => items[e.k].c >= BIG && (Math.round(100 * e.share) >= Math.round(100 * CORE) || e.k === lead)), ...later].sort((a, b) => a.at - b.at);
  /** What many buy before minute 12 and the list of the first minutes leaves out: what is spent, and pieces that end inside of something else. What the first list already tells isn't here again. */
  const skipped = src.list.filter((e) => e[3] <= 720 && e[1] / src.n >= 0.2 && items[e[0]] && !KIT.includes(e[0]) && !soon.some((x) => x.k === e[0]) && (out.get(e[0]) ?? 0) < (0.5 * e[1]) / src.n).sort((a, b) => b[1] - a[1]).map((e) => ({ k: e[0], share: e[1] / src.n, spent: items[e[0]].k === 'c' }));
  const past = [...later, ...rest].filter((e) => e.at > LATE);
  /** What it already carries by then, to tell what an item of the late game makes better: Swift Blink is the Blink it had. */
  const had = new Set([...early, ...later].filter((e) => e.at <= LATE).map((e) => e.k)), betters = (k: string) => items[k].of.find((x) => had.has(x) && items[x]?.c >= BIG);
  return {
    n: src.n, lead, turn, start, /** What the start costs, and where it comes from: games that say it whole, and how many of them bought exactly this. */ opens: { gold, alt: opens?.alt ? { gold: opens.alt.gold, same: opens.alt.same, l: opens.alt.l.map(([k, q, m]) => ({ k, q, share: m / opens.n, n: m })) } : undefined, n: opens?.n ?? 0, same: opens?.same ?? 0, how: opens ? (opens.top ? 'top' as const : 'like' as const) : 'fit' as const, won: opens?.won, is: opens?.is, over: opens?.over }, /** Bought before the horn too, instead of something of `start` and not on top of it. */ instead: single.filter((e) => /* The first wards are free: they take nobody's place. */ items[e.k]?.c && !start.some((x) => x.k === e.k)), early: soon, core: later, main, skipped, kit, late: rest.filter((e) => e.at > LATE), flex: rest.filter((e) => e.at <= LATE), by,
    /** `main` up to minute 27: the block of the middle of the game. */ mid: main.filter((e) => e.at <= LATE),
    /** The late game, by minute: everything big bought after minute 27, by many or by few, with enough purchases to say something. No item is here and in `mid`. */ tail: past.filter((e) => e.n >= MIN.item && items[e.k].c >= BIG).sort((a, b) => a.at - b.at).map((e) => ({ ...e, /** Part of the plan: as many buy it as what the middle of the game asks for. The rest is only for some games. */ plan: Math.round(100 * e.share) >= Math.round(100 * CORE), up: betters(e.k) })),
    /** Late too and bought by many, but in too few games. The page names them with their count and no win rate. */ thin: past.filter((e) => e.n < MIN.item).sort((a, b) => b.n - a.n),
  };
}
export type Plan = NonNullable<ReturnType<typeof itemPlan>>;

/** Items pros really bought on this hero, grouped by what Valve's text says they do. */
export function situational(h: HeroView | undefined, items: Record<string, Item>, purposes: Record<Purpose, string[]>) {
  const plan = itemPlan(h, items);
  if (!plan) return null;
  /** One item, one place: under the first thing it does, which also says the others. */ const all = Object.keys(purposes) as Purpose[], first = (k: string) => all.find((p) => purposes[p].includes(k));
  return all.map((purpose) => ({
    purpose,
    rows: purposes[purpose].filter((k) => first(k) === purpose).map((k) => plan.by.get(k)).filter((e) => e && e[1] >= MIN.item)
      .map((e) => ({ k: e![0], n: e![1], share: e![1] / plan.n, at: e![3], also: all.filter((p) => p !== purpose && purposes[p].includes(e![0])) })).sort((a, b) => b.n - a.n),
  })).filter((g) => g.rows.length);
}

/** The skill a talent talks about, found by its English name. Null for talents about health, speed or damage. */
export function skillInTalent(hero: Hero, en: string) {
  const text = ` ${en.toLowerCase().replace(/[^a-z0-9']+/g, ' ')} `;
  return hero.ab.filter((a) => text.includes(` ${a.en.toLowerCase().replace(/[^a-z0-9']+/g, ' ').trim()} `)).sort((a, b) => b.en.length - a.en.length)[0] ?? null;
}
export const talents = (hero: Hero, h?: HeroView) => hero.tal.map((side, i) => {
  const t = side.map((x) => h?.tal?.[x.id] ?? ([0, 0] as Tally)), n = t[0][0] + t[1][0];
  return { level: 10 + 5 * i, n, sides: side.map((x, j) => ({ t: x, n: t[j][0], w: t[j][1], share: n >= MIN.talentTier ? t[j][0] / n : null, wr: rate(t[j], MIN.talentTier) })) };
});

/** Days that make "lately". They are compared with the ones before them, which must be as many at least. */
export const LATELY = 7;
/** How much more the first sample wins, or 0 when luck alone can explain it. */
export const apart = (a: Tally, b: Tally) => { const p = (a[1] + b[1]) / (a[0] + b[0]), by = a[1] / a[0] - b[1] / b[0]; return Math.abs(by) > 1.96 * Math.sqrt(p * (1 - p) * (1 / a[0] + 1 / b[0])) ? by : 0; };
/** Games and wins of a hero in the last seven full days and in the ones before, all of this patch. Two samples, never added. */
export function trend(s: Snapshot, id: number) {
  const days = s.history.filter((d) => d.patch === s.patch.id), sum = (l: typeof days) => l.reduce<Tally>(([n, w], d) => [n + (d.h[id]?.[0] ?? 0), w + (d.h[id]?.[1] ?? 0)], [0, 0]);
  if (days.length < 2 * LATELY) return null;
  const old = days.slice(0, -LATELY), late = days.slice(-LATELY), a = sum(old), b = sum(late); if (a[0] < MIN.bracket || b[0] < MIN.bracket) return null;
  // The difference of the two percentages as they are on the screen, right next to it.
  const raw = b[1] / b[0] - a[1] / a[0], delta = (tenth(b[1] / b[0]) - tenth(a[1] / a[0])) / 1000, off = Math.sqrt(0.25 / a[0] + 0.25 / b[0]); return { from: old[0].day, /** The last day before `cut`. */ end: old[old.length - 1].day, cut: late[0].day, to: late[LATELY - 1].day, a, b, delta, /** How far chance alone can move it, 95 of 100 times. */ off: 1.96 * off, solid: beyond(delta, 1.96 * off), sure: Math.abs(raw) > 3 * off };
}
export function meta(s: Snapshot) {
  const matches = s.sources.ranked.matches, rows = Object.entries(s.heroes).map(([id, h]) => { const t = total(h.br); return { id: Number(id), n: t[0], pick: matches ? t[0] / matches : 0, wr: rate(t, MIN.bracket) }; });
  return { winners: rows.filter((r) => r.wr !== null && r.pick >= MIN.metaPickRate).sort((a, b) => b.wr! - a.wr!), picked: [...rows].sort((a, b) => b.n - a.n) };
}

/** The four main skills and, for Invoker, the spells he makes. */
export const skillsOf = (hero: Hero) => [...hero.ab, ...(hero.more ?? [])];
/** Longest control at max level. Passive procs are left out: you can't start a combo with them. */
/** Seconds at max level, longest first. 0: Valve doesn't say how long it lasts. */
export const controls = (hero: Hero) => skillsOf(hero).filter((a) => a.ctl && a.t !== 'passive')
  .map((a) => ({ a, secs: a.ctl!.s.at(-1) ?? 0 })).sort((x, y) => y.secs - x.secs);

/** Effects that leave your items in your hands. */
const FREE: Effect[] = ['silence', 'root', 'disarm'];
/** At least a second at max level: less than that is over before anybody reacts. */
const lasts = (a: Ability) => (a.ctl!.s.at(-1) ?? 0) >= 1;
/** What Valve's data says about a group of heroes. Counts only, no opinion. */
export function readTeam(team: Hero[]) {
  const all = team.flatMap((h) => skillsOf(h).map((a) => ({ h, a })));
  const ctl = all.filter((x) => x.a.ctl && x.a.t !== 'passive');
  const dmg = (kind: Ability['dt']) => all.filter((x) => x.a.dt === kind);
  return {
    ctl, blocked: ctl.filter((x) => x.a.bkb === false && !x.a.ctl!.wall), pierce: ctl.filter((x) => x.a.bkb === true),
    /** You can still use an item with it on, and a basic dispel takes it off. Stunned, asleep or hexed you can't use anything. */
    basic: ctl.filter((x) => x.a.dis === 'y' && FREE.includes(x.a.ctl!.e) && lasts(x.a)),
    /** What holds you, and only a strong dispel ends. A pull or a push of a moment is over before anything can take it off. */
    strong: ctl.filter((x) => x.a.dis === 's' && x.a.ctl!.e !== 'push' && x.a.ctl!.e !== 'trap' && lasts(x.a)),
    targeted: ctl.filter((x) => x.a.aim),
    inv: all.filter((x) => x.a.inv), eva: all.filter((x) => x.a.eva),
    /** Which skills deal each type. Plain attacks aren't skills: they are always physical. */ by: { Magical: dmg('Magical'), Physical: dmg('Physical'), Pure: dmg('Pure') },
  };
}
/** Which item purposes answer that team, each tied to the abilities that call for it. */
export function answers(team: Hero[]): { purpose: Purpose; why: { h: Hero; a: Ability }[] }[] {
  const r = readTeam(team);
  const list: [Purpose, { h: Hero; a: Ability }[]][] = [
    ['immune', r.blocked], ['dispel', r.basic], ['strongDispel', r.strong], ['reflect', r.targeted], ['sight', r.inv], ['pierce', r.eva],
  ];
  // The one that holds you the longest is the best reason, so it goes first.
  return list.filter(([, why]) => why.length).map(([purpose, why]) => ({ purpose, why: [...why].sort((a, b) => (b.a.ctl?.s.at(-1) ?? 0) - (a.a.ctl?.s.at(-1) ?? 0)) }));
}

/** How much a pairing counts, in percent: 300 games count a third, 600 half and 6,000 almost whole. */
export const weight = (n: number) => Math.round((100 * n) / (n + 600));
/**
 * What a pairing adds, in tenths of a point: the difference on the screen times the percentage on the screen. Worked out from the
 * rounded numbers on purpose, so whoever does the sum with what they see gets what they see. It can only pull towards zero.
 */
export const worth = (e: Pick<Edge, 'lift' | 'n'>) => { const v = (tenth(e.lift) * weight(e.n)) / 100; return Math.sign(v) * Math.round(Math.abs(v)) + 0; };
/** Games behind a suggestion for each hero that was put, on average. The rule and the mark on the screen use this number, so both always say the same. */
export const perHero = (r: Pick<Suggestion, 'parts'>) => { const l = r.parts.flatMap((p) => (p.e ? [p.e.n] : [])); return l.length ? Math.floor(l.reduce((a, n) => a + n, 0) / l.length) : 0; };
/** So few games per pairing that the result can still change a lot. */
export const thin = (r: Pick<Suggestion, 'parts'>) => perHero(r) < THIN.draft;
/** The same bar for a win rate that is about nobody in front: under it the number is shown with a warning. */
/** The ones with a small sample that add more points than the best one with a big sample, as the screen shows them. The list of big samples goes on top, so it has to say that they exist. */
export function higher<T extends { score: number }>(big: T[], small: T[]): T[] { const top = Math.max(...big.map((r) => Math.round(1000 * r.score))); return big.length ? small.filter((r) => Math.round(1000 * r.score) > top).sort((a, b) => b.score - a.score) : []; }
export const thinRate = (n: number) => n < THIN.draft;
/** How far the true number can be from the one shown, in win points: 95 of 100 times it is closer. */
export const margin = (n: number) => 1.96 * Math.sqrt(0.25 / n);
/** How far each part of the points can be from the true one, in tenths as on the screen: what it wins overall, and every pairing for as much as it weighs in the sum. The whole is made from those same tenths, so whoever does the sum gets what they see. */
export const margins = (s: Snapshot, r: Pick<Suggestion, 'id' | 'parts'>) => {
  const base = tenth(margin(Math.max(1, total(s.heroes[r.id]?.br)[0]))), own = r.parts.map((p) => (p.e ? tenth(margin(p.e.n)) : 0)), parts = r.parts.map((p, i) => (p.e ? Math.round((own[i] * weight(p.e.n)) / 100) : 0));
  return { base, own, parts, total: Math.round(Math.hypot(base, ...parts)) };
};
/** How far the points of a suggestion can be from the true ones. */
export const spread = (s: Snapshot, r: Pick<Suggestion, 'id' | 'parts'>) => margins(s, r).total / 1000;
export interface Suggestion { id: number; score: number; base: number; known: number; asked: number; parts: { id: number; kind: 'vs' | 'al'; e: Edge | null }[] }
/** The same sum with every decimal, only to order two heroes with the same points. */
const fine = (r: Suggestion) => r.base + r.parts.reduce((a, p) => a + (p.e ? (p.e.lift * p.e.n) / (p.e.n + 600) : 0), 0);
export function suggest(s: Snapshot, foes: number[], mates: number[], pos: number, roles = (id: number) => positions(s.heroes[id])): Suggestion[] {
  const taken = new Set([...foes, ...mates]), asked = foes.length + mates.length;
  if (!asked) return [];
  return Object.keys(s.heroes).map(Number).filter((id) => !taken.has(id)).filter((id) => {
    if (!pos) return true;
    return roles(id)?.some((p) => p.pos === pos) ?? false;
  }).map((id) => {
    const parts = [
      ...foes.map((f) => ({ id: f, kind: 'vs' as const, e: pair(s, id, f, 'vs') })),
      ...mates.map((m) => ({ id: m, kind: 'al' as const, e: pair(s, id, m, 'al') })),
    ];
    // Everything in the tenths of the screen: what it wins overall plus what each pairing adds is the score, with nothing hidden in between.
    const base = tenth((rate(total(s.heroes[id]?.br), MIN.bracket) ?? 0.5) - 0.5);
    const known = parts.filter((p) => p.e);
    return { id, base: base / 1000, known: known.length, asked, parts, score: known.reduce((a, p) => a + worth(p.e!), base) / 1000 };
  }).filter((r) => r.known > 0).sort((a, b) => b.known - a.known || b.score - a.score || fine(b) - fine(a));
}

/**
 * Every one-to-one game against these heroes, counted together. Hardly any match has that exact enemy team, so this is
 * the honest way to put a number on it. A match with two of them counts once for each.
 */
export function against(s: Snapshot, id: number, foes: number[]) {
  const rows = foes.map((f) => pair(s, id, f, 'vs')).filter((e) => e !== null), n = rows.reduce((a, e) => a + e.n, 0);
  return n ? { n, wr: rows.reduce((a, e) => a + e.wr * e.n, 0) / n, known: rows.length } : null;
}
/**
 * Why a hero wins that often against these enemies, as a sum in tenths of a point that adds up on the screen: what it wins in general, what
 * comes from the enemies being weaker or stronger than normal (any hero gets the same, so it gives no points), and what is left, which is the matchup itself.
 */
export function why(s: Snapshot, id: number, foes: number[]): { wr: number; base: number; foes: number; cross: number } | null {
  const mine = rate(total(s.heroes[id]?.br), MIN.bracket), x = against(s, id, foes); if (mine === null || !x) return null;
  const rows = foes.flatMap((f) => { const e = pair(s, id, f, 'vs'), r = rate(total(s.heroes[f]?.br)); return e && r !== null ? [[e.n, r]] : []; }), usual = rows.reduce((a, [n, r]) => a + n * r, 0) / x.n;
  // The matchup keeps its own rounding, because the same number is on the card of each enemy. The strength of the enemies takes the leftover tenth.
  const wr = tenth(x.wr), base = tenth(mine), cross = tenth(x.wr - mine - (0.5 - usual)); return { wr: wr / 1000, base: base / 1000, foes: (wr - base - cross) / 1000, cross: cross / 1000 };
}
export type Trend = NonNullable<ReturnType<typeof trend>>;
export interface Rise { id: number; tr: Trend; on: Edge[] }
/**
 * Heroes with a proven edge over one of mine that also win more in the last seven days than before, beyond the margin of error.
 * `on`: which of mine, with the games behind it. Null while there are too few days to compare.
 */
export function rising(s: Snapshot, mine: number[]): Rise[] | null {
  if (s.history.filter((d) => d.patch === s.patch.id).length < 2 * LATELY) return null;
  const by = new Map<number, Edge[]>();
  for (const f of mine) for (const e of edges(s, f, 'vs')) if (e.solid && e.lift < 0) { const back = pair(s, e.id, f, 'vs'); if (back) by.set(e.id, [...(by.get(e.id) ?? []), back]); }
  return [...by].map(([id, on]) => ({ id, on: on.sort((a, b) => b.lift - a.lift), tr: trend(s, id) })).filter((r): r is Rise => !!r.tr && r.tr.solid && r.tr.delta > 0).sort((a, b) => b.tr.delta - a.tr.delta);
}
/** Two heroes side by side. Who gives both of them trouble, and who only one. */
export function shared(s: Snapshot, a: number, b: number) {
  const bad = (id: number) => new Map(edges(s, id, 'vs').filter((e) => e.solid && e.lift < 0).map((e) => [e.id, e])), x = bad(a), y = bad(b);
  return {
    both: [...x.keys()].filter((k) => y.has(k)).map((k) => ({ id: k, a: x.get(k)!, b: y.get(k)! })).sort((p, q) => p.a.lift + p.b.lift - q.a.lift - q.b.lift),
    onlyA: [...x.values()].filter((e) => !y.has(e.id) && e.id !== b), onlyB: [...y.values()].filter((e) => !x.has(e.id) && e.id !== a),
  };
}
/** What the most used route has and the plan by the minute doesn't, and the other way round, from minute 9 on: before it there is nothing a route could have. Null when both say the same. */
export function routeAndPlan(h: HeroView | undefined, items: Record<string, Item>) {
  const top = h?.items?.sets?.l[0], plan = itemPlan(h, items), rows = timeline(h, items); if (!top || !plan || !rows) return null;
  const route = top.k.map((x) => x[0]), pieces = new Set(top.k.flatMap((x) => (x[2] ? [x[2]] : []))), told = new Set(rows.flatMap((r) => (r.k ? [r.k] : []))), own = new Map([...plan.early, ...plan.core].map((e) => [e.k, e])), share = (k: string) => own.get(k)?.share ?? (plan.by.get(k)?.[1] ?? 0) / plan.n;
  /** What most of its buyers turn it into. */ const into = (k: string) => own.get(k)?.into ?? [...plan.by.values()].filter((e) => items[e[0]]?.of.includes(k) && e[1] >= 0.5 * share(k) * plan.n).sort((a, b) => b[1] - a[1])[0]?.[0];
  const extra = rows.flatMap((r) => (r.kind === 'item' && r.at >= 540 && !route.includes(r.k!) && !pieces.has(r.k!) ? [{ k: r.k!, at: r.at, share: share(r.k!), cheap: items[r.k!].c < BIG, into: into(r.k!) }] : [])), lost = route.filter((k) => !told.has(k) && plan.by.has(k)).map((k) => ({ k, share: share(k) }));
  return extra.length || lost.length ? { plan: extra, route: lost, same: top.n, of: h!.items!.sets!.of, min: coreShare(h!.role) } : null;
}

/** One line per thing that happens, ordered by the median minute pros did it. */
export function timeline(h: HeroView | undefined, items: Record<string, Item>) {
  const plan = itemPlan(h, items);
  if (!plan) return null;
  const rows: { at: number; kind: 'item' | 'lh' | 'ward'; k?: string; n?: number }[] = [
    // Boots that this week lose their place to others aren't the plan any more.
    ...plan.early.filter((e) => (e.share >= 0.4 && e.k !== plan.turn?.down) || e.k === plan.lead || e.k === plan.turn?.up), ...plan.core,
  ].map((e) => ({ at: e.at, kind: 'item' as const, k: e.k }));
  // A support is not measured by its last hits.
  const farm = h?.role && h.role <= 3 ? h.farm?.[h.role] : undefined;
  if (farm && farm.n >= MIN.farm) [5, 10, 15, 20].forEach((m, i) => { if (farm.lh[i] != null) rows.push({ at: m * 60, kind: 'lh', n: farm.lh[i]! }); });
  if (h?.sight?.first != null && h.sight.n >= MIN.farm && h.sight.obs >= 3) rows.push({ at: Math.max(0, h.sight.first), kind: 'ward' });
  return rows.sort((a, b) => a.at - b.at);
}

/** The length a hero wins most at, against the rest of its own games together. `sure` only when the difference is more than chance: a hero that wins the same at any length has no best stretch. It also takes the games of a head to head; `few`: the difference is there, but not the games. */
export function bestLength(rows: Tally[], min = MIN.length, enough = MIN.matchup) {
  const l = rows.map(([n, w], i) => ({ i, n, w, wr: n ? w / n : 0 })).filter((r) => r.n >= min); if (l.length < 2) return null;
  const top = l.reduce((a, r) => (r.wr > a.wr ? r : a)), n = l.reduce((a, r) => a + r.n, 0) - top.n, w = l.reduce((a, r) => a + r.w, 0) - top.w, rest = w / n;
  const more = top.wr - rest > 1.96 * Math.sqrt(0.25 / top.n + 0.25 / n); return { i: top.i, n: top.n, wr: top.wr, rest, low: Math.min(...l.map((r) => r.wr)), sure: more && top.n >= enough, few: more && top.n < enough };
}
/** Where the gold comes from, ready for a list that adds up to 100: the sources of 1 % or more as they are shown, and everything left in one line. Only when the rounding goes over 100 there is no such line. */
export function goldRows(src: Record<string, number>): [string, number][] {
  const l = Object.entries(src).filter(([k, v]) => k !== 'other' && v >= 0.01).sort((a, b) => b[1] - a[1]), left = 100 - l.reduce((n, [, v]) => n + Math.round(100 * v), 0); return left > 0 ? [...l, ['rest', left / 100]] : l;
}
