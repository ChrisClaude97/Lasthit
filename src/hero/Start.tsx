/** What the hero leaves the fountain with: one whole purchase that fits in the gold everybody starts with, how many of each and what it costs. */
import { View } from 'react-native';
import { ItemArt } from '../art';
import { START_GOLD } from '../config';
import type { Plan } from '../stats';
import { stepText } from '../stepText';
import { useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, Head, num, pct, Section, Tx } from '../ui';
import { useHero } from './shared';

/** Where the purchase comes from, in one line with its count. */
export function useFrom() { const { lang } = useStore(), w = stepText[lang], n = (v: number) => num(v, lang); return (o: Plan['opens']) => (o.how === 'fit' ? w.fit : w[o.how](n(o.same), n(o.n), o.same === 1)); }
/** What it costs out of the gold there is. */
export const Gold = ({ gold, size = 20 }: { gold: number; size?: number }) => { const { lang } = useStore(); return <Head testID="start-gold" size={size} color={c.hot}>{stepText[lang].gold(num(gold, lang), num(START_GOLD, lang))}</Head>; };
/** The items, each one with how many. */
export function Bag({ hero, l, w = 46 }: { hero: Hero; l: { k: string; q: number }[]; w?: number }) {
  const { iname } = useHero(hero); return (
    <View testID="start-bag" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 10 }}>{l.map((e) => (
      <View key={e.k} testID="start-item" accessible accessibilityLabel={`${iname(e.k)}${e.q > 1 ? ` x${e.q}` : ''}`} style={{ width: w + 26, alignItems: 'center', gap: 2 }}>
        <ItemArt k={e.k} w={w} name={iname(e.k)} /><Tx size={13} style={{ textAlign: 'center' }}>{iname(e.k)}</Tx>{e.q > 1 ? <Tx bold size={15}>{`x${e.q}`}</Tx> : null}
      </View>))}</View>);
}
export default function Start({ hero, plan }: { hero: Hero; plan: Plan }) {
  const { t, lang, iname, sample } = useHero(hero), w = stepText[lang], from = useFrom();
  return (
    <Section title={t.itemsStart}>
      <Card testID="start" style={{ gap: 12 }}>
        <Gold gold={plan.opens.gold} />
        <Bag hero={hero} l={plan.start} />
        <Tx size={14} color={c.dim}>{from(plan.opens)}</Tx>
        {plan.instead.length ? <View testID="instead" style={{ gap: 8, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>
          <Tx bold>{w.instead}</Tx><Tx size={13} color={c.dim}>{w.insteadNote(num(START_GOLD, lang))}</Tx>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 10 }}>{plan.instead.map((e) => <View key={e.k} accessible accessibilityLabel={`${iname(e.k)}, ${pct(e.share, lang, 0)}`} style={{ width: 72, alignItems: 'center', gap: 2 }}><ItemArt k={e.k} w={40} name={iname(e.k)} /><Tx size={13} style={{ textAlign: 'center' }}>{iname(e.k)}</Tx><Tx bold size={14}>{pct(e.share, lang, 0)}</Tx></View>)}</View>
          <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
        </View> : null}
      </Card>
    </Section>
  );
}
