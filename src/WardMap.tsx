import { ON_MAP } from './look';
import { useState } from 'react';
import { View } from 'react-native';
import { ItemArt, Wrap } from './art';
import { MIN } from './config';
import { useNav } from './nav';
import { fromSpot } from './map/places';
import { places, Row, Split } from './map/parts';
import { RealMap } from './map/RealMap';
import { maps } from './map/text';
import { useStore } from './store';
import type { Spot } from './types';
import { c, Card, Chip, dec, NoData, num, pct, Tx } from './ui';

/** One hero's observers on the real map of the patch. Soft circles are all of them, bigger and stronger where there are more; the numbers are the busiest spots. */
export type Phase = { n: number; spots: Spot[] };
export const phasesOf = (spots: Spot[]): Phase[] => [0, 1, 2].map((ph) => { const s = spots.filter((p) => p[0] === ph); return { n: s.reduce((a, r) => a + r[3], 0), spots: s }; });
const BEST = 8, APART = 6;
export function WardMap({ phases, label, games }: { phases: Phase[]; label: string; /** The games behind the three moments together. Only when their total is known. */ games?: number }) {
  const { t, lang, snap } = useStore(), w = maps[lang], [phase, setPhase] = useState(0), [on, setOn] = useState<number | null>(null);
  const { n, spots } = phases[phase], rows = [...spots].sort((a, b) => b[3] - a[3]).map((s) => ({ at: fromSpot(s[1], s[2]), k: s[3] })), top = rows[0]?.k ?? 1;
  const best = rows.reduce<typeof rows>((l, r) => (l.length < BEST && r.k > 1 && l.every((x) => Math.hypot(x.at[0] - r.at[0], x.at[1] - r.at[1]) >= APART) ? [...l, r] : l), []);
  const names = places(best.map((r) => r.at), lang);
  const all = phases.reduce((a, p) => a + p.n, 0);
  const { go } = useNav(), sum = best.reduce((a, r) => a + r.k, 0);
  return (
    <Split
      top={<View style={{ gap: 10 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{t.phases.map((p, i) => <Chip key={p} label={p} on={i === phase} onPress={() => { setOn(null); setPhase(i); }} />)}</View>{games ? <Tx testID="whole-match" size={14}>{t.cl.ofMatch(t.phases[phase], num(n, lang), num(all, lang), num(games, lang), dec(all / games, lang))}</Tx> : null}</View>}
      map={n < MIN.wards ? <NoData title={t.noData} /> : <RealMap tag={<><ItemArt k="ward_observer" w={26} /><Tx size={13} bold>{w.tag[0]}</Tx></>} label={`${label}, ${t.phases[phase]}`} heat={rows.slice(0, 60).map((r) => [r.at, r.k / top, ON_MAP.mark])} pins={best.map((r, i) => ({ at: r.at, label: String(i + 1), color: ON_MAP.mark, say: `${i + 1}. ${names[i]}` }))} on={on} pick={setOn} />}>
      {n < MIN.wards ? null : (
        <>
          <Tx testID="best-of" bold>{w.best(best.length, num(sum, lang), num(n, lang), pct(sum / n, lang, 0))}</Tx>
          <Card style={{ gap: 2 }}>{best.map((r, i) => <Row key={i} i={i + 1} tone={ON_MAP.mark} title={names[i]} on={on === i} press={() => setOn(on === i ? null : i)} lines={[w.n(num(r.k, lang), r.k === 1, 0)]} />)}</Card>
          <View testID="only-observers" style={{ gap: 6 }}><Tx size={14}>{w.onlyObs}</Tx><Wrap><Chip label={w.openMap} icon={<ItemArt k="ward_sentry" w={26} />} onPress={() => go({ k: 'map', kind: 1 })} /></Wrap></View>
          <Tx size={13} color={c.dim}>{`${t.patch} ${snap.patch.latest}. ${num(n, lang)} ${t.wards}. ${t.wardNote} ${w.credit}`}</Tx>
        </>
      )}
    </Split>
  );
}
