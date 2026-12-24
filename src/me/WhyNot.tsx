import { useStore } from '../store';
import { Tx } from '../ui';
import { LEAST, whyNot } from './games';
import type { useGames } from './use';

/** Why there is no summary yet, with the exact number when it is a matter of games. */
export default function WhyNot({ g }: { g: ReturnType<typeof useGames> }) {
  const { t, snap } = useStore(), w = t.ten.acc, st = g.state, why = whyNot(st, g.busy);
  return <><Tx bold size={18} testID="why-not">{why === 'none' ? w.none : why === 'few' ? w.short : w.first}</Tx><Tx testID={why === 'few' ? 'few-games' : undefined}>{why === 'none' ? w.noneText : why === 'few' ? w.few(st!.have, LEAST, snap.patch.latest) : g.fail ? w[g.fail] : why === 'wait' ? w.wait(st!.wait) : w.reading}</Tx></>;
}
