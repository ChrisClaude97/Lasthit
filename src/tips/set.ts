/** What each person chooses about the live tips and the purchases over the game, kept in their account, and who can have them. */
import { OVER_OPEN } from '../config';

/** The seven kinds the owner asked for (Dec 28 2026), and `map`. `item`: what to buy next against these rivals and for how the match goes. `move`: where to stand, which fight to skip. `farm`: last hits, camps, when to leave the lane. `goal`: tower, Roshan, runes, buyback. `recover`: only when doing badly. `close`: only when doing well. `skill`: this item for that skill, dodge this. `map`: a dangerous rival who isn't on the minimap. */
export type Kind = 'item' | 'move' | 'farm' | 'goal' | 'recover' | 'close' | 'skill' | 'map';
export const KINDS: Kind[] = ['item', 'skill', 'move', 'farm', 'goal', 'recover', 'close', 'map'];
/** Everything comes out from the start, 3 to 5 every 10 minutes among all of them, but the notices about who isn't on the minimap: those wait until the person turns them on (owner, Dec 27 2026). */
export const MAIN: Kind[] = KINDS.filter((k) => k !== 'map');
/** Where the next purchases go over the game: beside the gold, on the side of the shop. `left` is for whoever has the minimap on the right. */
export type Shelf = 'right' | 'left' | 'off';
export const SHELVES: Shelf[] = ['right', 'left', 'off'];

export interface TipSet { /** The kinds of version 3 are others: of what was kept before, only whether they were on and the map stay. */ v: 3; on: boolean; /** Kinds they don't want. */ off: Kind[]; /** Only once they changed it. */ shop?: Shelf }
export const TIPS: TipSet = { v: 3, on: true, off: ['map'] };
/** Only what we know, whatever the server or an old version kept. */
export function tidyTips(x: unknown): TipSet {
  const v = (x && typeof x === 'object' ? x : {}) as { v?: unknown; on?: unknown; off?: unknown; shop?: unknown }, off = Array.isArray(v.off) ? (v.off as unknown[]) : null;
  return { v: 3, on: v.on !== false, off: v.v === 3 && off ? KINDS.filter((k) => off.includes(k)) : v.v === 2 && off && !off.includes('map') ? [] : TIPS.off, ...(SHELVES.includes(v.shop as Shelf) && v.shop !== 'right' ? { shop: v.shop as Shelf } : {}) };
}
/** Every account (owner, Dec 27 2026: "Hazlo para todo el mundo no solo mi cuenta"). The proof on Windows has no accounts: only its build has them without one. */
export const mayTip = (me: object | null | undefined) => OVER_OPEN || !!me;
