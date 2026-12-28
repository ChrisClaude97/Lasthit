/** What each person chooses about the live tips, kept in their account, and who has them for now. */
import { OVER_OPEN } from '../config';
import { KINDS, type Kind } from './base';

export interface TipSet { on: boolean; /** Kinds they don't want. */ off: Kind[] }
/** The notices about who isn't on the minimap start off, until the person turns them on (owner, Dec 27 2026). */
export const TIPS: TipSet = { on: true, off: ['map'] };
/** Only what we know, whatever the server or an old version kept. */
export function tidyTips(x: unknown): TipSet { const v = (x && typeof x === 'object' ? x : {}) as { on?: unknown; off?: unknown }; return { on: v.on !== false, off: Array.isArray(v.off) ? KINDS.filter((k) => (v.off as unknown[]).includes(k)) : TIPS.off }; }
/** Only the owner's account until their own real match goes well (owner, Dec 27 2026). The proof on Windows has no accounts: only its build has them without one. */
export const mayTip = (me: { owner?: boolean } | null | undefined) => OVER_OPEN || me?.owner === true;
