/**
 * Reads four numbers the game shows to whoever plays: kills, deaths and assists with the last hits (top left), the score of both teams (beside the clock) and the gold (bottom right).
 * It compares each figure with how the game writes it. When two figures look nearly the same, or something is in front, it gives nothing: a wrong number is worse than none.
 * All measures are for a screen 1080 dots tall.
 */
import { bytes, Grey, level, type Pic } from '../scan/see';
import { NONE, type Stats } from './form';
import { INK } from './ink';

export const FIG = { w: 8, h: 12 };
/** The three pieces. The gold is measured from the right side of the game. */
export const STATS = { from: 'left', x: 0, y: 66, w: 200, h: 46 } as const, SCORE = { from: 'middle', x: -100, y: 2, w: 200, h: 36 } as const, GOLD = { right: 330, y: 1030, w: 200, h: 48 } as const;
/** How a row is written: the size of a figure, how far one is from the next, and how far from the bar between two numbers. */
export interface Face { w: number; h: number; step: [number, number]; bar?: [number, number] }
export interface Row { at: [x: number, y: number]; /** The figures start (or end, with `end`) this near to it. */ near: number; end?: true; wide: number; is: RegExp }
export interface Ink { face: Face; glyphs: Float32Array; n: number }

const STEP = 0.5, TOP_DY = [0, -0.75, 0.75, -1.5, 1.5];
/** The least a figure has to look like one, and how much more than the next one. */
export const SURE = 0.72, APART = 0.06;
interface Cell { k: number; v: number; next: number; q: number }
function cells(g: Grey, face: Face, glyphs: Float32Array, n: number, x0: number, x1: number, y: number): Cell[] {
  const size = FIG.w * FIG.h, buf = new Float32Array(size), out: Cell[] = [];
  for (let x = x0; x <= x1; x += STEP) {
    g.patch(x - face.w / 2, y - face.h / 2, face.w, face.h, FIG.w, FIG.h, buf); let lo = Infinity, hi = -Infinity; for (const v of buf) { if (v < lo) lo = v; if (v > hi) hi = v; } level(buf);
    let a = -1, b = -1, k = 0; for (let i = 0; i < n; i++) { let s = 0; const at = i * size; for (let j = 0; j < size; j++) s += buf[j] * glyphs[at + j]; if (s > a) { b = a; a = s; k = i; } else if (s > b) b = s; } out.push({ k, v: a, next: b, q: hi - lo });
  }
  return out;
}
/** One row of figures as text ("4/1/3"), or null. */
export function rowIn(g: Grey, ink: Ink, r: Row, dx = 0, dy = 0): string | null {
  const { face, glyphs, n } = ink, [ax, ay] = r.at, x0 = r.end ? ax - r.wide : ax - r.near, x1 = r.end ? ax + r.near : ax + r.wide; let best: { v: number; text: string; sure: boolean } | null = null;
  for (const e of TOP_DY) {
    const l = cells(g, face, glyphs, n, x0 + dx, x1 + dx, ay + dy + e), top = Math.max(...l.filter((c) => c.v > SURE).map((c) => c.q), 0); if (!top) continue;
    // Every way of putting figures one after another; the one that looks the most like figures wins.
    const sum = l.map(() => -Infinity), from = l.map(() => -1), ok = l.map((c) => c.v > 0.6 && c.q >= (c.k === 10 ? 0.25 : 0.5) * top);
    for (let i = 0; i < l.length; i++) {
      if (!ok[i]) continue; const c = l[i], own = c.v - 0.55; if (c.k !== 10 && (r.end || i * STEP <= 2 * r.near)) sum[i] = own;
      for (let j = i - 1; j >= 0 && (i - j) * STEP <= 16; j--) { if (sum[j] === -Infinity) continue; const d = (i - j) * STEP, [a, b] = c.k === 10 || l[j].k === 10 ? face.bar ?? [99, 0] : face.step; if (d < a || d > b || (c.k === 10 && l[j].k === 10)) continue; const s = sum[j] + own; if (s > sum[i]) { sum[i] = s; from[i] = j; } }
    }
    let end = -1; for (let i = 0; i < l.length; i++) if (sum[i] > -Infinity && l[i].k !== 10 && (!r.end || (l.length - 1 - i) * STEP <= 2 * r.near) && (end < 0 || sum[i] > sum[end])) end = i; if (end < 0) continue;
    const way: Cell[] = []; for (let i = end; i >= 0; i = from[i]) way.unshift(l[i]); const text = way.map((c) => (c.k === 10 ? '/' : c.k)).join(''), sure = way.every((c) => c.k === 10 || (c.v >= SURE && c.v - c.next >= APART)); if (!best || sum[end] > best.v) best = { v: sum[end], text, sure };
  }
  return best && best.sure && r.is.test(best.text) ? best.text : null;
}

const ink = (face: Face, b: string, n: number): Ink => { const l = new Int8Array(bytes(b).buffer), g = Float32Array.from(l); for (let i = 0; i < n; i++) level(g.subarray(i * FIG.w * FIG.h, (i + 1) * FIG.w * FIG.h)); return { face, glyphs: g, n }; };
let inks: { stats: Ink; score: Ink; gold: Ink } | null = null;
const mine = () => (inks ??= { stats: ink({ w: 8, h: 12, step: [7, 11], bar: [8, 14] }, INK.stats, 11), score: ink({ w: 10.5, h: 14.5, step: [9, 13] }, INK.score, 10), gold: ink({ w: 11, h: 15, step: [9, 14] }, INK.gold, 10) });
/** What one look at the three pieces says. `dire`: the player's team is the one on the right of the clock; null when that isn't known, and then there is no score. */
export function statsIn(stats: Pic | null | undefined, score: Pic | null | undefined, gold: Pic | null | undefined, dire: boolean | null): Stats {
  const k = mine(), out: Stats = { ...NONE };
  if (stats) {
    const g = new Grey(stats), a = rowIn(g, k.stats, { at: [96, 78 - STATS.y], near: 4, wide: 80, is: /^\d{1,2}\/\d{1,2}\/\d{1,2}$/ })?.split('/').map(Number), b = rowIn(g, k.stats, { at: [96, 99 - STATS.y], near: 4, wide: 80, is: /^\d{1,4}\/\d{1,3}$/ })?.split('/').map(Number);
    if (a) [out.k, out.d, out.a] = a; if (b) [out.lh, out.dn] = b;
  }
  if (score && dire !== null) {
    // Each number is written around its own middle: two figures start further to the left than one.
    const g = new Grey(score), at = (x: number) => { const two = rowIn(g, k.score, { at: [x - 5.5, 18.5 - SCORE.y + 2], near: 4, wide: 24, is: /^\d\d$/ }), t = two ?? rowIn(g, k.score, { at: [x, 18.5 - SCORE.y + 2], near: 4, wide: 24, is: /^\d$/ }); return t === null ? null : Number(t); }, l = at(26.5), r = at(172.5);
    if (l !== null && r !== null) [out.us, out.them] = dire ? [r, l] : [l, r];
  }
  if (gold) { const t = rowIn(new Grey(gold), k.gold, { at: [100, 20], near: 4, end: true, wide: 62, is: /^\d{1,5}$/ }); if (t !== null) out.gold = Number(t); }
  return out;
}

/** The numbers taken for good, and the last look. */
export interface Sure { ok: Stats; was: Stats; /** Looks in a row that say less than what was taken. */ less: number }
export const unsure = (): Sure => ({ ok: { ...NONE }, was: { ...NONE }, less: 0 });
const ROWS = [['k', 'd', 'a'], ['us', 'them']] as const;
/** A number counts when two looks in a row say the same: kills, deaths, assists and the score never go down, last hits and gold may have moved a little. What isn't in sight now isn't known now. */
export function settle(s: Sure, x: Stats): Sure {
  const ok: Stats = { ...s.ok }; let less = s.less;
  for (const r of ROWS) { const l = r as readonly (keyof Stats)[]; if (l.some((k) => x[k] === null)) { for (const k of l) ok[k] = null; continue; } if (!l.every((k) => x[k] === s.was[k])) { if (l.some((k) => s.ok[k] === null)) for (const k of l) ok[k] = null; continue; } const down = l.some((k) => s.ok[k] !== null && x[k]! < s.ok[k]!); if (down && ++less < 4) continue; less = 0; for (const k of l) ok[k] = x[k]; }
  const near = (a: number | null, b: number | null, up: number, dn: number) => a !== null && b !== null && a - b <= up && b - a <= dn;
  if (x.lh === null) ok.lh = ok.dn = null; else if (near(x.lh, s.was.lh, 25, 0) && near(x.dn, s.was.dn, 8, 0)) { ok.lh = x.lh; ok.dn = x.dn; }
  if (x.gold === null) ok.gold = null; else if (near(x.gold, s.was.gold, 600, 6000)) ok.gold = x.gold;
  return { ok, was: { ...x }, less };
}
/** The last look said other kills, deaths, assists or score than what is taken for good: the next one decides. */
export const doubt = (s: Sure) => ROWS.some((r) => (r as readonly (keyof Stats)[]).every((k) => s.was[k] !== null) && (r as readonly (keyof Stats)[]).some((k) => s.was[k] !== s.ok[k]));
