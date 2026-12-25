import { useMemo } from 'react';
import { View } from 'react-native';
import { wonAt } from './pick';
import { useStore } from './store';
import { c, day, moment, num, Tx } from './ui';

/** The moment the numbers were made, on this phone's clock. The same words everywhere, so two pages with the same cut can be told from two days. */
export const useCut = () => { const { t, lang, snap } = useStore(); return t.ct.cut(moment(snap.generatedAt, lang)); };
/** The house rule: every block of numbers says its patch and how many games it counts. This is the line for ranked games; pro games have `sample()`. `n`: only when the block counts fewer than all of them, with `of` saying which ones. */
/** `read`: the block counts only the matches read whole, the ones that say who played where. */
export function useStamp(read = false) {
  const { t, lang, snap, late } = useStore(), cut = useCut(), r = (read && snap.sources.parsed) || snap.sources.ranked;
  return (n?: number, of?: string) => `${t.stamp(snap.patch.latest, num(n ?? r.matches, lang), `${of ? ` ${of}` : ''}${of && n !== undefined ? '' : t.stampDays(day(r.from, lang), day(r.to, lang))}`)}${late ? `, ${t.maybe}` : ''}.${of && n !== undefined ? '' : ` ${cut}.`}`;
}
export const Stamp = ({ n, of, read = false }: { n?: number; of?: string; read?: boolean }) => {
  const { t } = useStore();
  // One piece of text. In two pieces, what reads the page out loud or copies it can lose the space between them.
  return <Tx testID="stamp" size={13} color={c.dim}>{useStamp(read)(n, of ?? (read ? t.ct.whole : undefined))}</Tx>;
};
/** Under a list of one position: the games of that position. The matches read whole are of everybody, so on their own they would say more than what the list counts. */
export function RoleStamp({ pos }: { pos: number }) {
  const { t, lang, snap } = useStore(), plays = useMemo(() => Object.keys(snap.heroes).reduce((a, id) => a + (wonAt(snap, Number(id), pos)?.[0] ?? 0), 0), [snap, pos]);
  return <View style={{ gap: 2 }}><Stamp read /><Tx testID="role-stamp" size={13} color={c.dim}>{t.au.role(t.posName[pos], num(plays, lang), num((snap.sources.parsed ?? snap.sources.ranked).matches, lang))}</Tx></View>;
}
