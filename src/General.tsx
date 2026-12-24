import { MIN } from './config';
import { total } from './stats';
import { useStore } from './store';
import { c, num, pct, Tx } from './ui';

/** The hero's win rate in all its games, in any position, and it says so: a build of one position has far fewer. It goes beside every number that is about one enemy or ally, so nobody takes one for the other. */
export function General({ id, size = 13 }: { id: number; size?: number }) {
  const { snap, t, lang } = useStore(), x = total(snap.heroes[id]?.br);
  return x[0] < MIN.bracket ? null : <Tx testID="general" size={size} color={c.dim}>{t.ro.draft.general(pct(x[1] / x[0], lang), num(x[0], lang))}</Tx>;
}
