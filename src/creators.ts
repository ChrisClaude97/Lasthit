/** What a creator guide is made of, shared by the app and the server. */
import type { Hero, Item, StaticData } from './types';

/** Levels that give a skill or talent point. Invoker gets two at 6, 12 and 18. */
export const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 25];
export const levelsOf = (h: Hero) => (h.key === 'invoker' ? LEVELS.flatMap((l) => ([6, 12, 18].includes(l) ? [l, l] : [l])) : LEVELS);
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
export const MAX_SWAPS = 8, MAX_VS = 5, MAX_WHY = 160;
/** `order`: one letter per point (Q W E R, T for a talent, S for attributes). `tal`: the side picked at 10, 15, 20 and 25. */
export interface Build {
  order: string; tal: (0 | 1 | null)[]; items: Record<Phase, string[]>;
  /** What changes with the enemy. */ swaps?: Swap[];
  /** What the picks were called when the author chose them. A later patch must not change what a guide says. */
  names?: { tal: ({ code: string; en: string; es: string } | null)[]; items: Record<string, { en: string; es: string }>; swaps?: ({ en: string; es: string } | null)[] };
}
const talentOf = (h: Hero, x: string) => (/^[0-3][01]$/.test(x) ? h.tal[Number(x[0])][Number(x[1])] : undefined);
export const withNames = (h: Hero, b: Build, items: Record<string, Item>): Build => ({ ...b, names: {
  tal: b.tal.map((side, i) => { if (side === null) return null; const { code, en, es } = h.tal[i][side]; return { code, en, es }; }),
  ...(b.swaps?.length ? { swaps: b.swaps.map((s) => { const x = s.k === 'tal' ? talentOf(h, s.x) : undefined; return x ? { en: x.en, es: x.es } : null; }) } : {}),
  items: Object.fromEntries([...PHASES.flatMap((p) => b.items[p]), ...(b.swaps ?? []).filter((s) => s.k === 'item').map((s) => s.x)].map((k) => [k, { en: items[k].en, es: items[k].es }])),
} });
export const emptyBuild = (): Build => ({ order: '', tal: [null, null, null, null], items: { start: [], early: [], core: [], late: [] } });
export const MAX_ITEMS = 9;

/** Whether this point can go there, by the rules of the game. */
export function canTake(h: Hero, order: string, key: string): boolean {
  const lv = levelsOf(h), at = lv[order.length]; if (at === undefined) return false;
  const have = [...order].filter((k) => k === key).length;
  if (key === 'T') return have < 4 && at >= [10, 15, 20, 25][have];
  if (key === 'S') return have < 7;
  if (!'QWER'.includes(key) || key.length !== 1) return false;
  if (h.key === 'invoker') return key !== 'R' && have < 8 && at >= 2 * have + 1;
  if (key === 'R') return have < 3 && at >= (h.key === 'meepo' ? [3, 10, 17] : [6, 12, 18])[have];
  // Winter Wyvern takes one basic skill to five, from level 8.
  if (h.key === 'winter_wyvern' && have === 4) return at >= 8 && !['Q', 'W', 'E'].some((k) => k !== key && [...order].filter((x) => x === k).length > 4);
  return have < 4 && at >= 2 * have + 1;
}
/** Games where somebody kept a point for later don't line up with the levels. */
export const fitsLevels = (h: Hero, order: string) => [...order].every((k, i) => k === '?' || canTake(h, order.slice(0, i), k));
/** Skill ids as letters. `0` is a talent that no longer exists. */
export function lettersOf(h: Hero) {
  const m = new Map<number, string>([[0, 'T'], [STATS, 'S'], ...h.tal.flat().map((t) => [t.id, 'T'] as [number, string]), ...h.ab.map((a) => [a.id, a.key as string] as [number, string])]);
  return (id: number) => m.get(id) ?? '?';
}
export function buildProblem(h: Hero, b: Build, items: Record<string, Item>): string | null {
  for (let i = 0; i < b.order.length; i++) if (!canTake(h, b.order.slice(0, i), b.order[i])) return 'order';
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
  const at = levelsOf(o.hero), kv = (k: string, v: string, n: number) => `${'\t'.repeat(n)}"${k}"\t\t"${v}"`, box = (k: string, rows: string[], n: number) => [`${'\t'.repeat(n)}"${k}"`, `${'\t'.repeat(n)}{`, ...rows, `${'\t'.repeat(n)}}`];
  const code = (k: string) => o.hero.ab.find((a) => a.key === k)!.code;
  const order = [...o.build.order].flatMap((k, i) => (k === 'T' ? [] : [kv(String(at[i]), code(k), 3)]));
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
