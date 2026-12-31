/** The card of a tip over the game: its measures, how its words are cut in rows, and where it goes. Pure. */
import { BIGS, type Group, type TipSet, type Where } from './set';

/** On a screen 1080 dots tall. As wide as the minimap and a little more; `map`: how tall the biggest minimap is. */
export const TIP = { w: 316, edge: 4, pad: 9, top: 34, row: 19, low: 8, face: 38, faceH: 22, word: 18, text: 15, hint: 11, map: 292, gap: 6, side: 6, /** The little map with the place marked, and the picture of a purchase. */ zone: 82, buy: 66, buyH: 48, tag: 11 };
/** Whole words, one row under another. A name longer than a row stays whole: it is drawn narrower. */
export function rowsOf(text: string, wide: (s: string) => number, room = TIP.w - TIP.edge - 2 * TIP.pad): string[] {
  const out: string[] = []; for (const w of text.split(' ')) { const last = out[out.length - 1]; if (last !== undefined && wide(`${last} ${w}`) <= room) out[out.length - 1] = `${last} ${w}`; else out.push(w); } return out;
}
/** Nothing goes over what is read of the screen: the clock and the numbers at the top, and the minimap, the items and the gold at the bottom. */
export const KEEP = { top: 116, low: 784 };
/** The box somebody moves on the page: as wide as the real one and as tall as most of them. A taller or a shorter one keeps the edge that is nearer to the side of the screen. */
export const BOX: Record<Group, { w: number; h: number }> = { picks: { w: 348, h: 480 }, build: { w: TIP.w, h: 96 }, foes: { w: TIP.w, h: 96 }, neutral: { w: TIP.w, h: 96 }, live: { w: TIP.w, h: 96 } };
/** Inside a screen W dots wide, and never over what is read. */
export function fit(x: number, y: number, w: number, h: number, W: number): { x: number; y: number } {
  const side = Math.max(0, (W - w) / 2 - TIP.side); return { x: Math.round(Math.min(side, Math.max(-side, x))), y: Math.round(Math.max(KEEP.top, Math.min(KEEP.low - h, y))) };
}
/** Where the box of a card is on a screen W dots wide: where they left it, or its usual place. The one for picking heroes, on the right; the others, with their feet right above the minimap. */
export function boxOf(g: Group, x: Where | undefined, right: boolean | undefined, W: number): { x: number; y: number; w: number; h: number } {
  const k = BIGS[x?.big ?? 'm'], w = BOX[g].w * k, h = BOX[g].h * k, edge = (W - w) / 2 - TIP.side, p = x?.at ?? (g === 'picks' ? { x: edge, y: 240 } : { x: right ? edge : -edge, y: 1080 - TIP.map - TIP.gap - h }); return { ...fit(p.x, p.y, w, h, W), w, h };
}
/** The corner of the real card, `tall` units tall, in a game window of w by h dots. */
export function spotOf(w: number, h: number, tall: number, g: Group, set: Pick<TipSet, 'right' | 'look'>): { x: number; y: number; k: number } {
  const u = h / 1080, W = w / u, x = set.look?.[g], b = boxOf(g, x, set.right, W), k = BIGS[x?.big ?? 'm'], t = tall * k, /* The list of heroes grows downwards. */ low = g !== 'picks' && b.y + b.h / 2 > (KEEP.top + KEEP.low) / 2, at = fit(b.x, low ? b.y + b.h - t : b.y, b.w, t, W);
  return { x: Math.round((W / 2 + at.x - b.w / 2) * u), y: Math.round(at.y * u), k: u * k };
}

/** A CUIDADO card never sits in the middle of the screen (owner, Dec 31 2026): if its place would centre it, it goes to the minimap's side instead. `x`/`w`/`W` in the same dots as spotOf gives. */
export function offCenter(x: number, w: number, W: number, right?: boolean): number {
  const mid = x + w / 2; return Math.abs(mid - W / 2) < w / 2 ? (right ? W - w - TIP.side : TIP.side) : Math.round(Math.min(W - w - TIP.side, Math.max(TIP.side, x)));
}
