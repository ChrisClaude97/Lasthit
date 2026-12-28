/** What a creator guide is made of, shared by the app and the server. */
import type { Hero, Item, Say, StaticData } from './types';

/**
 * Every level up to 22 gives a point: fifteen go to skills and seven to attributes. Since 7.40 a talent doesn't cost one (Valve's notes:
 * "Talents no longer require a skill point to level", "all +2 All Attributes bonuses skilled by level 22"), and the order of points of
 * 178,210 players of 7.42 fits these levels: 10 points before the first talent, the second ultimate as the point of level 12.
 */
export const LAST_POINT = 22;
/** Levels where a talent is chosen, apart from the point of that level. */
export const TALENTS_AT = [10, 15, 20, 25];
/** Two at one level. Winter Wyvern's isn't a point: her item, Eldwurm's Edda, raises a skill once more from minute 10 on. */
const TWICE: Record<string, number[]> = { invoker: [6, 12, 18], winter_wyvern: [8] };
export const pointsOf = (h: Pick<Hero, 'key'>) => Array.from({ length: LAST_POINT }, (_, i) => i + 1).flatMap((l) => (TWICE[h.key]?.includes(l) ? [l, l] : [l]));
export const PHASES = ['start', 'early', 'core', 'late'] as const;
export type Phase = (typeof PHASES)[number];
/** The point that gives attributes instead of a skill. */
export const STATS = 730;
/** Kinds of lane and of team a creator can name, the same ones the data uses. */
export const SCENES = ['far', 'near', 'mix', 'magic', 'phys'] as const;
export type Scene = (typeof SCENES)[number];
export const SWAPS = ['first', 'max', 'item', 'tal'] as const;
/** One situational choice: what changes, against whom and why. `x`: a skill letter, an item, or the talent as level place and side ("01"). */
export interface Swap { k: (typeof SWAPS)[number]; x: string; vs: (number | Scene)[]; why: string }
/** Aghanim's Shard and Scepter: does the author buy it, and why. */
export const AGHS = ['shard', 'scepter'] as const, BUYS = ['yes', 'some', 'no'] as const;
export type AghsSay = Partial<Record<(typeof AGHS)[number], { buy: (typeof BUYS)[number]; why: string }>>;
/** The neutral items of one tier the author would take, the best one first, and why. */
export interface NeuSay { l: string[]; why: string }
export const MAX_NEU = 3;
export const MAX_SWAPS = 8, MAX_VS = 5, MAX_WHY = 160;
/** `order`: one letter per point (Q W E R, S for attributes). `tal`: the side picked at 10, 15, 20 and 25. */
export interface Build {
  order: string; tal: (0 | 1 | null)[]; items: Record<Phase, string[]>;
  /** What changes with the enemy. */ swaps?: Swap[];
  /** What the author says of Aghanim's two upgrades. */ aghs?: AghsSay;
  /** Neutral items, one place per tier of the game. */ neu?: NeuSay[];
  /** The author started from what LastHit's data shows, not from a blank page. The guide says so. */ base?: true;
  /** What the picks were called when the author chose them. A later patch must not change what a guide says. */
  names?: { tal: ({ code: string; en: string; es: string } | null)[]; items: Record<string, { en: string; es: string }>; swaps?: ({ en: string; es: string } | null)[]; neu?: Record<string, Say> };
}
const talentOf = (h: Hero, x: string) => (/^[0-3][01]$/.test(x) ? h.tal[Number(x[0])][Number(x[1])] : undefined);
/** The items of each tier of neutral ones, as Valve's files list them. */
export type NeuTiers = { items: { k: string; n: Say }[] }[];
export const withNames = (h: Hero, b: Build, items: Record<string, Item>, tiers: NeuTiers = []): Build => ({ ...b, names: {
  tal: b.tal.map((side, i) => { if (side === null) return null; const { code, en, es } = h.tal[i][side]; return { code, en, es }; }),
  ...(b.swaps?.length ? { swaps: b.swaps.map((s) => { const x = s.k === 'tal' ? talentOf(h, s.x) : undefined; return x ? { en: x.en, es: x.es } : null; }) } : {}),
  ...(b.neu ? { neu: Object.fromEntries(b.neu.flatMap((x, i) => x.l.flatMap((k) => { const g = tiers[i]?.items.find((y) => y.k === k); return g ? [[k, { es: g.n.es, en: g.n.en }]] : []; }))) } : {}),
  items: Object.fromEntries([...PHASES.flatMap((p) => b.items[p]), ...(b.swaps ?? []).filter((s) => s.k === 'item').map((s) => s.x)].map((k) => [k, { en: items[k].en, es: items[k].es }])),
} });
export const emptyBuild = (): Build => ({ order: '', tal: [null, null, null, null], items: { start: [], early: [], core: [], late: [] } });
/** The shortest title and explanation that can be published. The server asks for the same. */
export const LEAST = { title: 6, body: 40 } as const;
export const MAX_ITEMS = 9;
/** A list with its repeated items counted: two branches are one line that says x2. */
export const counted = (l: string[]): [string, number][] => [...l.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())];

type Had = Record<string, number>;
/** The hero level the next point of this skill needs, or null if it can't have more. */
function needs(h: Pick<Hero, 'key'>, key: string, had: Had): number | null {
  const n = had[key] ?? 0;
  if (key === 'S') return n < 7 ? 1 : null;
  if (key.length !== 1 || !'QWER'.includes(key)) return null;
  if (h.key === 'invoker') return key !== 'R' && n < 8 ? 2 * n + 1 : null;
  if (key === 'R') return n < 3 ? (h.key === 'meepo' ? [3, 10, 17] : [6, 12, 18])[n] : null;
  // Winter Wyvern takes one basic skill to five.
  if (h.key === 'winter_wyvern' && n === 4) return ['Q', 'W', 'E'].some((k) => (had[k] ?? 0) > 4) ? null : 8;
  return n < 4 ? 2 * n + 1 : null;
}
/**
 * The level of each point of an order, or null if nobody can play it. When every skill that can go up is up, the game gives attributes
 * by itself: that is why the third point of most ultimates is the fifteenth point and level 18.
 */
export function levelsFor(h: Pick<Hero, 'key'>, order: string): number[] | null {
  const lv = pointsOf(h), had: Had = {}, out: number[] = []; let at = 0;
  for (const k of order) {
    const need = k === '?' ? 1 : needs(h, k, had); if (need === null) return null;
    while (at < lv.length && lv[at] < need) { if ([...'QWER'].some((x) => { const n = needs(h, x, had); return n !== null && n <= lv[at]; })) return null; at++; }
    if (at >= lv.length) return null;
    out.push(lv[at++]); had[k] = (had[k] ?? 0) + 1;
  }
  return out;
}
/** Whether this point can go there, by the rules of the game. */
export const canTake = (h: Pick<Hero, 'key'>, order: string, key: string) => key !== '?' && levelsFor(h, order + key) !== null;
/** The level of the next skill point, or null when every skill is up. */
export const nextPoint = (h: Pick<Hero, 'key'>, order: string) => { const l = [...'QWER'].flatMap((k) => levelsFor(h, order + k)?.at(-1) ?? []); return l.length ? Math.min(...l) : null; };
/** Orders written before talents stopped taking a point had a T in the row. */
export const onlyPoints = (order: string) => order.replace(/T/g, '');
/** One level of a hero, whole: the points an order puts there, the attributes the game gives by itself and the talent. */
export interface Step { level: number; /** Places in the order. */ at: number[]; auto: boolean; talent: boolean }
/** Every level up to 25, as far as the order says. Without the fifteen skill points the rest isn't known. */
export function ladder(h: Pick<Hero, 'key'>, order: string): Step[] {
  const lv = levelsFor(h, order); if (!lv) return []; const slots = pointsOf(h), last = lv.at(-1) ?? 0, end = nextPoint(h, order) === null ? 25 : last;
  return Array.from({ length: end }, (_, i) => { const level = i + 1, at = lv.flatMap((l, j) => (l === level ? [j] : [])); return { level, at, auto: slots.filter((l) => l === level).length > at.length, talent: TALENTS_AT.includes(level) }; });
}
/** Games where somebody kept a point for later don't line up with the levels. */
export const fitsLevels = (h: Hero, order: string) => levelsFor(h, order) !== null;
/** Skill ids as letters. `0` is a talent that no longer exists. */
export function lettersOf(h: Hero) {
  const m = new Map<number, string>([[0, 'T'], [STATS, 'S'], ...h.tal.flat().map((t) => [t.id, 'T'] as [number, string]), ...h.ab.map((a) => [a.id, a.key as string] as [number, string])]);
  return (id: number) => m.get(id) ?? '?';
}
export function buildProblem(h: Hero, b: Build, items: Record<string, Item>): string | null {
  if (b.order.includes('?') || !levelsFor(h, b.order)) return 'order';
  if (b.tal.length !== 4 || b.tal.some((x) => x !== null && x !== 0 && x !== 1)) return 'talents';
  for (const p of PHASES) if (!Array.isArray(b.items[p]) || b.items[p].length > MAX_ITEMS || b.items[p].some((k) => !Object.hasOwn(items, k))) return 'items';
  return null;
}
export const hasBuild = (b: Build | null | undefined) => !!b && (!!b.order || b.tal.some((x) => x !== null) || PHASES.some((p) => b.items[p].length > 0));

export const hasSwaps = (b: Build | null | undefined) => !!b?.swaps?.length;
const thing = (h: Hero, s: Swap, items: Record<string, Item>) => (s.k === 'item' ? Object.hasOwn(items, s.x) : s.k === 'tal' ? !!talentOf(h, s.x) : ['Q', 'W', 'E'].includes(s.x));
/** Nothing chosen and nothing written: the editor's empty card, which is not sent. */
export const blankSwap = (s: Swap) => !s.x && !s.vs.length && !s.why.trim();
/** Every choice says what changes and against whom. `heroes`: the ones that exist. */
export function swapProblem(h: Hero, list: Swap[], items: Record<string, Item>, heroes: { id: number }[]): 'what' | 'whom' | 'many' | null {
  if (list.length > MAX_SWAPS) return 'many'; const ids = new Set(heroes.map((x) => x.id));
  for (const s of list) {
    if (!SWAPS.includes(s.k) || !thing(h, s, items)) return 'what';
    if (!s.vs.length || s.vs.length > MAX_VS || new Set(s.vs).size !== s.vs.length || s.vs.some((w) => (typeof w === 'number' ? !ids.has(w) || w === h.id : !SCENES.includes(w)))) return 'whom';
  }
  return null;
}
/** Whatever arrives, as a list of choices with the right shape. What each one says is checked apart. */
export const readSwaps = (v: unknown): Swap[] => (Array.isArray(v) ? v : []).filter((s) => s && typeof s === 'object').slice(0, MAX_SWAPS + 1).map((s: Record<string, unknown>) => ({
  k: (SWAPS as readonly unknown[]).includes(s.k) ? (s.k as Swap['k']) : 'item', x: typeof s.x === 'string' ? s.x.slice(0, 60) : '', why: typeof s.why === 'string' ? s.why.slice(0, MAX_WHY) : '',
  vs: [...new Set((Array.isArray(s.vs) ? s.vs : []).slice(0, MAX_VS + 1))].filter((w): w is Swap['vs'][number] => Number.isInteger(w) || (SCENES as readonly unknown[]).includes(w)),
}));

/** Whatever arrives about Aghanim's two, with the right shape. Without an answer there is nothing to keep. */
export function readAghs(v: unknown): AghsSay | undefined {
  const x = (v && typeof v === 'object' ? v : {}) as Record<string, { buy?: unknown; why?: unknown } | undefined>, out: AghsSay = {};
  for (const k of AGHS) { const y = x[k]; if (y && typeof y === 'object' && (BUYS as readonly unknown[]).includes(y.buy)) out[k] = { buy: y.buy as (typeof BUYS)[number], why: typeof y.why === 'string' ? y.why.slice(0, MAX_WHY) : '' }; }
  return Object.keys(out).length ? out : undefined;
}
export const noNeu = (l: NeuSay[] | undefined) => !l?.some((x) => x.l.length);
/** Whatever arrives about neutral items, with the right shape: one place per tier, up to three each. A reason without an item says nothing. */
export function readNeu(v: unknown): NeuSay[] | undefined {
  const out = (Array.isArray(v) ? v : []).slice(0, 6).map((x: { l?: unknown; why?: unknown } | null): NeuSay => { const l = [...new Set((Array.isArray(x?.l) ? x.l : []).filter((k): k is string => typeof k === 'string' && /^[a-z0-9_]{2,60}$/.test(k)))].slice(0, MAX_NEU); return { l, why: l.length && typeof x?.why === 'string' ? x.why.slice(0, MAX_WHY) : '' }; });
  while (out.length && !out.at(-1)!.l.length) out.pop(); return out.length ? out : undefined;
}
/** Every item exists in today's patch, in that tier. */
export const neuProblem = (l: NeuSay[] | undefined, tiers: NeuTiers) => !!l?.some((x, i) => x.l.some((k) => !tiers[i]?.items.some((g) => g.k === k)));
/** Which text lost the spaces between its words, if any. */
export const glued = (title: string, body: string): 'title' | 'body' | null => (/^\S{16,}$/.test(title.trim()) ? 'title' : /\S{40,}/.test(body) ? 'body' : null);

const SECTION: Record<Phase, string> = { start: '#DOTA_Item_Build_Starting_Items', early: '#DOTA_Item_Build_Early_Game', core: '#DOTA_Item_Build_Core_Items', late: '#DOTA_Item_Build_Luxury' };
const ROLE = ['', 'Core', 'Core', 'OffLane', 'Support', 'Support'];
const hex = (n: number) => `0x${Math.floor(n).toString(16).toUpperCase().padStart(16, '0')}`;
/** Dota hides a guide with a quote mark or a backslash inside a text. */
const text = (s: string) => s.replace(/"/g, "'").replace(/\\/g, '/').replace(/\s+/g, ' ').trim();
/**
 * The file Dota 2 itself uses for hero guides. The game has no code to paste: it reads .build files from
 * Steam/userdata/<account>/570/remote/guides. Talents go under 27 to 30, as the in-game editor saves them.
 * Proven inside Dota 2 on 23 December 2026: under My Guides, with Steam closed while the file is copied.
 * The file is named after the day the guide was made, never the last edit: a new copy replaces the old one.
 */
export function buildFile(o: { hero: Hero; title: string; pos: number; patch: string; by: string; url: string; made: number; at: number; build: Build }): { name: string; body: string } {
  const at = levelsFor(o.hero, onlyPoints(o.build.order)) ?? [], kv = (k: string, v: string, n: number) => `${'\t'.repeat(n)}"${k}"\t\t"${v}"`, box = (k: string, rows: string[], n: number) => [`${'\t'.repeat(n)}"${k}"`, `${'\t'.repeat(n)}{`, ...rows, `${'\t'.repeat(n)}}`];
  const code = (k: string) => (k === 'S' ? 'special_bonus_attributes' : o.hero.ab.find((a) => a.key === k)!.code);
  const order = at.map((l, i) => kv(String(l), code(onlyPoints(o.build.order)[i]), 3));
  const tal = o.build.tal.flatMap((side, i) => (side === null ? [] : [kv(String(27 + i), o.build.names?.tal[i]?.code ?? o.hero.tal[i][side].code, 3)]));
  const body = [
    '"guidedata"', '{', kv('Hero', o.hero.key, 1), kv('Title', text(o.title), 1), kv('Role', `#DOTA_HeroGuide_Role_${ROLE[o.pos]}`, 1), kv('GameplayVersion', o.patch, 1),
    kv('Overview', text(`LastHit: ${o.by}. ${o.url}`), 1), kv('GuideRevision', '1', 1), kv('AssociatedWorkshopItemID', hex(0), 1), kv('OriginalCreatorID', hex(0), 1),
    kv('GuideFormatVersion', '2', 1), kv('TimeUpdated', hex(o.at), 1), kv('TimePublished', hex(0), 1),
    ...box('ItemBuild', box('Items', PHASES.filter((p) => o.build.items[p].length).flatMap((p) => box(SECTION[p], o.build.items[p].map((k) => kv('item', `item_${k}`, 4)), 3)), 2), 1),
    ...box('AbilityBuild', box('AbilityOrder', [...order, ...tal], 2), 1), '}', '',
  ].join('\n');
  return { name: `${o.hero.key}_${Math.floor(o.made)}.build`, body };
}
export const heroOf = (facts: StaticData, id: number) => facts.heroes.find((h) => h.id === id);
