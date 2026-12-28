/** What each person chooses about the live tips and the purchases over the game, kept in their account, and who can have them. */
import { OVER_OPEN } from '../config';

/** `item`: something to save for a skill. `power`: a skill to dodge or respect. `map`: a dangerous rival who isn't on the minimap. `time`: something has just been used or bought. `buy`: an item that goes up against them. `fight`: who first, who not, what to keep for later. `coach`: what to do now by hero, position and minute. */
export type Kind = 'item' | 'power' | 'map' | 'time' | 'buy' | 'fight' | 'coach';
export const KINDS: Kind[] = ['item', 'power', 'map', 'coach', 'fight', 'buy', 'time'];
/** What comes out unless the person asks for more: only what matters (owner, Dec 28 2026: "Tips importantes only, no cualquier tip cada 1 min"). */
export const MAIN: Kind[] = ['item', 'power'];
/** Where the next purchases go over the game: beside the gold, on the side of the shop. `left` is for whoever has the minimap on the right. */
export type Shelf = 'right' | 'left' | 'off';
export const SHELVES: Shelf[] = ['right', 'left', 'off'];

export interface TipSet { /** Chosen since only the important ones come out by themselves: what was kept before doesn't turn the others on. */ v: 2; on: boolean; /** Kinds they don't want. */ off: Kind[]; /** Only once they changed it. */ shop?: Shelf }
/** The notices about who isn't on the minimap start off, until the person turns them on (owner, Dec 27 2026), and so does everything that isn't in `MAIN`. */
export const TIPS: TipSet = { v: 2, on: true, off: KINDS.filter((k) => !MAIN.includes(k)) };
/** Only what we know, whatever the server or an old version kept. */
export function tidyTips(x: unknown): TipSet { const v = (x && typeof x === 'object' ? x : {}) as { v?: unknown; on?: unknown; off?: unknown; shop?: unknown }; return { v: 2, on: v.on !== false, off: v.v === 2 && Array.isArray(v.off) ? KINDS.filter((k) => (v.off as unknown[]).includes(k)) : TIPS.off, ...(SHELVES.includes(v.shop as Shelf) && v.shop !== 'right' ? { shop: v.shop as Shelf } : {}) }; }
/** Every account (owner, Dec 27 2026: "Hazlo para todo el mundo no solo mi cuenta"). The proof on Windows has no accounts: only its build has them without one. */
export const mayTip = (me: object | null | undefined) => OVER_OPEN || !!me;
