/**
 * Reads the strip at the top of the game from a picture of the screen: the ten heroes and the clock, and from the bottom one which hero is yours.
 * It only looks at what anybody sees while playing. The pictures are compared on this computer and thrown away.
 * All measures are for a screen 1080 dots tall; the game keeps the same drawing, bigger or smaller, on the others.
 */
export interface Pic { w: number; h: number; /** Four numbers a dot: red, green, blue and opacity. */ data: Uint8Array | Uint8ClampedArray }
/** Small grey copies of Valve's own pictures, in base64 (pipeline/marks.ts): one row a hero, one row a skill. */
export interface Marks { /** Hero ids, in the order of their rows. */ heroes: number[]; faces: string; /** Hero of each skill row. */ owners: number[]; skills: string }
/** The ten digits as the game writes them, averaged from the clocks of 77 pictures of 7.42 games (Dec 24 2026). */
export const DIGITS = 'DT5wjYdrMAoxneX/+998JU612srQ25lBiObGYXrR1XmT5r5TacjYfannrThItd6EpOawOk273IKa5Lc/WMXafIbcx3GD0MttXMro09jmrk49ncrNzMOFNgBBjcGzfjIHHUBYhYd3NR4njsf/7sFLISiKwP3uv0geKoK0+u29QRoiV4Lp579CGRMAHsXaw0MYEwMixdrCRBoUCirF2L9HHhULLMncw0YdFg4w0OPLRRoWEC++zrdAGRYULpulkDYYPXCGh39sMRVp0vn/9NVaIFahvdfl4HExMD5Dh8X1nlQkKjB/w/STSQwACnG+8n0zDREplMTUYSIQM2ja0JgoASRdkeXWpEQbTLLi/OO8fU5Tstvr28GHV2GyzcnLzJpoNXaSmI10KgdYxfP/+91SCj6MstXq41sQCxgvgMnvbRoIK1Wn1dxcEQNRofbrtzkAAj6B1uPIUA8BGEGX0+t8LRhFbKvd7n8xSKDC0/D0hThHn8DM2MtmKEedvMCneykHFBUVL1lvQxEVER9mscpqDBMYO4zJz2oLDyR02fnaaQoeSZbb9NdmCTyU2N/q0WEJZbPl5/DghzK48v/1+v7VhJbD0d/1+cNuUWR0surxoEI3Q1OTzNKCLgMAEFaRlUYGIFt+jIyGSB0xpur+++x7LDSr5t7GqlUeO7XgnV0mCgFAu+i9ilgiCEjG+fvlu1MWN4yuy9rScS0UGhhsxf+tXCdDS43S/qRTTJaw0O37k0NMnLjP2M5tLU6pyc6udiEAAhY7fINrJwoCQI/n05EpCxVrsOG4cSAHOsHx14EzDgBPzPXkqnE3FHni+//+7ok7jeLhucrio1O04qwtYcnWhKHiwWGI1c14eeTsydbsvGFWuc/Fy8yNRRFkl760ii4LW4qTkI+PYz+i7/39//2dXnSlss/o9X9CGRIbcrvkQgsWDyOVwco1BxEJMtrNlhwADSJS4b54FQEGVZLuoDsIAxBzq+CLKQkGI67dxWIGCw0rrc6iTgQKDDursF0oAAoLEVdyiYFyLhMwwe79+vJxNzjJ6NDh73o9R9nbd7DqjEk30eKlyep0MxfA8f/86kQILcvpzN7pYyZY4NlnoueiY1vi4YG176RkYOXyt9v/qWdLwda5zNp8RCB6nb6skSAAMWiJmpR8RCBhxvD9//CVTHnP4bvJ5qphqeHCOF7S04ub4NFoht3Sh3/f78nW886BXLXR0OD0vG4XYJXd9veZSBNQhNjv3343DC9hz+CvSBUWRHTCu4AxDitwmKlxIgQA';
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
/** Same light and same contrast for all, so only the drawing counts. `keep`: the rest is left out. */
export function level(v: Float32Array, keep?: boolean[]) {
  let m = 0, n = 0; for (let i = 0; i < v.length; i++) if (!keep || keep[i]) { m += v[i]; n++; } m /= n; let q = 0; for (let i = 0; i < v.length; i++) { v[i] = !keep || keep[i] ? v[i] - m : 0; q += v[i] * v[i]; }
  q = Math.sqrt(q); for (let i = 0; i < v.length; i++) v[i] = q > 1e-3 ? v[i] / q : 0; return v;
}
export const dot = (a: Float32Array, b: Float32Array, at: number) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[at + i]; return s; };
/** The rows of a set of marks, levelled once. */
export function rows(raw: Uint8Array, size: number) { const out = new Float32Array(raw.length); for (let i = 0; i < raw.length; i += size) out.set(level(Float32Array.from(raw.subarray(i, i + size))), i); return out; }

export const FACE = { w: 22, h: 14 }, SKILL = { w: 14, h: 14 }, DIGIT = { w: 8, h: 12 };
/** Where the portraits are: the middle of the screen is 0. Five on each side, 62 dots apart, as measured on 24 pictures of 7.42 games (Dec 24 2026). The part looked at leaves out the slanted edges and the player's colour. */
export const BAR = { left: -414, right: 104, step: 62, x: 9, y: 8, w: 46, h: 28 };
/** What the game draws over a portrait and says nothing of who it is: the badge in the outer corner, on the left for Radiant and on the right for Dire, and the mark of the ultimate at the bottom. */
const covered = (dire: boolean, x: number, y: number) => y > 32 || (y > 18 && (dire ? x > 41 : x < 19));
const KEEP = [false, true].map((dire) => Array.from({ length: FACE.w * FACE.h }, (_, i) => !covered(dire, BAR.x + ((i % FACE.w) + 0.5) * (BAR.w / FACE.w), BAR.y + (Math.floor(i / FACE.w) + 0.5) * (BAR.h / FACE.h))));
/** The same part inside Valve's portrait, of 256 by 144. */
export const CUT = { x: 42, y: 16, w: 180, h: 109.6 };
/** The part of Valve's square skill icon that is looked at, of 128, and its size in the game. */
export const ICON = { cut: 0.12, size: 49.5, y: 947 };

/** Where a picture of the screen, or of a strip of it, sits: how many dots of it make one of ours, and where the middle and the top of the game are in it. */
export interface Frame { g: Grey; s: number; cx: number; top: number }
export interface Seen { /** Hero id, or 0 when it isn't sure. */ id: number; /** How alike, 0 to 1, and the next one. */ v: number; next: number; best: number; /** The slot itself, to learn a portrait of a special skin. */ cut: Float32Array }
export const SURE = 0.8, APART = 0.1;
/** The upper part alone, for when a player's name, the mouse or a light is over the rest. */
const UPPER = Array.from({ length: FACE.w * FACE.h }, (_, i) => BAR.y + (Math.floor(i / FACE.w) + 0.5) * (BAR.h / FACE.h) < 19.5);
export type Set = { heroes: number[]; faces: Float32Array };
const sides = new WeakMap<Float32Array, Float32Array[]>();
/** The portraits without what each side has covered. */
function open(faces: Float32Array): Float32Array[] {
  const n = FACE.w * FACE.h, old = sides.get(faces); if (old) return old;
  const l = [...KEEP, UPPER].map((keep) => { const out = new Float32Array(faces.length); for (let i = 0; i < faces.length; i += n) out.set(level(faces.slice(i, i + n), keep), i); return out; }); sides.set(faces, l); return l;
}

/** The ten slots, from left to right. */
export function heroesIn({ g, s, cx, top }: Frame, set: Set): Seen[] {
  const n = FACE.w * FACE.h, buf = new Float32Array(n), both = open(set.faces);
  return Array.from({ length: 10 }, (_, i) => {
    const keep = KEEP[i < 5 ? 0 : 1], faces = both[i < 5 ? 0 : 1], x0 = i < 5 ? BAR.left + i * BAR.step : BAR.right + (i - 5) * BAR.step, one = new Map<number, number>(); let most = -1, cut: Float32Array = new Float32Array(n);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -4; dx <= 4; dx++) {
      const whole = level(g.patch(cx + (x0 + BAR.x + dx) * s, top + (BAR.y + dy) * s, BAR.w * s, BAR.h * s, FACE.w, FACE.h)); buf.set(whole); level(buf, keep);
      for (let k = 0; k < set.heroes.length; k++) { const q = dot(buf, faces, k * n), id = set.heroes[k]; if (q > (one.get(id) ?? -1)) one.set(id, q); if (q > most) { most = q; cut = whole; } }
    }
    const [a, b] = [...one].sort((p, q) => q[1] - p[1]), seen = { v: a[1], next: b[1], best: a[0], cut }; if (a[1] >= SURE && a[1] - b[1] >= APART) return { id: a[0], ...seen };
    // Less to go by, so it has to be clearer: right in 763 of 764 portraits of 7.42 games, and never wrong when sure.
    const v = level(cut.slice(), UPPER), up = new Map<number, number>(); for (let k = 0; k < set.heroes.length; k++) { const q = dot(v, both[2], k * n), id = set.heroes[k]; if (q > (up.get(id) ?? -1)) up.set(id, q); }
    const [c, d] = [...up].sort((p, q) => q[1] - p[1]); return { id: c[1] >= 0.86 && c[1] - d[1] >= 0.14 ? c[0] : 0, ...seen };
  });
}
/** A picture of one colour: a game that Windows doesn't let the browser see comes out black. */
export function blank({ g, s, cx, top }: Frame): boolean { const a = g.patch(cx - 480 * s, top, 960 * s, 80 * s, 48, 4); return a.reduce((x, y) => Math.max(x, y), 0) - a.reduce((x, y) => Math.min(x, y), 255) < 8; }
/**
 * Which side is yours: the game shows the marks of a ready ultimate, and the bars of health and mana, only under your own team. 0 = Radiant, 1 = Dire.
 * null = nothing to tell by, or both teams have bars, as in a replay.
 */
export function sideIn({ g: _g, s, cx, top }: Frame, p: Pic): 0 | 1 | null {
  const all = (i: number, x: number, y: number, w: number, h: number, ok: (r: number, g: number, b: number) => boolean) => {
    const left = cx + ((i < 5 ? BAR.left + i * BAR.step : BAR.right + (i - 5) * BAR.step) + x) * s, up = top + y * s; let n = 0, of = 0;
    for (let b = Math.round(up); b <= up + h * s; b++) for (let a = Math.round(left); a <= left + w * s; a++) { const k = (b * p.w + a) * 4; if (k < 0 || k + 2 >= p.data.length) continue; of++; if (ok(p.data[k], p.data[k + 1], p.data[k + 2])) n++; } return of > 0 && n > of * 0.7;
  };
  const mark = (i: number) => all(i, i < 5 ? 30.6 : 24.3, 36, 4, 3, (r, g, b) => g > 110 && g > r * 1.5 && g > b * 1.5), bars = (i: number) => all(i, 9, 41.5, 5, 2.5, (r, g, b) => (g > 90 && g > r * 1.3 && g > b * 1.5) || (r > 90 && r > g * 1.5 && r > b * 1.5)) && all(i, 9, 49.5, 5, 2.5, (r, _, b) => b > 110 && b > r * 1.3);
  const count = (f: (i: number) => boolean) => [[0, 1, 2, 3, 4], [5, 6, 7, 8, 9]].map((l) => l.filter(f).length), [a, b] = count(bars); if (a > 1 && b > 1) return null; if (a > 1 && !b) return 0; if (b > 1 && !a) return 1;
  const [l, r] = count(mark); return l && !r ? 0 : r && !l ? 1 : null;
}
/** Where each figure of the clock is, from the middle: the game gives all of them the same width. One figure of minutes, or two. */
const PLACES = [[-11, 1.75, 11], [-15.5, -6.25, 7, 16], /* Some screens draw a short clock a little to the right. */ [-9.25, 5.25, 14.25]], NUDGE = [0, -0.5, 0.5, -1, 1], ASIDE = [...NUDGE, -1.5, 1.5, -2, 2], TALL = [9, 8.5, 9.5];
/** The game clock in seconds, as the game writes it: before the horn it counts down with no sign. null when it can't be read for sure: two figures that look nearly the same leave no answer. */
export function clockIn({ g, s, cx, top }: Frame, digits: Float32Array): number | null {
  const n = DIGIT.w * DIGIT.h, buf = new Float32Array(n); let most = 0.72, time: number | null = null, /** There is a digit before the short clock: it isn't short. */ ten = false;
  for (const at of PLACES) if (at !== PLACES[2] || !ten) for (const h of TALL) for (const dy of NUDGE) {
    let v = 0, close = 1, sec = 0, first = 0; const w = h * 0.8;
    at.forEach((x, i) => {
      // Each one on its own: the 1 is narrower, so its neighbours come a little closer.
      const tens = i === at.length - 2; let a = -1, b = -1, d = 0;
      for (const dx of ASIDE) { level(g.patch(cx + (x + dx - w / 2) * s, top + (25 + dy + (9 - h) / 2) * s, w * s, h * s, DIGIT.w, DIGIT.h, buf)); let p = -1, r = -1, e = 0; for (let k = 0; k < (tens ? 6 : 10); k++) { const q = dot(buf, digits, k * n); if (q > p) { r = p; p = q; e = k; } else if (q > r) r = q; } if (p > a) { a = p; b = r; d = e; } }
      if (!i) first = a; v += a / at.length; close = Math.min(close, a - b); sec = sec * (tens ? 6 : 10) + d;
    });
    if (at.length > 3 && first > 0.7 && v > 0.72) ten = true; if (v > most) { most = v; time = close >= 0.06 ? sec : null; }
  }
  return time;
}
/** Whether the clock on the screen can be the one that is counted here, at second `sec`: easier than reading it from nothing, for a small or blurred screen. Without a clock there, or with another time, it says no. */
export function clockIs({ g, s, cx, top }: Frame, digits: Float32Array, sec: number, least = 0.66, near = 0.06): boolean {
  const v = Math.abs(Math.round(sec)), m = Math.floor(v / 60); if (m > 99) return false; const want = [...(m > 9 ? [Math.floor(m / 10)] : []), m % 10, Math.floor((v % 60) / 10), v % 10], n = DIGIT.w * DIGIT.h, buf = new Float32Array(n);
  for (const at of PLACES) if (at.length === want.length) for (const h of TALL) for (const dy of NUDGE) {
    const w = h * 0.8; let sum = 0, ok = true;
    at.forEach((x, i) => { if (!ok) return; let own = -1, other = -1; for (const dx of ASIDE) { level(g.patch(cx + (x + dx - w / 2) * s, top + (25 + dy + (9 - h) / 2) * s, w * s, h * s, DIGIT.w, DIGIT.h, buf)); for (let k = 0; k < 10; k++) { const q = dot(buf, digits, k * n); if (k === want[i]) own = Math.max(own, q); else other = Math.max(other, q); } } sum += own / want.length; if (own < other - near) ok = false; });
    if (ok && sum >= least) return true;
  }
  return false;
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
/** Where the bar really is: its size against the height of the picture, and how many dots lower it starts. */
export interface Fit { size: number; down: number }
export const PLAIN: Fit = { size: 1, down: 0 };
export const fitted = (f: Frame, { size, down }: Fit): Frame => ({ ...f, s: f.s * size, top: f.top + down * f.s });
const TINY = { w: FACE.w / 2, h: FACE.h / 2 }, tiny = new WeakMap<Float32Array, Float32Array[]>();
const KEEP2 = KEEP.map((k) => Array.from({ length: TINY.w * TINY.h }, (_, i) => { const a = Math.floor(i / TINY.w) * 2 * FACE.w + (i % TINY.w) * 2; return k[a] && k[a + 1] && k[a + FACE.w] && k[a + FACE.w + 1]; }));
/** The portraits at half their detail: enough to find the place, four times quicker. */
function small(faces: Float32Array): Float32Array[] {
  const old = tiny.get(faces); if (old) return old; const n = FACE.w * FACE.h, m = TINY.w * TINY.h, l = KEEP2.map((keep) => { const out = new Float32Array((faces.length / n) * m);
  for (let k = 0; k * n < faces.length; k++) { const v = new Float32Array(m); for (let y = 0; y < FACE.h; y++) for (let x = 0; x < FACE.w; x++) v[(y >> 1) * TINY.w + (x >> 1)] += faces[k * n + y * FACE.w + x]; out.set(level(v, keep), k * m); }
  return out; });
  tiny.set(faces, l); return l;
}
/** From two thirds of the usual size to a sixth more, in steps that no portrait can fall between, and down to where a window with a title would start. */
const SIZES = Array.from({ length: 50 }, (_, i) => 0.65 * 1.0125 ** i), DOWN = Array.from({ length: 20 }, (_, i) => i * 2.5), NEAR = [0, -0.004, 0.004, -0.008, 0.008];
/** When the usual place shows nobody: a window with its title, a screen of another shape. Looks at every size and height, and only believes one that shows five heroes, or two and the clock. */
export async function search(f: Frame, set: Set, digits: Float32Array, rest: () => Promise<unknown> = async () => {}): Promise<Fit | null> {
  const both = small(set.faces), n = TINY.w * TINY.h, buf = new Float32Array(n), all: (Fit & { v: number })[] = [];
  for (const size of SIZES) { await rest(); for (const down of DOWN) {
    const { g, s, cx, top } = fitted(f, { size, down }); let v = 0;
    for (let i = 0; i < 10; i++) { const faces = both[i < 5 ? 0 : 1], keep = KEEP2[i < 5 ? 0 : 1], x = cx + ((i < 5 ? BAR.left + i * BAR.step : BAR.right + (i - 5) * BAR.step) + BAR.x) * s; let best = 0; for (const dx of [-3, 0, 3]) { level(g.patch(x + dx * s, top + BAR.y * s, BAR.w * s, BAR.h * s, TINY.w, TINY.h, buf), keep); for (let k = 0; k < faces.length; k += n) { const q = dot(buf, faces, k); if (q > best) best = q; } } v += Math.max(0, best - 0.6); }
    all.push({ size, down, v });
  } }
  const seen: Fit[] = []; let win: Fit | null = null, most = 0;
  for (const x of all.sort((a, b) => b.v - a.v)) {
    if (seen.some((o) => Math.abs(o.size - x.size) < 0.02 && Math.abs(o.down - x.down) < 5)) continue; seen.push(x); await rest();
    for (const e of NEAR) { const fit = { size: x.size + e, down: x.down }, at = fitted(f, fit), l = heroesIn(at, set), sure = l.filter((q) => q.id).length, time = clockIn(at, digits) !== null, v = l.reduce((a, q) => a + (q.id ? q.v : 0), 0) + (time ? 2 : 0); if (v > most && (sure >= 5 || (sure >= 2 && time))) { most = v; win = fit; } }
    if (win || seen.length > 3) break;
  }
  // The clock is small: a dot higher or lower is all it needs.
  if (win && clockIn(fitted(f, win), digits) === null) for (const d of [-1.25, 1.25, -2, 2]) for (const e of NEAR) { const fit: Fit = { size: win.size + e, down: win.down + d }; if (clockIn(fitted(f, fit), digits) !== null) return fit; }
  return win;
}
