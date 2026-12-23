import { useStore } from './store';
import { c, day, num, Tx } from './ui';

/** The house rule: every block of numbers says its patch and how many games it counts. This is the line for ranked games; pro games have `sample()`. `n`: only when the block counts fewer than all of them, with `of` saying which ones. */
export function useStamp() {
  const { t, lang, snap, late } = useStore(), r = snap.sources.ranked;
  return (n?: number, of?: string) => `${t.stamp(snap.patch.id, num(n ?? r.matches, lang), `${of ? ` ${of}` : ''}${of && n !== undefined ? '' : t.stampDays(day(r.from, lang), day(r.to, lang))}`)}${late ? `, ${t.maybe}` : ''}.`;
}
export const Stamp = ({ n, of }: { n?: number; of?: string }) => {
  const say = useStamp()(n, of), at = say.indexOf('. ') + 1;
  return <Tx testID="stamp" size={13} color={c.dim}><Tx size={13} bold>{say.slice(0, at)}</Tx>{say.slice(at)}</Tx>;
};
