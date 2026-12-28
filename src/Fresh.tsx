/** How old the numbers are: in hours on Home and Heroes, always in sight, and as a warning there and on every guide once they run late or an update fails. */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ageOf, newest, STALE } from './age';
import { scopeText } from './scopeText';
import { useStore } from './store';
import { c, moment, Tx, when } from './ui';

/** Now, in seconds. A page left open gets older too. */
const useNow = () => { const [now, set] = useState(() => Date.now() / 1000); useEffect(() => { const x = setInterval(() => set(Date.now() / 1000), 60_000); return () => clearInterval(x); }, []); return now; };
const since = (last: number, now: number) => Math.max(0, Math.floor((now - last) / 3600));
/** The hours since the newest match that the numbers count, in words. */
export function useHours() { const { snap, t } = useStore(); return t.ct.hours(since(snap.sources.ranked.to, useNow())); }
export function Fresh() {
  const { snap, t, lang } = useStore(), w = scopeText[lang];
  return <Tx testID="fresh" size={14}><Tx size={14} bold>{w.ago(useHours())}</Tx>{` ${w.agoWhen(when(snap.sources.ranked.to, lang), t.ct.clock)}`}</Tx>;
}
/** `edge`: with the margins of a page that has none of its own there. */
/** `side`: on a guide, the moment its header says. Without it, the same one as the line of hours next to it. */
export function OldData({ side, edge }: { side?: 'ranked' | 'pro'; edge?: boolean }) {
  const { snap, status, lang } = useStore(), now = useNow(), /** Days without a professional match do not make the data old: the 7k+ ones say when it is. */ x = ageOf(side ? newest(snap, 'ranked') : snap.sources.ranked.to, snap.generatedAt, status, now), w = scopeText[lang]; if (!x) return null; const last = side ? newest(snap, side) : snap.sources.ranked.to, at = moment(last, lang), h = String(since(last, now));
  return <View testID="data-age" style={{ ...(edge ? { marginHorizontal: 16, marginTop: 6 } : null), borderLeftWidth: 4, borderLeftColor: c.warn, paddingLeft: 10 }}><Tx size={14} bold>{x.failed ? w.failed(at, h) : w.old(at, h, STALE)}</Tx></View>;
}
