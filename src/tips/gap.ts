/** Which place the next purchases fit in over the game. Pure. */
import type { Shelf } from './set';

/** On a screen 1080 dots tall: the gap between the player's own slots and the gold. `edge`: from the side of the screen to the box of the shop. `core`: from the middle of the screen to where the skills and items end. */
export const GAP = { edge: 290, core: 472, full: 186, small: 104, row: 42, pad: 6, low: 6 };
/** Where it goes in a game window of w by h dots, or nothing when it would cover something of the game: on square screens there is no gap. */
export function placeIn(w: number, h: number, side: Shelf, rows: number): { x: number; y: number; w: number; h: number; u: number; small: boolean } | null {
  if (side === 'off' || !rows || !h) return null; const u = h / 1080, room = w / u / 2 - GAP.core - GAP.edge, wide = room >= GAP.full ? GAP.full : room >= GAP.small ? GAP.small : 0; if (!wide) return null;
  const tall = rows * GAP.row + 2 * GAP.pad; return { x: Math.round(side === 'right' ? w - (GAP.edge + wide) * u : GAP.edge * u), y: Math.round(h - (tall + GAP.low) * u), w: wide, h: tall, u, small: wide === GAP.small };
}
