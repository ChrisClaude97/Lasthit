/** Every item of the game, ready for the screens: the shop's, the pieces they are made of, the neutral ones and what Roshan and the Tormentor drop. No React here, so tests can run it. */
import { nearest } from './near';
import type { Lang, Notes, Say, StaticData } from './types';
import { fold } from './ui-text';

/** `use`: spent when used. `one`: bought whole. `up`: put together. `part`: only a piece. `neutral` and `extra`: from the jungle, with Madstone. `drop`: from Roshan, the Tormentor or the lotus pools. */
export type Kind = 'use' | 'one' | 'up' | 'part' | 'neutral' | 'extra' | 'drop';
export interface Good { k: string; n: Say; kind: Kind; /** Gold. Missing when gold doesn't buy it. */ c?: number; /** What it does. */ d?: Say; /** What it gives, when `d` only tells its skill. */ g?: Say; mc?: number; cd?: number; /** How the shop keeps it, and from when. */ st?: [number, number, number]; from?: number; of: string[]; /** The rest of what Valve says of it, a line each. */ r?: Say; /** Two wards carried together: the shop doesn't sell it. */ joined?: boolean; /** Neutral ones: the second they start at and their Madstone. */ at?: number; cost?: number; who?: string[] }
/** Extras go on top of a neutral item, and two tiers can bring the same one with other numbers: each is its own line. */
export const extraKey = (k: string, at: number) => `${k}@${at / 60}`;
/** Only of the patch the numbers are from. Text of another one is never shown. */
export const sameLetter = (v: string | undefined, patch: string) => !!v && v.replace(/[a-z]+$/, '') === patch.replace(/[a-z]+$/, '');

export function goods(items: StaticData['items'], notes: Notes): Good[] {
  const out: Good[] = Object.entries(items).map(([k, x]) => ({ k, n: { en: x.en, es: x.es }, kind: x.k === 'c' || notes.gear?.[k]?.joined ? 'use' : x.of.length ? 'up' : 'one', joined: notes.gear?.[k]?.joined, c: notes.gear?.[k]?.joined ? undefined : x.c, r: notes.gear?.[k]?.r, d: notes.about?.[k], g: notes.gear?.[k]?.g, mc: notes.gear?.[k]?.mc, st: notes.gear?.[k]?.st, from: notes.gear?.[k]?.from, cd: x.cd, of: x.of }));
  for (const [k, x] of Object.entries(notes.sold ?? {})) out.push({ k, n: x.n, kind: 'use', c: x.c, d: x.d, r: x.r, mc: x.mc, cd: x.cd, of: [] });
  for (const [k, x] of Object.entries(notes.parts ?? {})) if (!k.startsWith('recipe_')) out.push({ k, n: x.n, kind: 'part', c: x.c, d: x.d, of: [] });
  for (const t of notes.neutral?.tiers ?? []) {
    for (const x of t.items) out.push({ k: x.k, n: x.n, kind: 'neutral', d: x.d, r: x.r, mc: x.mc, cd: x.cd, of: [], at: t.at, cost: t.cost });
    for (const x of t.extra) out.push({ k: extraKey(x.k, t.at), n: x.n, kind: 'extra', d: x.d, of: [], at: t.at, cost: t.cost, who: x.who });
  }
  for (const [k, x] of Object.entries(notes.world?.drops ?? {})) out.push({ k, n: x.n, kind: 'drop', d: x.d, of: [] });
  return out;
}
/** The name of anything a hero can carry: from the shop, a piece of another item or what Roshan drops. Undefined when Valve's files that we read don't have it. */
export const nameOf = (k: string, items: StaticData['items'], notes: Notes): Say | undefined => items[k] ?? (notes.parts?.[k] ?? notes.sold?.[k] ?? notes.world?.drops[k])?.n;
/** What an item is made of, each piece with its price, and what is left for the recipe. */
export function made(x: Good, all: Map<string, Good>, notes: Notes): { l: { k: string; n: Say; c: number; go: boolean }[]; recipe: number } {
  const l = x.of.map((k) => { const g = all.get(k), p = notes.parts?.[k]; return { k, n: g?.n ?? p?.n ?? { en: k, es: k }, c: g?.c ?? p?.c ?? 0, go: !!g }; });
  return { l, recipe: l.length ? (x.c ?? 0) - l.reduce((n, y) => n + y.c, 0) : 0 };
}
/** What it is used to build. */
export const into = (k: string, all: Good[]) => [...new Set(all.filter((x) => !x.joined && x.of.includes(k)))];
/** Names players type that aren't written on the item. */
const NICK: Record<string, string> = { black_king_bar: 'bkb', ultimate_scepter: 'aghs cetro', aghanims_shard: 'shard', heavens_halberd: 'halberd', monkey_king_bar: 'mkb', manta: 'manta', sheepstick: 'hex', cyclone: 'euls', invis_sword: 'shadowblade sb', tpscroll: 'tp teleport teletransporte teletransportar teleportar', ward_observer: 'ward obs', ward_sentry: 'ward sentry', ward_dispenser: 'ward wards', smoke_of_deceit: 'smoke', bfury: 'bf battlefury', travel_boots: 'bot', blink: 'blink traslacion', solar_crest: 'solar', force_staff: 'force', greater_crit: 'crit daedalus', lesser_crit: 'crit', assault: 'ac', octarine_core: 'octarine', aegis: 'aegis' };
/** The items of what somebody typed, best first. With a mistake in it, the closest names: `close` says so. */
export function findGoods(q: string, all: Good[]): { list: Good[]; close: boolean } {
  const t = fold(q); if (!t) return { list: [], close: false };
  const names = (x: Good) => [x.n.es, x.n.en], nick = (x: Good) => (NICK[x.k] ?? '').split(' ').filter(Boolean), at = (x: Good) => (nick(x).includes(t) || names(x).some((n) => fold(n) === t) ? 0 : names(x).some((n) => fold(n).startsWith(t)) ? 1 : names(x).some((n) => n.split(/[\s'’-]+/).some((w) => fold(w).startsWith(t))) ? 2 : 3);
  const list = all.filter((x) => names(x).some((n) => fold(n).includes(t)) || (t.length > 1 && nick(x).some((n) => n.startsWith(t)))).map((x, i) => ({ x, i, a: at(x) })).sort((a, b) => a.a - b.a || a.i - b.i).map((r) => r.x);
  return list.length ? { list, close: false } : { list: nearest(q, all, names), close: true };
}
export const byPrice = (lang: Lang) => (a: Good, b: Good) => (a.c ?? 0) - (b.c ?? 0) || a.n[lang].localeCompare(b.n[lang], lang);
