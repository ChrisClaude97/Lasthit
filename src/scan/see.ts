/**
 * Reads the strip at the top of the game from a picture of the screen: the ten heroes and the clock, and from the bottom one which hero is yours.
 * It only looks at what anybody sees while playing. The pictures are compared on this computer and thrown away.
 * All measures are for a screen 1080 dots tall; the game keeps the same drawing, bigger or smaller, on the others.
 */
export interface Pic { w: number; h: number; /** Four numbers a dot: red, green, blue and opacity. */ data: Uint8Array | Uint8ClampedArray }
/** Small grey copies of Valve's own pictures, in base64 (pipeline/marks.ts): one row a hero, one row a skill. */
export interface Marks { /** Hero ids, in the order of their rows. */ heroes: number[]; faces: string; /** Hero of each skill row. */ owners: number[]; skills: string }
/** The ten digits as the game writes them, averaged from the numbers of seven of Valve's own screenshots of the game. */
export const DIGITS = 'V1RxrLN1VllVc9j//uF2T1Gy/qyT960zWOLmKB7P5zxi98UXOLv8Rmf7tBRJrvxNY/qzFUyt/E9R98EbSbj9Qznh3iZC1PIxKbL8mZX5thE1Ztf9/edSBkRASoSYQwApVVJLVY2oUVRHVIXH/d4bPzlj3/z/2w0xQ16WdM/aDjNNWDQIwdsNNFVXUUrU3A40WFVWXtbbDTNUU1FV1NoNME1OTFHU2w4uRUxJTdPcDixDSUZR3+MQKUVGRU94cAApYpPB0a50XmJv5f39/9NkX3TElJLz+n47bEYAAp/+iRViUDtFn/yJDGJlZ2TQ9GcNY2JYhfXIJCBgWGfU6WYAQFVatPaEAhxVUJ709Hxphl9t6f7+/P7iTmumoKGmpo4gXGuWtJpqXmJaqPn5/MpdXGCho3/W9307ZGccAIzzjhxlZFVpxuNbHGllnen9rQc5YmaUzO/JN09OZ2M7kfOfOzpjWj+H8akSNpOhmtr6kgg/sPj2/9RHFFFlf5ZwNgs2SU5KRm66Uk9LSkZOwPcqPE5OSpHx5x0zRERm4f/pIjRBPcDg4OoiMjaC3mi05hcvZOehNsHrPzvB/vr4//z5nZW+yNfx/NR7BgEAI7jqEwI+OjNV0PwoK0NFRFyhrRgwYGuiqqerg2Ndde//+POMO1147rx/djcaUInsZwAACTJEmfefZV5MXEid6fD01nFcVXtncM38jDxaWykNb/a0JVtkUEOO+bQbWay6sOT+eAxTvP39+7UbE1JbYYVWFQE5XV5Yb7i9dlRdWW/O9pEkSV1gvPiSBhpVWpDwvQAYVVxcyPy1hXtbV3Xs//f85X1Nj/zdd5D0uDeY+4UAKMXcKZH5ewhPw+UgaefYcqTyuhVDlO/3+9tIC0FBW5aANgMvaaKpqKenqXlx6P7+/v/lSGGeoZnB+qkEUz0LB4rxWQpPWkZV29QZK0piYJj2kwNMSV5gw+1DFV5HWHbowg40YUZUovl3BE1cRFvV6SwYVlZDj/i5ADNVUU9zejIIRVBOSUqCv8KMR0tChfP+/vOJNkLM8nlZ5cwzP9vRGBnQ2yo1ruqMju2fADJQ4fr87DECNJDx1NT2lStV59QyJcToTHD5uwUQo/RSV+7qeoPm60Itnfz9//qeAC40dbO1fgYCZmmm4+anZmpmtvr2+PeeW4z02UlH1ttMpv2IABaY+EuZ/pwVZcP4SHvs8ZGv8u9Caqfs9ff/0SxuX3KOx/meEGhjMCnD4lUNYV5ttfSWESlPcMX4riMQTkGKpZMuBD5b';
export const bytes = (b: string) => Uint8Array.from(atob(b), (c) => c.charCodeAt(0));

/** A picture in grey, ready to give the average of any rectangle at once. */
export class Grey {
  readonly w: number; readonly h: number; private sum: Float64Array;
  constructor(p: Pic) {
    const { w, h, data } = p, s = new Float64Array((w + 1) * (h + 1)); this.w = w; this.h = h; this.sum = s;
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; row += data[i] + data[i + 1] + data[i + 2]; s[(y + 1) * (w + 1) + x + 1] = s[y * (w + 1) + x + 1] + row / 3; } }
  }
  private at(x: number, y: number) {
    const X = Math.min(this.w, Math.max(0, x)), Y = Math.min(this.h, Math.max(0, y)), i = Math.min(this.w - 1, Math.floor(X)), j = Math.min(this.h - 1, Math.floor(Y)), a = X - i, b = Y - j, n = this.w + 1, s = this.sum, k = j * n + i;
    return (s[k] * (1 - a) + s[k + 1] * a) * (1 - b) + (s[k + n] * (1 - a) + s[k + n + 1] * a) * b;
  }
  mean(x: number, y: number, w: number, h: number) { return (this.at(x + w, y + h) - this.at(x, y + h) - this.at(x + w, y) + this.at(x, y)) / (w * h); }
  /** That rectangle in `W` by `H` averages. */
  patch(x: number, y: number, w: number, h: number, W: number, H: number, out = new Float32Array(W * H)) {
    const a = w / W, b = h / H; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) out[j * W + i] = this.mean(x + i * a, y + j * b, a, b);
    return out;
  }
}
/** Same light and same contrast for all, so only the drawing counts. */
export function level(v: Float32Array) {
  let m = 0; for (const x of v) m += x; m /= v.length; let q = 0; for (let i = 0; i < v.length; i++) { v[i] -= m; q += v[i] * v[i]; }
  q = Math.sqrt(q); for (let i = 0; i < v.length; i++) v[i] = q > 1e-3 ? v[i] / q : 0; return v;
}
const dot = (a: Float32Array, b: Float32Array, at: number) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[at + i]; return s; };
/** The rows of a set of marks, levelled once. */
export function rows(raw: Uint8Array, size: number) { const out = new Float32Array(raw.length); for (let i = 0; i < raw.length; i += size) out.set(level(Float32Array.from(raw.subarray(i, i + size))), i); return out; }

export const FACE = { w: 22, h: 14 }, SKILL = { w: 14, h: 14 }, DIGIT = { w: 8, h: 12 };
/** Where the portraits are: the middle of the screen is 0. Five on each side, 63 dots apart. The part looked at leaves out the slanted edges and the player's colour. */
export const BAR = { left: -420, right: 104, step: 63, x: 9, y: 8, w: 46, h: 28 };
/** The same part inside Valve's portrait, of 256 by 144. */
export const CUT = { x: 42, y: 16, w: 180, h: 109.6 };
/** The part of Valve's square skill icon that is looked at, of 128, and its size in the game. */
export const ICON = { cut: 0.12, size: 53, y: 946 };

/** Where a picture of the screen, or of a strip of it, sits: how many dots of it make one of ours, and where the middle and the top of the game are in it. */
export interface Frame { g: Grey; s: number; cx: number; top: number }
export interface Seen { /** Hero id, or 0 when it isn't sure. */ id: number; /** How alike, 0 to 1, and the next one. */ v: number; next: number; best: number; /** The slot itself, to learn a portrait of a special skin. */ cut: Float32Array }
export const SURE = 0.8, APART = 0.1;
export type Set = { heroes: number[]; faces: Float32Array };

/** The ten slots, from left to right. */
export function heroesIn({ g, s, cx, top }: Frame, set: Set): Seen[] {
  const n = FACE.w * FACE.h, buf = new Float32Array(n);
  return Array.from({ length: 10 }, (_, i) => {
    const x0 = i < 5 ? BAR.left + i * BAR.step : BAR.right + (i - 5) * BAR.step, one = new Map<number, number>(); let v = -1, cut = new Float32Array(n);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -4; dx <= 4; dx++) {
      level(g.patch(cx + (x0 + BAR.x + dx) * s, top + (BAR.y + dy) * s, BAR.w * s, BAR.h * s, FACE.w, FACE.h, buf));
      for (let k = 0; k < set.heroes.length; k++) { const q = dot(buf, set.faces, k * n), id = set.heroes[k]; if (q > (one.get(id) ?? -1)) one.set(id, q); if (q > v) { v = q; cut = buf.slice(); } }
    }
    const [a, b] = [...one].sort((p, q) => q[1] - p[1]); return { id: a[1] >= SURE && a[1] - b[1] >= APART ? a[0] : 0, v: a[1], next: b[1], best: a[0], cut };
  });
}
/** Which side has the green marks of a ready ultimate: the game shows them only under your own team. 0 = Radiant, 1 = Dire, null = none yet. */
export function sideIn({ g: _g, s, cx, top }: Frame, p: Pic): 0 | 1 | null {
  const green = (i: number) => { const x = cx + ((i < 5 ? BAR.left + i * BAR.step : BAR.right + (i - 5) * BAR.step) + 31) * s, y = top + 41 * s; let n = 0, all = 0; for (let b = Math.round(y - 3 * s); b <= y + 3 * s; b++) for (let a = Math.round(x - 5 * s); a <= x + 5 * s; a++) { const k = (b * p.w + a) * 4; if (k < 0 || k + 2 >= p.data.length) continue; all++; if (p.data[k + 1] > 130 && p.data[k + 1] > p.data[k] * 1.7 && p.data[k + 1] > p.data[k + 2] * 1.7) n++; } return n > all * 0.4; };
  const l = [0, 1, 2, 3, 4].filter(green).length, r = [5, 6, 7, 8, 9].filter(green).length; return l && !r ? 0 : r && !l ? 1 : null;
}

const CELL = 0.5;
/** Every light mark in a row of text, from left to right, ready to compare: its shape in a box of the same height for all, and how wide it is for that height. `skip`: the one from the end that doesn't set the height. */
export function glyphs({ g, s, cx, top }: Frame, box: [x: number, y: number, w: number, h: number], cut = 0.52, skip = 0): { v: Float32Array; wide: number; tall: number }[] {
  const W = Math.round(box[2] / CELL), H = Math.round(box[3] / CELL), a = g.patch(cx + box[0] * s, top + box[1] * s, box[2] * s, box[3] * s, W, H), hi = a.reduce((x, y) => Math.max(x, y), 0), lo = a.reduce((x, y) => Math.min(x, y), 255), t = lo + (hi - lo) * cut; if (hi - lo < 70) return [];
  const runs: [number, number, number, number][] = []; let from = -1;
  for (let x = 0; x <= W; x++) { let on = false; if (x < W) for (let y = 0; y < H; y++) if (a[y * W + x] > t) { on = true; break; }
    if (on && from < 0) from = x; else if (!on && from >= 0) { let y0 = H, y1 = 0; for (let i = from; i < x; i++) for (let y = 0; y < H; y++) if (a[y * W + i] > t) { y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } runs.push([from, x, y0, y1]); from = -1; } }
  const even = runs.filter((_, i) => i !== runs.length - skip); if (!even.length) return []; const big = Math.max(...even.map((r) => r[3] - r[2])), full = even.filter((r) => r[3] - r[2] > big * 0.86), y0 = Math.min(...full.map((r) => r[2])), y1 = Math.max(...full.map((r) => r[3])), h = (y1 - y0) * CELL;
  return runs.map(([x0, x1, a0, a1]) => { const w = h * 0.8, mid = ((x0 + x1) / 2) * CELL; return { v: level(g.patch(cx + (box[0] + mid - w / 2) * s, top + (box[1] + y0 * CELL) * s, w * s, h * s, DIGIT.w, DIGIT.h)), wide: ((x1 - x0) * CELL) / h, tall: ((a1 - a0) * CELL) / h }; });
}
export function digit(v: Float32Array, set: Float32Array): { n: number; v: number; next: number } { const l = Array.from({ length: 10 }, (_, n) => ({ n, v: dot(v, set, n * DIGIT.w * DIGIT.h) })).sort((a, b) => b.v - a.v); return { ...l[0], next: l[1].v }; }
/** The game clock in seconds, as the game writes it: before the horn it counts down with no sign. null when it can't be read for sure. */
export function clockIn(f: Frame, digits: Float32Array): number | null {
  const l = glyphs(f, [-34, 23, 68, 14], 0.52, 3), minus = l.length > 4 && l[0].tall < 0.4; if (minus) l.shift(); if (l.length < 4 || l.length > 6) return null;
  const dots = l[l.length - 3]; if (dots.wide > 0.36) return null;
  const n = l.filter((x) => x !== dots).map((x) => digit(x.v, digits)); if (n.some((x) => x.v < 0.5 || x.v - x.next < 0.06)) return null;
  const s = n[n.length - 2].n * 10 + n[n.length - 1].n, m = n.slice(0, -2).reduce((a, x) => a * 10 + x.n, 0); return n[n.length - 2].n < 6 && m < 200 ? (m * 60 + s) * (minus ? -1 : 1) : null;
}
/** Which of these heroes is the one at the bottom of the screen, by the icons of its skills. Two icons at least, or one that can't be anything else. */
export function mineIn({ g, s, cx, top }: Frame, among: number[], owners: number[], skills: Float32Array, far = 10): { id: number; v: number } | null {
  const n = SKILL.w * SKILL.h, mine = owners.flatMap((id, i) => (among.includes(id) ? [i] : [])), best = new Map<number, [v: number, x: number]>(), buf = new Float32Array(n), size = ICON.size * (1 - 2 * ICON.cut), pad = ICON.size * ICON.cut;
  for (let y = ICON.y - far; y <= ICON.y + far; y += 2) for (let x = -230; x <= 230; x += 2) {
    level(g.patch(cx + (x + pad) * s, top + (y + pad) * s, size * s, size * s, SKILL.w, SKILL.h, buf));
    for (const i of mine) { const v = dot(buf, skills, i * n); if (v > (best.get(i)?.[0] ?? 0)) best.set(i, [v, x]); }
  }
  const by = among.map((id) => { const l = mine.filter((i) => owners[i] === id).map((i) => best.get(i)?.[0] ?? 0).sort((a, b) => b - a); return { id, v: ((l[0] ?? 0) + (l[1] ?? 0)) / 2 }; }).sort((a, b) => b.v - a.v);
  return by[0] && by[0].v >= 0.72 && by[0].v - (by[1]?.v ?? 0) >= 0.1 ? by[0] : null;
}
/** When the usual place shows nobody: other sizes and heights of the same bar, for windows with a title or a screen of another shape. `turn`: a few at a time, so no look takes long. */
const SIZES = [1, 0.9, 1.1, 0.95, 1.05, 0.85, 1.15], DOWN = [0, 4, 8, 12, 20, 28, 36], EACH = 6;
export function search(f: Frame, set: Set, turn: number): { size: number; down: number } | null {
  const all = SIZES.flatMap((size) => DOWN.map((down) => ({ size, down }))).slice(1);
  for (let k = 0; k < EACH; k++) { const x = all[(turn * EACH + k) % all.length]; if (heroesIn({ ...f, s: f.s * x.size, top: f.top + x.down * f.s }, set).filter((q) => q.id).length >= 5) return x; }
  return null;
}
