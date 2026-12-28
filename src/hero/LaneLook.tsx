/** The lane in one look: won, even and lost at minute 10, how it does on each side of the map and by the moment of its pick. */
import { View } from 'react-native';
import { MIN } from '../config';
import { deepText } from '../deepText';
import { EVEN } from '../stats';
import { useStore } from '../store';
import type { Hero, Tally } from '../types';
import { WrKey } from '../WrKey';
import { c, Card, Head, NoData, num, pct, Section, Tx, wrColor } from '../ui';
import { WithDeep } from './deepData';
import { useHero } from './shared';

const useWord = () => { const { lang } = useStore(); return { lang, d: deepText[lang] }; };
function Rate({ label, t: [n, w], min = MIN.item }: { label: string; t: Tally; min?: number }) {
  const { lang, d } = useWord(), wr = n ? w / n : 0, ok = n >= min;
  return (
    <View style={{ flex: 1, minWidth: 88, gap: 2 }}>
      <Tx size={14} color={c.dim}>{label}</Tx>
      {ok ? <><Head size={28} color={wrColor(wr)}>{pct(wr, lang)}</Head><Tx size={13} color={c.dim}>{d.games(num(n, lang))}</Tx></> : <Tx size={13} color={c.dim}>{d.low(num(n, lang), min)}</Tx>}
    </View>
  );
}
export function LaneLook({ hero }: { hero: Hero }) {
  const { lang, few, t, b, side } = useHero(hero), w = deepText[lang], n = (v: number) => num(v, lang);
  return (
    <WithDeep hero={hero}>{(x) => {
      if (!x) return <NoData title={t.noData} why={few(MIN.role)} />;
      const l = x.lane && x.lane[0] >= MIN.lane ? x.lane : null, parts = l ? [l[1], l[2], l[0] - l[1] - l[2]] : [], tone = [c.good, c.even, c.bad], picked = x.pick.reduce((a, p) => a + p[0], 0);
      return (
        <View testID="lane-look" style={{ gap: 14 }}>
          <Section title={w.bar}>
            {l ? <Card style={{ gap: 10 }}>
              <View aria-hidden style={{ flexDirection: 'row', height: 22, borderRadius: 11, overflow: 'hidden', gap: 2 }}>{parts.map((v, i) => (v ? <View key={i} style={{ flex: v, backgroundColor: tone[i] }} /> : null))}</View>
              <View style={{ flexDirection: 'row', gap: 10 }}>{parts.map((v, i) => <View key={i} testID={`lane-${i}`} style={{ flex: 1 }}><Tx size={14} color={c.dim}>{w.states[i]}</Tx><Head size={28} color={tone[i]}>{pct(v / l[0], lang)}</Head><Tx size={13} color={c.dim}>{w.games(n(v))}</Tx></View>)}</View>
              <Tx size={13} color={c.dim}>{w.barNote(n(l[0]), n(EVEN))}</Tx>
            </Card> : <NoData title={t.noData} why={w.low(n(x.lane?.[0] ?? 0), MIN.lane)} />}
          </Section>
          <Section title={w.side}><Card testID="by-side" style={{ flexDirection: 'row', gap: 12 }}><Rate label="Radiant" t={x.side[0]} /><Rate label="Dire" t={x.side[1]} /></Card></Section>
          <Section title={w.pick}><Card testID="by-pick" style={{ gap: 10 }}><View style={{ flexDirection: 'row', gap: 12 }}>{x.pick.map((p, i) => <Rate key={i} label={w.turn[i]} t={p} />)}</View><Tx size={13} color={c.dim}>{`${w.pickNote(n(picked), n(b.n))} ${w.pickHow[side]}`}</Tx><WrKey /></Card></Section>
        </View>
      );
    }}</WithDeep>
  );
}
