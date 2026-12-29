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
/** Of two repeated the same, always the same one first: also on another device, where the account gives them back in another order. */
const CODES: Record<Code, true> = { lh0: true, lh1: true, lh2: true, gpm: true, dead0: true, dead1: true, dead2: true, alone: true, bkb: true, key: true, fight: true, wards: true, order: true, build: true }, ORDER = Object.keys(CODES);
/** Once is not a habit. */
export const TWICE = 2;
/** The most repeated first. Something that went well as often as badly is neither. */
export function often(b: Block, sign: 1 | -1, before?: Block): Often[] {
  const i = sign > 0 ? 0 : 1; return (Object.entries(b.c) as [Code, [number, number, number]][]).filter(([, x]) => x[i] >= TWICE && x[i] > x[1 - i]).map(([k, x]): Often => { const y = before?.c[k]; return { k, x: x[i], of: x[2], ...(y ? { was: [y[i], y[2]] as [number, number] } : {}) }; }).sort((a, z) => z.x - a.x || z.x / z.of - a.x / a.of || ORDER.indexOf(a.k) - ORDER.indexOf(z.k));
}
/** The hero with the fewest wins of the block, among the ones played twice or more. */
export const weakest = (b: Block) => b.h.filter((x) => x[1] >= 2 && x[2] < x[1]).sort((x, y) => x[2] / x[1] - y[2] / y[1] || y[1] - x[1])[0] ?? null;

interface Shelf { games: Mine[]; marks: Mark[]; done: number[]; blocks: Block[]; slips: Slips; medal: number; pos?: Record<string, number>; fix?: Record<string, number> }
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
  const pos = { ...k.pos }; for (const x of fresh) if (x.pos) pos[x.m] = x.pos;
  return { ...k, pos: Object.fromEntries(Object.entries(pos).sort((a, b) => Number(b[0]) - Number(a[0])).slice(0, 3 * TEN)), games: top ? [top] : [], marks, slips, blocks: blocks.slice(-BLOCKS), done: [...k.done, ...fresh.map((g) => g.m)].slice(-DONE) };
}

/** They say in which position they played a game. It is counted again with it: the last one from what is here, and another one of the block that is not full by reading it once more. A block already closed doesn't change. */
export function corrected<K extends Shelf>(k: K, m: number, pos: number): K {
  const old = k.marks.find((x) => x.m === m), slips = { ...k.slips }, fix = Object.fromEntries(Object.entries({ ...k.fix, [m]: pos }).slice(-3 * TEN)), games = k.games.map((g) => (g.m === m ? { ...g, pos } : g)); if (!old) return { ...k, fix, games };
  if (old.s) { const key = `${old.h}:${old.p}`, y = slips[key]; if (y) { slips[key] = [Math.max(0, y[0] - (old.s < 0 ? 1 : 0)), y[1] - 1]; if (slips[key][1] <= 0) delete slips[key]; } }
  return { ...k, fix, games, slips, marks: k.marks.filter((x) => x.m !== m), done: k.done.filter((x) => x !== m) };
}

/** What the account keeps, so a new phone doesn't start from zero: the counts of each block of ten and LastHit's own mistakes in them. Never a match, nor which ones they were. */
export interface Saved { blocks: Block[]; slips: Slips }
export const endOf = (l: Block[]) => (l.length ? l[l.length - 1].b : 0);
/** Without the games of the block that is not full yet: the other device reads those again and counts them by itself. */
export function savedOf(k: Pick<Shelf, 'blocks' | 'slips' | 'marks'>): Saved {
  const slips = { ...k.slips }; for (const x of k.marks) if (x.s) { const key = `${x.h}:${x.p}`, y = slips[key]; if (y) slips[key] = [Math.max(0, y[0] - (x.s < 0 ? 1 : 0)), Math.max(0, y[1] - 1)]; }
  return { blocks: k.blocks, slips: Object.fromEntries(Object.entries(slips).filter(([, y]) => y[1] > 0)) };
}
/** The account's copy arrives. It is the good one, unless this device goes on from it: then this one has more. */
export function join<K extends Shelf & { from: number }>(k: K, s: Saved | null): K {
  if (!s?.blocks.length) return k; const last = s.blocks[s.blocks.length - 1]; if (k.blocks.some((x) => x.a === last.a && x.b === last.b)) return k;
  const top = k.games.reduce<Mine | null>((a, g) => (!a || g.t > a.t ? g : a), null), told = top && top.t <= last.b;
  return { ...k, blocks: s.blocks, slips: s.slips, marks: [], games: told ? [top] : k.games.filter((g) => g.t > last.b), done: told ? [top.m] : [], from: last.b + 1 };
}
const whole = (x: unknown, max: number): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max, row = (x: unknown, n: number, max: number): x is number[] => Array.isArray(x) && x.length === n && x.every((y) => whole(y, max)), map = (x: unknown): [string, any][] | null => (x && typeof x === 'object' && !Array.isArray(x) ? Object.entries(x) : null);
/** Only counts with the shape they must have get in or out of the account: anything else, and nothing does. */
export function savedFrom(raw: any): Saved | null {
  const slips = map(raw?.slips), list: any[] = raw?.blocks; if (!slips || slips.length > 900 || !Array.isArray(list) || !list.length || list.length > BLOCKS) return null; const blocks: Block[] = [];
  for (const x of list) {
    const c = map(x?.c); if (!c || !whole(x.a, 1e10) || !whole(x.b, 1e10) || x.a > x.b || x.b <= endOf(blocks) || !whole(x.n, TEN) || !whole(x.won, x.n) || !whole(x.medal, 8) || !/^\d{1,2}\.\d{2}[a-z]?$/.test(String(x.patch))) return null;
    if (!c.every(([k, y]) => Object.hasOwn(CODES, k) && row(y, 3, x.n) && y[0] + y[1] <= y[2]) || !row(x.app, 2, x.n) || !Array.isArray(x.h) || x.h.length > TEN || !x.h.every((y: unknown) => row(y, 3, 9999) && y[2] <= y[1])) return null;
    blocks.push({ a: x.a, b: x.b, n: x.n, won: x.won, medal: x.medal, patch: x.patch, c: Object.fromEntries(c), app: x.app, h: x.h });
  }
  return slips.every(([k, y]) => /^\d{1,4}:[0-5]$/.test(k) && row(y, 2, 9999) && y[0] <= y[1]) ? { blocks, slips: Object.fromEntries(slips) } : null;
}
