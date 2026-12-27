/** Where a hero stands in a fight: the advice with the names of its skills, how much it holds with nothing bought, how far it attacks and how often it dies. */
import type { Side } from './pick';
import { skillOf } from './teach';
import type { Ability, Hero, HeroTeach, Lang, Notes, Snapshot } from './types';

/** The places of a fight, from the farthest from the enemy to the closest, and the one that isn't in that line: the side. */
export const KINDS = ['far', 'back', 'beside', 'second', 'front', 'flank'] as const;
export type Kind = (typeof KINDS)[number];
/** The level the heroes are compared at. */
export const LEVEL = 15;
/** Of 7.42, the same numbers as in pipeline/teach.ts. Each point of armor counts as 6 % more health against attacks. */
export const HP_STR = 20, AGI_ARMOR = 6, ARMOR = 0.06;
export type Words = (string | Ability)[];
/** The advice, cut in words and skills. Nothing when it was written for another patch or it names a skill the hero no longer has: old advice is worse than none. */
export function standOf(notes: Notes, hero: Hero, lang: Lang, patch: string): { kind: Kind; words: Words; v: string } | null {
  const all = notes.stand, x = all?.h[hero.id], main = (p: string) => p.replace(/[a-z]+$/, ''); if (!all || !x || main(patch) !== main(all.v)) return null;
  const words = x[lang === 'es' ? 1 : 2].split(/(\{\w+\})/).filter(Boolean).map((w) => (w[0] === '{' ? skillOf(hero, w.slice(1, -1)) : w));
  return words.some((w) => !w) ? null : { kind: x[0], words: words as Words, v: all.v };
}

export interface Hold { hp: number; armor: number; /** How many heroes hold fewer attacks, and out of how many others. */ at: number; of: number; band: 'low' | 'mid' | 'high'; /** The ones that can't be compared, besides the hero itself. */ out: number[] }
/** Medusa's mana is her shield, so her health says nothing of how much she holds. */
const shield = (x: HeroTeach) => x.innate.includes('medusa_mana_shield');
const body = ({ base: b }: HeroTeach) => { const hp = b.hp + HP_STR * b.str[1] * (LEVEL - 1), armor = b.armor + (b.agi[1] * (LEVEL - 1)) / AGI_ARMOR; return { hp, armor, holds: hp * (1 + ARMOR * armor) }; };
/** How many attacks the hero holds against the others, all at the same level and with nothing bought. `mana`: its health isn't what holds. */
export function holdOf(notes: Notes, hero: Hero): Hold | 'mana' | null {
  const all = notes.teach?.h, me = all?.[hero.id]; if (!all || !me) return null; if (shield(me)) return 'mana';
  const others = Object.entries(all).filter(([id, x]) => Number(id) !== hero.id && !shield(x)).map(([, x]) => body(x).holds), my = body(me), at = others.filter((h) => h < my.holds).length;
  return { hp: my.hp, armor: my.armor, at, of: others.length, out: Object.entries(all).filter(([id, x]) => Number(id) !== hero.id && shield(x)).map(([id]) => Number(id)), band: at < others.length / 3 ? 'low' : at < (2 * others.length) / 3 ? 'mid' : 'high' };
}
/** How far it attacks at level 1, and how many of the other ranged heroes do it from closer. */
export function reachOf(notes: Notes, heroes: Hero[], hero: Hero): { range: number; at: number; of: number } | null {
  const of = (h: Hero) => notes.teach?.h[h.id]?.base.range, range = of(hero); if (!range) return null;
  const others = heroes.filter((h) => !h.melee && h.id !== hero.id).map(of).filter((r): r is number => r !== undefined); return { range, at: others.filter((r) => r < range).length, of: others.length };
}

export interface Falls { n: number; mean: number; /** Deaths a game when it wins and when it loses. Only with enough games of each. */ won?: number; lost?: number; /** Every hero in that position. */ all: number; games: number }
/** Each Meepo that falls counts as one death more, so its number can't be compared. */
const MANY = ['meepo'];
/** Deaths a game in one position, against everybody who plays it. `min`: games in all. `half`: games won, and games lost. A number: there are only that many games. */
export function fallsOf(snap: Snapshot, heroes: Hero[], hero: Hero, side: Side, pos: number, min: number, half: number): Falls | number | null {
  const at = (id: number) => { const d = snap.heroes[id]; return (side === 'pro' ? d?.by : d?.rk?.by)?.[pos]?.fall; }, me = at(hero.id); if (MANY.includes(hero.key) || !me) return null;
  const [n, dead, won, deadWon] = me, lost = n - won; if (n < min) return n;
  const rest = heroes.filter((h) => !MANY.includes(h.key)).flatMap((h) => { const f = at(h.id); return f ? [f] : []; }), games = rest.reduce((a, f) => a + f[0], 0);
  return { n, mean: dead / n, ...(won >= half && lost >= half ? { won: deadWon / won, lost: (dead - deadWon) / lost } : {}), all: rest.reduce((a, f) => a + f[1], 0) / games, games };
}
