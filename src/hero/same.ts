import { useMemo } from 'react';
import { sameOrder } from '../build';
import type { Side } from '../pick';
import { useStore } from '../store';
import type { Hero } from '../types';
import { num } from '../ui';

export function useSameOrder(hero: Hero, side: Side, pos: number): string | null {
  const { snap, t, lang } = useStore(), x = useMemo(() => sameOrder(snap, hero.id, side, pos), [snap, hero, side, pos]); if (!x) return null;
  return t.ro.same(t.posName[pos], num(x.mine.n, lang), num(x.mine.tot, lang), x.others.map((o) => t.ro.sameEnd(t.posName[o.pos], num(o.n, lang), num(o.tot, lang))).join(', '));
}
