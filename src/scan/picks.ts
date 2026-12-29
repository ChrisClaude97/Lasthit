/**
 * Who has been picked, out of the bar at the top of the screen where heroes are chosen. Only what is drawn there for everybody: the portraits. Pure.
 * Measured on real pictures of 7.42 (Captains Mode). On a screen 1080 dots tall, from its middle: ten places leaning a little, each with the color of its player.
 */
import { CUT, dot, FACE, Grey, level, type Pic, type Set } from './see';

/** Where the first place of each side starts, how far the next one is, and how big Valve's portrait is drawn there. */
export const PICKS = { left: -745.5, stepL: 124.6, right: 138, stepR: 123, scale: 0.46, x: 0, y: 6, w: 118 };
/** What is copied of the screen: the two halves of that bar. */
export const HALVES = [{ from: 'middle', x: -752, y: 0, w: 632, h: 76 }, { from: 'middle', x: 126, y: 0, w: 632, h: 76 }] as const;
/** The color of each player, from left to right, as the game paints it. */
const HUES = [[62, 115, 228], [119, 243, 197], [167, 8, 170], [234, 234, 47], [234, 113, 29], [236, 137, 192], [161, 175, 92], [110, 205, 227], [16, 121, 43], [153, 105, 22]];
/** The level of the hero and the crown of the captain cover the right side of a portrait. */
const KEEP = Array.from({ length: FACE.w * FACE.h }, (_, i) => i % FACE.w < 16);
export const ALIKE = 0.8, AWAY = 0.1, /** Places that must have the color of their player before it is taken for this screen. */ LEAST = 8;
const near = (a: number[], b: number[]) => { const l = (v: number[]) => Math.hypot(...v); return (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (l(a) * l(b) || 1); };
const at = (i: number) => (i < 5 ? PICKS.left + i * PICKS.stepL - HALVES[0].x : PICKS.right + (i - 5) * PICKS.stepR - HALVES[1].x);
/** Where that place has its player's line: under it while nobody is chosen for good, over it once the hero is taken. 0: nowhere. */
function line(p: Pic, i: number): 0 | 1 | 2 {
  const x0 = Math.round(at(i) + PICKS.w * 0.4), k = p.h / HALVES[0].h; let best = 0, where: 1 | 2 = 1;
  for (const y of [1, 2, 3, 4, 65, 66, 67, 68, 69, 70, 71]) { const v = [0, 0, 0]; for (let x = x0; x < x0 + 24; x++) { const o = (Math.min(p.h - 1, Math.round(y * k)) * p.w + Math.round((x * p.w) / HALVES[0].w)) * 4; for (let c = 0; c < 3; c++) v[c] += p.data[o + c] / 24; } if (Math.max(...v) - Math.min(...v) >= 45) { const q = near(v, HUES[i]); if (q > best) { best = q; where = y < 10 ? 2 : 1; } } } return best >= 0.965 ? where : 0;
}
const masks = new WeakMap<Float32Array, Float32Array>();
function known(faces: Float32Array): Float32Array { const old = masks.get(faces); if (old) return old; const n = FACE.w * FACE.h, out = new Float32Array(faces.length); for (let i = 0; i < faces.length; i += n) out.set(level(faces.slice(i, i + n), KEEP), i); masks.set(faces, out); return out; }
export interface Pick { id: number; v: number; next: number; best: number; /** Taken, and not only looked at: that one is grey. */ taken: boolean }
/** The ten places, 0 where nobody is or it isn't sure. null: it isn't that screen. */
export function picksIn(two: (Pic | null)[], set: Set): Pick[] | null {
  const [a, b] = two; if (!a || !b) return null; const lines = Array.from({ length: 10 }, (_, i) => line(i < 5 ? a : b, i)); if (lines.filter(Boolean).length < LEAST) return null;
  const n = FACE.w * FACE.h, faces = known(set.faces), g = [new Grey(a), new Grey(b)], buf = new Float32Array(n);
  return Array.from({ length: 10 }, (_, i): Pick => {
    const x0 = at(i) + PICKS.x, one = new Map<number, number>(), q = g[i < 5 ? 0 : 1], z = a.w / HALVES[0].w;
    for (const sc of [PICKS.scale - 0.02, PICKS.scale, PICKS.scale + 0.02]) for (let dy = -4; dy <= 4; dy += 2) for (let dx = -6; dx <= 6; dx += 2) {
      buf.set(q.patch((x0 + dx + CUT.x * sc) * z, (PICKS.y + dy + CUT.y * sc) * z, CUT.w * sc * z, CUT.h * sc * z, FACE.w, FACE.h)); level(buf, KEEP);
      for (let k = 0; k < set.heroes.length; k++) { const v = dot(buf, faces, k * n), id = set.heroes[k]; if (v > (one.get(id) ?? -1)) one.set(id, v); }
    }
    const [x, y] = [...one].sort((p, r) => r[1] - p[1]); return { id: x[1] >= ALIKE && x[1] - y[1] >= AWAY ? x[0] : 0, v: x[1], next: y[1], best: x[0], taken: lines[i] === 2 };
  });
}

/** The heroes that two looks in a row saw taken in the same place. Whoever was there stays there. */
export interface Held { ids: number[]; one: number[]; seen: number }
export const held = (): Held => ({ ids: Array(10).fill(0), one: Array(10).fill(0), seen: 0 });
export function hold(h: Held, l: Pick[]): Held { const now = l.map((x) => (x.taken ? x.id : 0)); return { ids: h.ids.map((id, i) => (now[i] && now[i] === h.one[i] ? now[i] : id)), one: now, seen: h.seen + 1 }; }
