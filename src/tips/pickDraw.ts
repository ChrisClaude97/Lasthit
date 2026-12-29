/** Draws the card with what to pick over the screen where heroes are chosen. For the website only. */
import type { Ban, Choice, Now, Tag } from '../draft/now';
import { picture } from '../images';
import { OVER } from '../look';
import { box, fill, pic, type Pen } from '../overlay/draw';
import type { Hero } from '../types';
import { f } from '../ui';

/** On a screen 1080 dots tall. */
export const PICK = { w: 348, pad: 11, top: 52, row: 58, bad: 25, face: 62, faceH: 35, foot: 22 };
export interface Words { title: string; side: string; hint: string; tags: Record<Tag, string>; yours: string; avoid: string; why: (x: Choice) => [string, string]; bad: (x: Now['avoid'][number]) => string; ban: string; bans: (x: Ban) => string; danger: string | null; none: string; note: string }
const HUE: Record<Tag, string> = { best: OVER.now, mine: OVER.calm, patch: OVER.green };
/** Whether the place of the suggestions is drawn: with only bans to say, it isn't. */
const listed = (x: Now) => x.list.length > 0 || !x.ban?.length;
export const tallOf = (x: Now) => PICK.top + (listed(x) ? Math.max(1, x.list.length) * PICK.row : 0) + (x.ban?.length ? 24 + x.ban.length * PICK.bad : 0) + (x.avoid.length ? 24 + x.avoid.length * PICK.bad : 0) + (x.danger ? 26 : 0) + PICK.foot;
export function drawPick(x: Now, w: Words, hero: (id: number) => Hero | undefined, k: number, fade: number, came: () => void, into?: HTMLCanvasElement): HTMLCanvasElement {
  const e = into ?? document.createElement('canvas'), h = tallOf(x), W = Math.ceil(PICK.w * k), H = Math.ceil(h * k); if (e.width !== W) e.width = W; if (e.height !== H) e.height = H;
  const g: Pen = e.getContext('2d', { willReadFrequently: true })!, L = PICK.pad, R = PICK.w - PICK.pad; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(k, k); g.imageSmoothingQuality = 'high'; g.globalAlpha = fade; g.textBaseline = 'middle';
  g.save(); box(g, 0.5, 0.5, PICK.w - 1, h - 1, 11); g.fillStyle = OVER.plate; g.fill(); g.clip(); g.fillStyle = OVER.now; g.fillRect(0, 0, PICK.w, 3); g.restore();
  const put = (s: string, X: number, Y: number, font: string, color: string, room?: number, right = false) => { g.font = font; g.fillStyle = color; g.textAlign = right ? 'right' : 'left'; g.fillText(s, X, Y, room); g.textAlign = 'left'; }, bold = (n: number) => `${n}px ${f.bold}`, head = (n: number) => `${n}px ${f.head}`;
  const face = (id: number, X: number, Y: number, a: number, b: number, dim = false) => { const o = hero(id), i = o && pic(picture.hero(o), came); g.save(); box(g, X, Y, a, b, 4); g.fillStyle = '#12305E'; g.fill(); g.clip(); if (i) fill(g, i, X, Y, a, b); if (dim) { g.fillStyle = 'rgba(8,14,38,0.35)'; g.fillRect(X, Y, a, b); } g.restore(); };
  put(w.title, L, 18, head(19), '#FFFFFF', R - L - 90); put(w.hint, R, 18, bold(11), OVER.hint, 86, true); put(w.side, L, 39, bold(12.5), OVER.soon, R - L);
  let y = PICK.top; if (x.ban?.length) { put(w.ban, L, y + 9, head(14), OVER.red); y += 20; for (const z of x.ban) { face(z.id, L, y + 1, 36, 20, true); if (z.beats) face(z.beats, L + 41, y + 1, 36, 20); put(w.bans(z), L + (z.beats ? 85 : 44), y + 12, bold(12), '#FFFFFF', R - L - (z.beats ? 85 : 44)); y += PICK.bad; } y += 4; }
  if (listed(x) && !x.list.length) put(w.none, L, y + PICK.row / 2, bold(13), OVER.hint, R - L);
  for (const c of x.list) {
    const X = L + PICK.face + 9, hue = HUE[c.tag]; face(c.id, L, y + 7, PICK.face, PICK.faceH); g.save(); box(g, L, y + 7, PICK.face, PICK.faceH, 4); g.lineWidth = 1.6; g.strokeStyle = hue; g.stroke(); g.restore();
    let end = R; for (const [s, q] of [[w.tags[c.tag], hue], ...(c.mine && c.tag !== 'mine' ? [[w.yours, HUE.mine]] : [])] as [string, string][]) { g.font = bold(10.5); const t = g.measureText(s).width + 12; g.save(); box(g, end - t, y + 4, t, 16, 8); g.fillStyle = q; g.fill(); g.restore(); put(s, end - t + 6, y + 12.5, bold(10.5), '#081027'); end -= t + 5; }
    put(hero(c.id)?.name ?? '', X, y + 12, head(16), '#FFFFFF', end - X - 4); const [a, b] = w.why(c); put(a, X, y + 30, bold(12.5), '#FFFFFF', R - X); put(b, X, y + 46, bold(12), OVER.hint, R - X); y += PICK.row;
  }
  if (listed(x) && !x.list.length) y += PICK.row;
  if (x.avoid.length) { put(w.avoid, L, y + 13, head(14), OVER.red); y += 24; for (const z of x.avoid) { face(z.id, L, y + 1, 36, 20, true); face(z.by, L + 41, y + 1, 36, 20); put(w.bad(z), L + 85, y + 12, bold(12), '#FFFFFF', R - L - 85); y += PICK.bad; } }
  if (w.danger) { put(w.danger, L, y + 13, bold(12.5), OVER.yellow, R - L); y += 26; }
  put(w.note, L, y + 10, bold(10.5), OVER.hint, R - L); return e;
}
