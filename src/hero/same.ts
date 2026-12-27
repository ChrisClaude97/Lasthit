import { useMemo } from 'react';
import { sameItems, sameOrder } from '../build';
import type { Side } from '../pick';
import { items, purposes, useStore } from '../store';
import type { Hero } from '../types';
import { num } from '../ui';

/** One line when another position buys exactly the same, with the games of each one. */
export function useSameItems(hero: Hero, side: Side, pos: number | undefined, all: number): string | null {
  const { snap, t, lang } = useStore(), l = useMemo(() => (pos ? sameItems(snap, hero.id, side, pos, items, purposes) : []), [snap, hero, side, pos]); if (!l.length || !pos) return null;
  return t.ro.sameItems(t.posName[pos], num(all, lang), l.map((o) => t.ro.sameItemsEnd(t.posName[o.pos], num(o.n, lang))).join(', '));
}
export function useSameOrder(hero: Hero, side: Side, pos: number): string | null {
  const { snap, t, lang } = useStore(), x = useMemo(() => sameOrder(snap, hero.id, side, pos), [snap, hero, side, pos]); if (!x) return null;
  return t.ro.same(t.posName[pos], num(x.mine.n, lang), num(x.mine.tot, lang), x.others.map((o) => t.ro.sameEnd(t.posName[o.pos], num(o.n, lang), num(o.tot, lang))).join(', '));
}
