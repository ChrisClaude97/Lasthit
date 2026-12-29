/**
 * Reads the player's own items and, if asked to, which heroes the minimap shows, from a copy of two pieces of the screen. It only looks at what anybody sees while playing,
 * compares it with Valve's own pictures on this computer and throws it away. When it isn't sure it says nothing.
 * All measures are for a screen 1080 dots tall.
 */
import { bytes, type Pic } from '../scan/see';

/** Small colour copies of Valve's pictures, in base64 (pipeline/tipmarks.ts). `pics`: 24 by 18, three numbers a dot. `icons`: the small heads of the minimap, 24 by 24, with their opacity. */
export interface TipMarks { items: string[]; pics: string }
/** In a file of its own: only who turns the minimap on downloads it. */
export interface HeadMarks { heroes: number[]; icons: string }
export const PIC = { w: 24, h: 18 }, ICON = 24;
/** The two pieces, as the Windows program measures them: from the middle or from the left of the game. The first has the skills and the items, the second the minimap. */
export const LOW = { from: 'middle', x: -240, y: 935, w: 690, h: 112 } as const, MAP = { from: 'left', x: 0, y: 790, w: 290, h: 290 } as const;
/** Where the six places are when a hero has four skills, from the middle: the first one, the step between them and their size. With more skills the bar is wider and they move to the right. */
export const SLOTS = { x: 152.5, y: 945, dx: 64.8, dy: 48, w: 58.5, h: 43, far: 130 };

/** A picture that gives the average colour of any rectangle at once. */
export class Colour {
  readonly w: number; readonly h: number; private sum: Float64Array;
  constructor(p: Pic) {
    const { w, h, data } = p, n = (w + 1) * 3, s = new Float64Array(n * (h + 1)); this.w = w; this.h = h; this.sum = s;
    for (let y = 0; y < h; y++) { const row = [0, 0, 0]; for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { row[c] += data[(y * w + x) * 4 + c]; s[(y + 1) * n + (x + 1) * 3 + c] = s[y * n + (x + 1) * 3 + c] + row[c]; } }
  }
  private at(x: number, y: number, c: number) {
    const X = Math.min(this.w, Math.max(0, x)), Y = Math.min(this.h, Math.max(0, y)), i = Math.min(this.w - 1, Math.floor(X)), j = Math.min(this.h - 1, Math.floor(Y)), a = X - i, b = Y - j, n = (this.w + 1) * 3, s = this.sum, k = j * n + i * 3 + c;
    return (s[k] * (1 - a) + s[k + 3] * a) * (1 - b) + (s[k + n] * (1 - a) + s[k + n + 3] * a) * b;
  }
  /** That rectangle in `W` by `H` averages of the three colours. */
  patch(x: number, y: number, w: number, h: number, W: number, H: number, out = new Float32Array(W * H * 3)) {
    const a = w / W, b = h / H, e = new Float64Array((W + 1) * 3); let up = new Float64Array((W + 1) * 3); for (let i = 0; i <= W; i++) for (let c = 0; c < 3; c++) up[i * 3 + c] = this.at(x + i * a, y, c);
    for (let j = 0; j < H; j++) { for (let i = 0; i <= W; i++) for (let c = 0; c < 3; c++) e[i * 3 + c] = this.at(x + i * a, y + (j + 1) * b, c); for (let i = 0; i < W; i++) for (let c = 0; c < 3; c++) out[(j * W + i) * 3 + c] = (e[i * 3 + 3 + c] - e[i * 3 + c] - up[i * 3 + 3 + c] + up[i * 3 + c]) / (a * b); up = e.slice(); }
    return out;
  }
}
/** What the game writes over an item is left out: its key in one corner and its charges in the other. */
const SEEN = Array.from({ length: PIC.w * PIC.h }, (_, i) => { const x = i % PIC.w, y = Math.floor(i / PIC.w); return !(x < 8 && y < 6) && !(x >= 14 && y >= 11); });
/** Each colour without its average, all with the same contrast: a darker picture is the same picture. Gives how much contrast there was. */
function even(v: Float32Array): number {
  let q = 0; for (let c = 0; c < 3; c++) { let m = 0, n = 0; for (let i = 0; i < SEEN.length; i++) if (SEEN[i]) { m += v[i * 3 + c]; n++; } m /= n; for (let i = 0; i < SEEN.length; i++) { const k = i * 3 + c; v[k] = SEEN[i] ? v[k] - m : 0; q += v[k] * v[k]; } }
  q = Math.sqrt(q); for (let i = 0; i < v.length; i++) v[i] = q > 1 ? v[i] / q : 0; return q;
}
export interface Goods { names: string[]; rows: Float32Array }
export function goodsOf(m: TipMarks): Goods { const raw = bytes(m.pics), n = PIC.w * PIC.h * 3, rows = new Float32Array(raw.length); for (let i = 0; i < raw.length; i += n) { const v = Float32Array.from(raw.subarray(i, i + n)); even(v); rows.set(v, i); } return { names: m.items, rows }; }

/** '' = nothing there, null = something that can't be told. */
export type Slot = string | null;
export const SURE = 0.85, APART = 0.05, EMPTY = 120;
interface Best { v: number; name: string; next: number; q: number }
function slot(p: Colour, g: Goods, x: number, y: number, near: [number, number][]): Best {
  const n = PIC.w * PIC.h * 3, buf = new Float32Array(n); let best: Best = { v: -1, name: '', next: -1, q: 0 };
  const like = (i: number) => { let s = 0; const at = i * n; for (let j = 0; j < n; j++) s += buf[j] * g.rows[at + j]; return s; };
  // All of them in the middle place, and only the ones that look the most like it in the places around.
  p.patch(x, y, SLOTS.w, SLOTS.h, PIC.w, PIC.h, buf); even(buf); const few = g.names.map((_, i) => [like(i), i] as const).sort((a, b) => b[0] - a[0]).slice(0, 12).map((z) => z[1]);
  for (const [dx, dy] of near) { p.patch(x + dx, y + dy, SLOTS.w, SLOTS.h, PIC.w, PIC.h, buf); const q = even(buf); let a = -1, b = -1, k = 0; for (const i of few) { const s = like(i); if (s > a) { b = a; a = s; k = i; } else if (s > b) b = s; } if (a > best.v) best = { v: a, name: g.names[k], next: b, q }; }
  return best;
}
const NEAR: [number, number][] = [-1, 0, 1].flatMap((dy) => [-2, -1, 0, 1, 2].map((dx): [number, number] => [dx, dy]));
/** The six places. `by`: how far they are from where they are with four skills. */
export function itemsIn(p: Colour, g: Goods, by = 0): Slot[] {
  return Array.from({ length: 6 }, (_, i) => { const b = slot(p, g, SLOTS.x + by - LOW.x + (i % 3) * SLOTS.dx, SLOTS.y - LOW.y + Math.floor(i / 3) * SLOTS.dy, NEAR); return b.q <= EMPTY ? '' : b.v >= SURE && b.v - b.next >= APART ? b.name : null; });
}
/** How far the six places are: where the most pictures are recognised. null: nowhere. A pause between places, so nothing else waits for it. */
export async function placeOf(p: Colour, g: Goods, rest: () => Promise<unknown> = async () => {}): Promise<number | null> {
  let most = 0, at: number | null = null; for (let by = 0; by <= SLOTS.far; by += 4) { const l = itemsIn(p, g, by).filter(Boolean).length; if (l > most) { most = l; at = by; } await rest(); } return at;
}

/** A head: which dots count and their three colours without the average, all of them and one of every five. */
interface Cut { dots: Int32Array; v: Float32Array; q: number }
export interface Heads { ids: number[]; rows: { /** As Valve draws it, and moved half a dot to the right, down and both: the game rarely puts a head on whole dots. */ all: Cut[]; some: Cut }[] }
function cutOf(a: Uint8Array, dots: number[]): Cut { let s = 0; for (const i of dots) s += a[i * 4] + a[i * 4 + 1] + a[i * 4 + 2]; const mean = s / (dots.length * 3), v = new Float32Array(dots.length * 3); let q = 0; dots.forEach((i, j) => { for (let c = 0; c < 3; c++) { const x = a[i * 4 + c] - mean; v[j * 3 + c] = x; q += x * x; } }); return { dots: Int32Array.from(dots), v, q }; }
export function headsOf(m: HeadMarks): Heads {
  const raw = bytes(m.icons), n = ICON * ICON * 4; return { ids: m.heroes, rows: m.heroes.map((_, k) => { const a = raw.subarray(k * n, (k + 1) * n), dotsOf = (b: Uint8Array) => { const l: number[] = []; for (let i = 0; i < ICON * ICON; i++) if (b[i * 4 + 3] > 140) l.push(i); return l; }; return { all: [[0, 0], [0.5, 0], [0, 0.5], [0.5, 0.5]].map(([x, y]) => { const b = x || y ? moved(a, x, y) : a; return cutOf(b, dotsOf(b)); }), some: (() => { const b = moved(a, 0.5, 0.5); return cutOf(b, dotsOf(b).filter((_x, i) => i % 5 === 0)); })() }; }) };
}
/** The same head part of a dot further to the right and down. */
function moved(a: Uint8Array, fx: number, fy: number): Uint8Array {
  const o = new Uint8Array(a.length), at = (x: number, y: number, c: number) => (x < 0 || y < 0 ? 0 : c === 3 ? a[(y * ICON + x) * 4 + 3] : (a[(y * ICON + x) * 4 + c] * a[(y * ICON + x) * 4 + 3]) / 255), mix = (x: number, y: number, c: number) => (1 - fy) * ((1 - fx) * at(x, y, c) + fx * at(x - 1, y, c)) + fy * ((1 - fx) * at(x, y - 1, c) + fx * at(x - 1, y - 1, c));
  for (let y = 0; y < ICON; y++) for (let x = 0; x < ICON; x++) { const k = (y * ICON + x) * 4, q = mix(x, y, 3); o[k + 3] = Math.round(q); for (let c = 0; c < 3; c++) o[k + c] = q ? Math.min(255, Math.round((mix(x, y, c) * 255) / q)) : 0; } return o;
}
/** How alike a head and that place of the picture are, 0 to 1. */
function alike(d: Pic['data'], at: number, off: Int32Array, c: Cut): number {
  let s = 0, s2 = 0, x = 0; const n = off.length, v = c.v; for (let j = 0; j < n; j++) { const o = at + off[j], r = d[o], g = d[o + 1], b = d[o + 2], k = j * 3; s += r + g + b; s2 += r * r + g * g + b * b; x += r * v[k] + g * v[k + 1] + b * v[k + 2]; } const e = s2 - (s * s) / (n * 3); return e > 1 ? x / Math.sqrt(e * c.q) : 0;
}
export const HEAD = 0.8;
/** Places looked at whole for each head: the ones that look most like it with a fifth of the dots. */
const PLACES = 16;
/** How alike the best place of the map and this head are. `hard`: every dot of the map is tried and four times as many places looked at whole, for somebody about to be called missing. */
export function likeness(p: Pic, h: Heads, id: number, hard = false): number {
  const step = hard ? 1 : 2, most = hard ? PLACES * 4 : PLACES;
  const r = h.rows[h.ids.indexOf(id)]; if (!r) return 0; const W = p.w - ICON, H = p.h - ICON, place = (c: Cut) => c.dots.map((i) => (Math.floor(i / ICON) * p.w + (i % ICON)) * 4), few = place(r.some), whole = r.all.map(place), top: [v: number, x: number, y: number][] = [];
  // First a fifth of the dots at one place of every four; then the whole head, only around the places that look most like it.
  for (let y = 0; y <= H; y += step) for (let x = 0; x <= W; x += step) { const v = alike(p.data, (y * p.w + x) * 4, few, r.some); if (v > 0.35 && (top.length < most || v > top[top.length - 1][0])) { let i = top.length; while (i && top[i - 1][0] < v) i--; top.splice(i, 0, [v, x, y]); if (top.length > most) top.pop(); } }
  let best = 0; for (const [, x, y] of top) for (let Y = Math.max(0, y - 1); Y <= Math.min(H, y + 1); Y++) for (let X = Math.max(0, x - 1); X <= Math.min(W, x + 1); X++) for (let i = 0; i < whole.length; i++) best = Math.max(best, alike(p.data, (Y * p.w + X) * 4, whole[i], r.all[i]));
  return best;
}
/** Which of these heroes have their head on the minimap. A head half under another isn't recognised: whoever asks has to look several times before saying that somebody is missing. */
export const headsIn = (p: Pic, h: Heads, among: number[], hard: number[] = []): number[] => among.filter((id) => likeness(p, h, id) >= HEAD || (hard.includes(id) && likeness(p, h, id, true) >= HEAD));
/** Rivals the last look at the map left one step from being called missing: the next one looks for them everywhere. */
export const nearly = (w: Watch): number[] => Object.keys(w.away).map(Number).filter((id) => w.away[id] >= LOOKS - 1 && (w.seen[id] ?? 0) >= KNOWN);

/** The share of colour in a portrait of the bar: the game paints in grey whoever is dead. Measured on 13 pictures: dead 0.01 to 0.19, alive 0.20 or more. */
export const ALIVE = 0.2;
export function colourOf(p: Pic, x: number, y: number, w: number, h: number): number { let a = 0, b = 0; for (let j = Math.round(y); j < y + h; j++) for (let i = Math.round(x); i < x + w; i++) { const k = (j * p.w + i) * 4, l = [p.data[k], p.data[k + 1], p.data[k + 2]], m = Math.max(...l); a += m - Math.min(...l); b += m; } return b ? a / b : 0; }

/** The place of the teleport scroll, to the right of the six: measured on 57 pictures of real matches of 7.42. With a scroll the game writes how many in its corner, ready or not; without one the place is grey and there is nothing written. `x` is for a hero of four skills, and moves with the six places. */
export const SCROLL = { x: 358, y: 1032, w: 40, h: 35 } as const;
/** Whether there is a scroll. null: it can't be told. */
export function scrollIn(p: Pic): boolean | null {
  let light = 0, white = 0, n = 0; for (let y = 1; y < 23; y++) for (let x = 1; x < 27; x++) { const k = (y * p.w + x) * 4; light += Math.max(p.data[k], p.data[k + 1], p.data[k + 2]); n++; }
  for (let y = 20; y < 34; y++) for (let x = 24; x < 38; x++) { const k = (y * p.w + x) * 4; if (Math.min(p.data[k], p.data[k + 1], p.data[k + 2]) > 185) white++; }
  const color = colourOf(p, 1, 1, 26, 22); light /= n; return white >= 4 ? true : white === 0 && color < 0.15 && light > 34 && light < 52 ? false : null;
}

/** What is known of the player's items after several looks: one look alone proves nothing, and an item that recharges looks different, so what was once there stays. */
export interface Bag { /** Looks in a row with each item. */ run: Record<string, number>; own: string[] | null; looks: number; /** Looks in a row, with all six places told apart, without each item that was there. */ miss: Record<string, number> }
/** Looks at all six places without an item before it counts as sold or given away. */
export const SOLD = 3;
export const bag = (): Bag => ({ run: {}, own: null, looks: 0, miss: {} });
export function pack(b: Bag, l: Slot[]): Bag {
  const now = l.filter((x): x is string => !!x), run = Object.fromEntries(now.map((k) => [k, (b.run[k] ?? 0) + 1])), sure = now.filter((k) => run[k] >= 2), looks = b.looks + 1, clear = l.length === 6 && l.every((x) => x !== null);
  if (looks < 2) return { ...b, run, looks };
  const more = [...new Set(sure.filter((k) => !b.own?.includes(k)))], miss = Object.fromEntries((clear ? b.own ?? [] : []).filter((k) => !now.includes(k)).map((k) => [k, (b.miss[k] ?? 0) + 1])), gone = new Set(Object.keys(miss).filter((k) => miss[k] >= SOLD));
  return { run, looks, miss, own: b.own && !more.length && !gone.size ? b.own : [...(b.own ?? []).filter((k) => !gone.has(k)), ...more] };
}
/** An item seen once, or the first look: the next look decides, and it is worth taking it soon. */
export const unsaid = (b: Bag) => b.looks < 2 || Object.keys(b.run).some((k) => b.run[k] === 1 && !b.own?.includes(k));

/** Who has been away from the minimap, look after look. */
export interface Watch { /** Second of the match each rival was last on the map, and looks in a row without them. */ last: Record<number, number>; away: Record<number, number>; /** Looks each rival has been recognised in. */ seen: Record<number, number> }
export const watch = (): Watch => ({ last: {}, away: {}, seen: {} });
/** Allies the map has to show before it counts as read, and looks in a row without somebody before they are missing. */
export const FRIENDS = 3, LOOKS = 3;
/** Looks a rival has to be recognised in before anybody is told that they are missing: whoever has never been told apart on this map isn't missing, they aren't known. */
export const KNOWN = 3;
/** One look at the map. `on`: heads recognised; `mine`: the player's team, alive; `foes`: rivals who are alive. A look that doesn't show the player's own team isn't one: the map was covered or couldn't be read. */
export function seenOn(w: Watch, t: number, on: number[], mine: number[], foes: number[]): { w: Watch; read: boolean; gone: { id: number; secs: number }[] } {
  const read = mine.filter((id) => on.includes(id)).length >= Math.min(FRIENDS, Math.max(2, mine.length)); if (!read) return { w, read, gone: [] };
  const last = { ...w.last }, away = { ...w.away }, seen = { ...w.seen }; for (const id of on) seen[id] = (seen[id] ?? 0) + 1; for (const id of Object.keys(last).map(Number)) if (!foes.includes(id)) { delete last[id]; delete away[id]; }
  // Whoever has just come back to life starts counting now: nobody knows more than that.
  for (const id of foes) if (on.includes(id) || last[id] === undefined || last[id] > t) { last[id] = t; away[id] = 0; } else away[id] = (away[id] ?? 0) + 1;
  return { w: { last, away, seen }, read, gone: foes.filter((id) => away[id] >= LOOKS && (seen[id] ?? 0) >= KNOWN).map((id) => ({ id, secs: t - last[id] })) };
}
/** Whether the next look at the map can't wait for its turn: somebody on it isn't known well enough yet, or somebody known has just left it. Once that is settled the looks are few again. */
export const hurry = (w: Watch, on: number[], foes: number[]) => foes.some((id) => { const n = w.seen[id] ?? 0, a = w.away[id] ?? 0; return on.includes(id) ? n < KNOWN : n >= KNOWN && a > 0 && a < LOOKS; });
