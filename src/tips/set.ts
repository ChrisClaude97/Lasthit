/** What each person chooses about the live tips, kept in their account, and who can have them. */
import { OVER_OPEN } from '../config';
import { mayOver, type Plan } from '../subs';

/** The seven kinds the owner asked for (Dec 28 2026), and `map`. `item`: what to buy next against these rivals and for how the match goes. `move`: where to stand, which fight to skip. `farm`: last hits, camps, when to leave the lane. `goal`: tower, Roshan, runes, buyback. `remind`: gold that isn't spent, buyback, no scroll to teleport. `recover`: only when doing badly. `close`: only when doing well. `skill`: this item for that skill, dodge this. `map`: a dangerous rival who isn't on the minimap. */
export type Kind = 'item' | 'move' | 'farm' | 'goal' | 'remind' | 'recover' | 'close' | 'skill' | 'map';
export const KINDS: Kind[] = ['item', 'skill', 'move', 'farm', 'goal', 'remind', 'recover', 'close', 'map'];
/** Everything comes out from the start, 3 to 5 every 10 minutes among all of them, but the notices about who isn't on the minimap: those wait until the person turns them on (owner, Dec 27 2026). */
export const MAIN: Kind[] = KINDS.filter((k) => k !== 'map');
/** The tip goes right above the minimap (owner, Dec 28 2026): on the left, or on the right for whoever plays with it there. And how big it is. */
export type Side = 'left' | 'right';
export type Big = 's' | 'm' | 'l';
export const BIGS: Record<Big, number> = { s: 0.85, m: 1, l: 1.25 };

export interface TipSet { /** The kinds of version 3 are others: of what was kept before, only whether they were on and the map stay. */ v: 3; on: boolean; /** Kinds they don't want. */ off: Kind[]; /** Only once they changed it. */ side?: 'right'; big?: 's' | 'l'; /** How solid it is drawn, in %. */ fade?: 80 | 60; /** Suggestions while heroes are being chosen, and on which side of the screen. */ picks?: false; pickSide?: 'left' }
export const TIPS: TipSet = { v: 3, on: true, off: ['map'] };
/** Only what we know, whatever the server or an old version kept. */
export function tidyTips(x: unknown): TipSet {
  const v = (x && typeof x === 'object' ? x : {}) as { v?: unknown; on?: unknown; off?: unknown; shop?: unknown; side?: unknown; big?: unknown; fade?: unknown; picks?: unknown; pickSide?: unknown }, off = Array.isArray(v.off) ? (v.off as unknown[]) : null;
  return { v: 3, on: v.on !== false, off: v.v === 3 && off ? KINDS.filter((k) => off.includes(k)) : v.v === 2 && off && !off.includes('map') ? [] : TIPS.off, /* The list of purchases on the left was for whoever has the minimap on the right. */ ...(v.side === 'right' || (v.side === undefined && v.shop === 'left') ? { side: 'right' as const } : {}), ...(v.big === 's' || v.big === 'l' ? { big: v.big } : {}), ...(v.fade === 80 || v.fade === 60 ? { fade: v.fade } : {}), ...(v.picks === false ? { picks: false as const } : {}), ...(v.pickSide === 'left' ? { pickSide: 'left' as const } : {}) };
}
/** Every account (owner, Dec 27 2026: "Hazlo para todo el mundo no solo mi cuenta"). The proof on Windows has no accounts: only its build has them without one. */
export const mayTip = (me: object | null | undefined, plan?: Plan) => OVER_OPEN || (!!me && mayOver(plan, Date.now()));
