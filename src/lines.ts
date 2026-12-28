import type { Key } from './panel/live';
import { leadOf, type Next, type Thing } from './timings';
import type { Lang } from './types';

/**
 * What the voice says, as the names of the recorded pieces (public/voice). Each piece is a whole sentence, so nothing sounds cut.
 * `scripts/voice` records them; a test checks that every name made here has its recording in both languages.
 */
/** How long before (seconds) a warning can sound. */
export const LEADS = [10, 15, 30, 60];
type Part = 'may' | 'sure' | Exclude<Thing, 'roshan'>;
/** What can come at the same second: the fixed times of the map, and the first Tormentor with the camps. Anything rarer is said one after another. */
export const TOGETHER: Part[][] = (['', 'power', 'water'] as const).flatMap((r) => [false, true].flatMap((bounty) => [false, true].flatMap((wisdom) => [false, true].map((stack) => [
  ...(r === 'power' ? ['power'] : []), ...(bounty ? ['bounty'] : []), ...(wisdom ? ['wisdom'] : []), ...(r === 'water' ? ['water'] : []), ...(stack ? ['stack'] : [])] as Part[])))
  .filter((l) => l.length && !(r === 'water' && l.includes('wisdom')))).concat([['may'], ['sure'], ['tormentor'], ['tormentor', 'stack']]);
/** "A, B and C": what comes at the same moment, on the screen and in the voice. */
export const joined = (w: string[], and: string) => (w.length < 2 ? w.join('') : `${w.slice(0, -1).join(', ')}${and}${w[w.length - 1]}`);
const RECORDED = new Set(TOGETHER.map((l) => l.join('+')));
export const warned = (list: Pick<Next, 'k' | 'kind'>[], lead: number): string[] => {
  const l = list.map((x) => (x.k === 'roshan' ? x.kind ?? 'may' : x.k)), all = l.join('+'); if (!l.length) return [];
  return (RECORDED.has(all) ? [all] : l).map((x) => `${lead}/${x}`);
};

/** The same with each thing's own time: what is said with one number and what with another. */
export const byLead = <T extends Pick<Next, 'k' | 'kind'>>(list: T[], lead: number): [lead: number, list: T[]][] => [...new Set(list.map((x) => leadOf(x.k, lead)))].map((n) => [n, list.filter((x) => leadOf(x.k, lead) === n)]);

/** What an enemy used, and when it is back. Kept in one small file per hero. */
export const used = (id: number, k: Key) => `h${id}/${k}`;
export const again = (id: number, k: Key, sure: boolean) => `h${id}/${k}-${sure || k !== 'ult' ? 'ready' : 'may'}`;
export const OF_HERO = ['ult', 'bkb', 'back', 'ult-ready', 'bkb-ready', 'back-ready', 'ult-may'] as const;

/** The rest: what a key did. */
export const PLAIN = ['test', 'undone', 'roshan', 'tormentor', 'is-power', 'is-bounty', 'is-wisdom', 'is-water', 'is-roshan', 'is-tormentor', 'none', 'removed', 'less', 'more', 'level-0', 'level-1', 'level-2', 'level-3', 'clock', 'no-ult', 'one-level', 'nothing', 'hidden', 'shown'] as const;
export type Plain = (typeof PLAIN)[number];
export const plain = (x: Plain) => `base/${x}`;

export type Pack = Map<string, ArrayBuffer>;
/** A pack: the length of its list, the list (piece: where it starts and how long it is) and the recordings. */
export function open(b: ArrayBuffer): Pack {
  const n = new DataView(b).getUint32(0, true), list = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Record<string, [number, number]>;
  return new Map(Object.entries(list).map(([k, [at, long]]) => [k, b.slice(4 + n + at, 4 + n + at + long)]));
}

/** The voice of this device for that language: first the Spanish of Latin America. null if it only speaks others. */
export const speaker = <V extends { lang: string; localService?: boolean }>(list: V[], lang: Lang): V | null => {
  const of = (v: V) => v.lang.toLowerCase().replace('_', '-'), first = lang === 'es' ? ['es-mx', 'es-us', 'es-419'] : ['en-us'], l = list.filter((v) => of(v).split('-')[0] === lang), rank = (v: V) => { const i = first.indexOf(of(v)); return (i < 0 ? 9 : i) * 2 + (v.localService === false ? 1 : 0); };
  return l.sort((a, b) => rank(a) - rank(b))[0] ?? null;
};
