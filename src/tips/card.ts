/** The card of a tip over the game: its measures, how its words are cut in rows, and where it goes. Pure. */
import { BIGS, type Big, type Side } from './set';

/** On a screen 1080 dots tall. As wide as the minimap and a little more; `map`: how tall the biggest minimap is. */
export const TIP = { w: 316, edge: 4, pad: 9, top: 34, row: 19, low: 8, face: 38, faceH: 22, word: 18, text: 15, hint: 11, map: 292, gap: 6, side: 6, /** The little map with the place marked, and the picture of a purchase. */ zone: 82, buy: 66, buyH: 48, tag: 11 };
/** Whole words, one row under another. A name longer than a row stays whole: it is drawn narrower. */
export function rowsOf(text: string, wide: (s: string) => number, room = TIP.w - TIP.edge - 2 * TIP.pad): string[] {
  const out: string[] = []; for (const w of text.split(' ')) { const last = out[out.length - 1]; if (last !== undefined && wide(`${last} ${w}`) <= room) out[out.length - 1] = `${last} ${w}`; else out.push(w); } return out;
}
/** Its corner in a game window of w by h dots, for a card `tall` units tall: its feet right above the minimap, on its side. */
export function spotOf(w: number, h: number, tall: number, side: Side = 'left', big: Big = 'm'): { x: number; y: number; k: number } {
  const u = h / 1080, k = u * BIGS[big]; return { x: Math.round(side === 'left' ? TIP.side * u : w - TIP.side * u - TIP.w * k), y: Math.round(h - (TIP.map + TIP.gap) * u - tall * k), k };
}
