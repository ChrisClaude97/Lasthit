import { useMemo } from 'react';
import { View } from 'react-native';
import { tagged } from './pick';
import { useStore } from './store';
import { c, day, moment, num, Tx } from './ui';

/** When the newest match in the numbers was played, on this phone's clock. It is what says how fresh they are: the sums are made hours later, and that hour would make them look newer than they are. */
/** `read`: the newest one read whole. It is older than the newest with a result, and it says so: two dates called the same read like a mistake. */
export const useLast = (read = false) => {
  const { t, lang, snap } = useStore(), all = t.ct.last(moment(snap.sources.ranked.to, lang)), whole = snap.sources.parsed; return read && whole && whole.to < snap.sources.ranked.to ? t.ex.last(moment(whole.to, lang), moment(snap.sources.ranked.to, lang)) : all;
};
/** The house rule: every block of numbers says its patch and how many games it counts. This is the line for ranked games; pro games have `sample()`. `n`: only when the block counts fewer than all of them, with `of` saying which ones. */
/** `read`: the block counts only the matches read whole, the ones that say who played where. */
export function useStamp(read = false) {
  const { t, lang, snap, late } = useStore(), last = useLast(read), r = (read && snap.sources.parsed) || snap.sources.ranked;
  return (n?: number, of?: string) => `${t.stamp(snap.patch.latest, num(n ?? r.matches, lang), `${of ? ` ${of}` : ''}${of && n !== undefined ? '' : t.stampDays(day(r.from, lang), day(r.to, lang))}`)}${late ? `, ${t.maybe}` : ''}.${of && n !== undefined ? '' : ` ${last}.`}`;
}
export const Stamp = ({ n, of, read = false }: { n?: number; of?: string; read?: boolean }) => {
  const { t } = useStore();
  // One piece of text. In two pieces, what reads the page out loud or copies it can lose the space between them.
  return <Tx testID="stamp" size={13} color={c.dim}>{useStamp(read)(n, of ?? (read ? t.ct.whole : undefined))}</Tx>;
};
/** Under a list of one position: the games of that position. The matches read whole are of everybody, so on their own they would say more than what the list counts. */
/** `list`: under the whole list of heroes, which has only the ones often played there. Then it also says how many of those games are theirs and whose are the rest. */
export function RoleStamp({ pos, list = false }: { pos: number; list?: boolean }) {
  const { t, lang, snap } = useStore(), x = useMemo(() => tagged(snap, pos), [snap, pos]), n = (v: number) => num(v, lang), p = t.posName[pos];
  return (
    <View style={{ gap: 2 }}><Stamp read /><Tx testID="role-stamp" size={13} color={c.dim}>{t.au.role(p, n(x.all), n((snap.sources.parsed ?? snap.sources.ranked).matches))}</Tx>
      {list && x.heroes ? <Tx testID="role-tagged" size={13}>{t.au.tagged(x.heroes, p, n(x.theirs), n(x.all), n(x.all - x.theirs), x.others)}</Tx> : null}</View>
  );
}
