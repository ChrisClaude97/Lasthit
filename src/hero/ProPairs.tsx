/** On Pro, the rivals and allies still come from 7k+ games: the professionals have too few of each pairing. It says so before the first name, with both numbers. */
import { MIN } from '../config';
import { met, total } from '../stats';
import { stepText } from '../stepText';
import { heroes } from '../store';
import type { Hero } from '../types';
import { c, Card, num, Tx } from '../ui';
import { useHero } from './shared';

export function ProPairs({ hero }: { hero: Hero }) {
  const { side, b, d, snap, lang } = useHero(hero); if (side !== 'pro') return null;
  const most = heroes.reduce((a, h) => Math.max(a, h.id === hero.id ? 0 : met(snap, hero.id, h.id, 'vs')), 0);
  return <Card testID="pro-pairs" style={{ borderLeftWidth: 4, borderLeftColor: c.fresh }}><Tx>{stepText[lang].proPairs(hero.name, num(b.all, lang), num(total(d?.br)[0], lang), num(MIN.matchup, lang), num(most, lang))}</Tx></Card>;
}
