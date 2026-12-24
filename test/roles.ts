import { rolesIn, viewOf, type Side } from '../src/pick';
import type { HeroView, Snapshot } from '../src/types';

/** Every page a hero has: each position it is really played in, in matches of 7,000 MMR or more and in pro ones. */
export const roleBlocks = (snap: Snapshot, id: number): { side: Side; pos: number; d: HeroView }[] => (['ranked', 'pro'] as const).flatMap((side) => rolesIn(snap, id, side).map((r) => ({ side, pos: r.pos, d: viewOf(snap, id, side, r.pos)! })));
