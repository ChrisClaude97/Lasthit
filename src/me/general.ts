/**
 * The general summary: every ten games, what went badly and what went well most often. Of each game only a line of small numbers stays, never its text,
 * and of each block of ten only the counts. No React here: the tests run it.
 */
import { TEN, type Mine } from '../ten';
import type { Code, Judged } from './match';

/** One game that already counts: second it started, hero, position, won, and how each point went. `s`: they bought what LastHit suggests (1), or that and it was LastHit's own mistake (-1). */
export interface Mark { m: number; t: number; h: number; p: number; w: 0 | 1; f: Partial<Record<Code, 1 | 0 | -1>>; s?: 1 | -1 }
/** Ten games. `c`: of each point, the games where it went well, badly, and the ones where it could be measured. `app`: LastHit's own mistakes, and the games with its suggestion. `h`: hero, games and wins. */
export interface Block { a: number; b: number; n: number; won: number; medal: number; patch: string; c: Partial<Record<Code, [good: number, bad: number, of: number]>>; app: [number, number]; h: [number, number, number][] }
/** LastHit's own mistakes with a hero in a position, by `hero:position`: how many, and out of how many games with its suggestion. */
export type Slips = Record<string, [fails: number, games: number]>;

export function markOf(j: Judged): Mark {
  const { g, build } = j, s = build?.v === 'app' ? -1 : build?.v === 'good' || build?.v === 'play' ? 1 : undefined;
  return { m: g.m, t: g.t, h: g.h, p: g.pos, w: g.won ? 1 : 0, f: Object.fromEntries(j.points.flatMap((p) => (p.v === null ? [] : [[p.k, p.v]]))), ...(s ? { s } : {}) };
}
export function blockOf(l: Mark[], medal: number, patch: string): Block {
  const c: Block['c'] = {}, h = new Map<number, [number, number]>();
  for (const x of l) { for (const [k, v] of Object.entries(x.f) as [Code, number][]) { const y = (c[k] ??= [0, 0, 0]); y[2]++; if (v > 0) y[0]++; else if (v < 0) y[1]++; } const y = h.get(x.h) ?? [0, 0]; h.set(x.h, [y[0] + 1, y[1] + x.w]); }
  return { a: Math.min(...l.map((x) => x.t)), b: Math.max(...l.map((x) => x.t)), n: l.length, won: l.filter((x) => x.w).length, medal, patch, c, app: [l.filter((x) => x.s === -1).length, l.filter((x) => x.s).length], h: [...h].map(([id, y]) => [id, ...y] as [number, number, number]).sort((a, b) => b[1] - a[1]) };
}
/** One point of a block. `was`: the same one in the block before, when it was measured there. */
export interface Often { k: Code; x: number; of: number; was?: [number, number] }
/** Once is not a habit. */
export const TWICE = 2;
/** The most repeated first. Something that went well as often as badly is neither. */
export function often(b: Block, sign: 1 | -1, before?: Block): Often[] {
  const i = sign > 0 ? 0 : 1; return (Object.entries(b.c) as [Code, [number, number, number]][]).filter(([, x]) => x[i] >= TWICE && x[i] > x[1 - i]).map(([k, x]): Often => { const y = before?.c[k]; return { k, x: x[i], of: x[2], ...(y ? { was: [y[i], y[2]] as [number, number] } : {}) }; }).sort((a, z) => z.x - a.x || z.x / z.of - a.x / a.of);
}
/** The hero with the fewest wins of the block, among the ones played twice or more. */
export const weakest = (b: Block) => b.h.filter((x) => x[1] >= 2 && x[2] < x[1]).sort((x, y) => x[2] / x[1] - y[2] / y[1] || y[1] - x[1])[0] ?? null;

interface Shelf { games: Mine[]; marks: Mark[]; done: number[]; blocks: Block[]; slips: Slips; medal: number }
/** Blocks kept: each one is a few hundred letters. */
const BLOCKS = 30, DONE = 200;
/** Counts the games just read, closes each block of ten and lets go of every game but the last one. `held`: a game from before second `t` is still being read by OpenDota, so the block waits for it. */
export function settle<K extends Shelf>(k: K, mark: (g: Mine) => Mark, since: number, patch: string, held: (t: number) => boolean): K {
  const done = new Set(k.done), fresh = k.games.filter((g) => !done.has(g.m) && g.t >= since).sort((a, b) => a.t - b.t), old = k.marks.some((x) => x.t < since);
  const top = k.games.reduce<Mine | null>((a, g) => (!a || g.t > a.t ? g : a), null); if (!fresh.length && !old && k.games.length < 2 && !(k.marks.length >= TEN && !held(k.marks[TEN - 1].t))) return k;
  // Ten games of two patches would mix them: what was left of the old one doesn't count.
  let marks = [...k.marks.filter((x) => x.t >= since), ...fresh.map(mark)].sort((a, b) => a.t - b.t); const slips = { ...k.slips }, blocks = [...k.blocks];
  for (const x of marks) if (x.s && !done.has(x.m)) { const key = `${x.h}:${x.p}`, y = slips[key] ?? [0, 0]; slips[key] = [y[0] + (x.s < 0 ? 1 : 0), y[1] + 1]; }
  while (marks.length >= TEN && !held(marks[TEN - 1].t)) { blocks.push(blockOf(marks.slice(0, TEN), k.medal, patch)); marks = marks.slice(TEN); }
  return { ...k, games: top ? [top] : [], marks, slips, blocks: blocks.slice(-BLOCKS), done: [...k.done, ...fresh.map((g) => g.m)].slice(-DONE) };
}
