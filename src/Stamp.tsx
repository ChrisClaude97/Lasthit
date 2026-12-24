import { useStore } from './store';
import { c, day, moment, num, Tx } from './ui';

/** The moment the numbers were made, on this phone's clock. The same words everywhere, so two pages with the same cut can be told from two days. */
export const useCut = () => { const { t, lang, snap } = useStore(); return t.ct.cut(moment(snap.generatedAt, lang)); };
/** The house rule: every block of numbers says its patch and how many games it counts. This is the line for ranked games; pro games have `sample()`. `n`: only when the block counts fewer than all of them, with `of` saying which ones. */
export function useStamp() {
  const { t, lang, snap, late } = useStore(), cut = useCut(), r = snap.sources.ranked;
  return (n?: number, of?: string) => `${t.stamp(snap.patch.latest, num(n ?? r.matches, lang), `${of ? ` ${of}` : ''}${of && n !== undefined ? '' : t.stampDays(day(r.from, lang), day(r.to, lang))}`)}${late ? `, ${t.maybe}` : ''}.${of && n !== undefined ? '' : ` ${cut}.`}`;
}
export const Stamp = ({ n, of }: { n?: number; of?: string }) => {
  // One piece of text. In two pieces, what reads the page out loud or copies it can lose the space between them.
  return <Tx testID="stamp" size={13} color={c.dim}>{useStamp()(n, of)}</Tx>;
};
