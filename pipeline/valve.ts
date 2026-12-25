/**
 * Valve's own text files (names and patch notes in both languages), read from a public mirror of the game files.
 * Statistics never come from here.
 */
import { ours } from './words';

const ROOT = 'https://raw.githubusercontent.com/dotabuff/d2vpkr/master/dota/';
export type Words = Map<string, string>;
/** `text`: Valve's description of each item, as it comes. `names`: how it calls each number ("de fuerza"). */
export interface ItemWords { text: Words; names: Words }
export interface Valve { heroes: Words; ab: { en: Words; es: Words }; notes: { en: Words; es: Words }; /** What every item does (pipeline/about.ts). */ items?: { en: ItemWords; es: ItemWords };
  /** Every text of the skills as it comes, with its marks, and any other file of the game. Only pipeline/teach.ts needs them. */ tips?: { en: Words; es: Words }; /** The names of the runes and what they do. */ runes?: { en: Words; es: Words }; file?(path: string): Promise<string>;
  hero(key: string): Promise<{ cx: number; roles: [string, number][] } | null> }

/** "KEY" "value" lines. The first one wins, like in the game. */
export function words(text: string, only = '', keep = clean): Words {
  const out: Words = new Map(), prefix = only.toLowerCase();
  for (const x of text.matchAll(/^\s*"((?:[^"\\]|\\.)*)"\s*"((?:[^"\\]|\\.)*)"/gm)) {
    const k = x[1].toLowerCase(); if (k.startsWith(prefix) && !out.has(k)) out.set(k, keep(x[2]));
  }
  return out;
}
/** One spelling for accents and spaces, and no markup. */
export const clean = (s: string) => s.replace(/\\"/g, '"').replace(/\\n|<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '').normalize('NFC').replace(/[\u00a0\u202f\s]+/g, ' ').trim();
export const roleLevels = (text: string) => {
  const field = (k: string) => new RegExp(`^\\s*"${k}"\\s+"([^"]*)"`, 'm').exec(text)?.[1] ?? '';
  const names = field('Role').split(',').filter(Boolean), n = field('Rolelevels').split(',').map(Number), cx = Number(field('Complexity'));
  return names.length && names.length === n.length && [1, 2, 3].includes(cx) ? { cx, roles: names.map((x, i) => [x, n[i]] as [string, number]) } : null;
};
async function text(file: string) {
  for (let i = 0; ; i++) {
    try { const r = await fetch(ROOT + file, { signal: AbortSignal.timeout(60_000) }); if (r.ok) return await r.text(); throw new Error(`${r.status}`); }
    catch (e) { if (i === 2) throw new Error(`Valve's text files: ${file}: ${(e as Error).message}`); await new Promise((ok) => setTimeout(ok, 3000)); }
  }
}
const rawly = (s: string) => s.replace(/\\"/g, '"');
const itemWords = (t: string, fix = (m: Words) => m): ItemWords => ({ text: fix(words(t, 'dota_tooltip_ability_item_', rawly)), names: fix(words(t, 'dota_ability_variable_')) });
export async function valve(): Promise<Valve> {
  const L = 'resource/localization/', [a, b, c, d] = await Promise.all([`${L}abilities_english.txt`, `${L}abilities_spanish.txt`, `${L}patchnotes/patchnotes_english.txt`, `${L}patchnotes/patchnotes_spanish.txt`].map(text));
  return { heroes: words(a, 'npc_dota_hero_'), ab: { en: words(a, 'dota_tooltip_ability_'), es: ours(words(b, 'dota_tooltip_ability_')) }, notes: { en: words(c, 'dota_patch_'), es: ours(words(d, 'dota_patch_')) }, items: { en: itemWords(a), es: itemWords(b, ours) },
    runes: { en: words(a, 'dota_tooltip_rune_'), es: ours(words(b, 'dota_tooltip_rune_')) },
    tips: { en: words(a, 'dota_tooltip_ability_', rawly), es: ours(words(b, 'dota_tooltip_ability_', rawly)) }, file: text, hero: async (key) => text(`scripts/npc/heroes/npc_dota_hero_${key}.txt`).then(roleLevels).catch(() => null) };
}
