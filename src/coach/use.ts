import { useEffect, useMemo } from 'react';
import { useSeats } from '../draft/Plan';
import { tiersOf } from '../neutral';
import { mainRole, opens, rolesIn } from '../pick';
import { heroById, items, purposes, useStore } from '../store';
import { planOf, type Plan } from './coach';

/** The hero of this match with its position, its numbers and what these ten heroes change. Worked out again only when one of them changes. Null until every number is here: with only the first part it would say that there is nothing to do. */
export function usePlan(): Plan | null {
  const { snap, me, pos, rival, full, needAll, notes } = useStore(), { us, them } = useSeats(), hero = me ? heroById.get(me) : undefined;
  useEffect(() => { if (hero && !full) needAll(); }, [hero, full, needAll]);
  return useMemo(() => {
    if (!hero || !full) return null; const side = opens(snap, hero.id);
    // The chosen position if the hero is really played there, or the one it is played in most: like the rest of the panel.
    return planOf({ snap, hero, pos: rolesIn(snap, hero.id, side).some((r) => r.pos === pos) ? pos : mainRole(snap, hero.id, side), us, them, rival, heroes: heroById, items, purposes, tiers: tiersOf(notes) });
  }, [snap, hero, pos, us, them, rival, full, notes]);
}
