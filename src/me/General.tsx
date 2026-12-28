/** Every ten games: what repeats the most first, then what to fix and what to keep. Counts only, no paragraphs. It stays until the next ten. */
import { View } from 'react-native';
import { heroById, useStore } from '../store';
import { c, Card, day, Head, Section, Tx } from '../ui';
import { Cols, useWide } from '../wide';
import { often, weakest, type Block, type Often } from './general';
import { meText } from './text';

function Top({ x, id, n }: { x?: Often; id: 'bad' | 'good'; n: number }) {
  const { lang } = useStore(), all = meText[lang], w = all.all, wide = useWide(), color = id === 'bad' ? c.bad : c.good;
  return (
    <Card testID={`top-${id}`} style={{ flex: wide ? 1 : undefined, gap: 4, borderLeftWidth: 4, borderLeftColor: color }}>
      <Tx bold color={c.dim}>{id === 'bad' ? w.topBad : w.topGood}</Tx>
      {x ? <><Tx bold size={20}>{all[id][x.k]}</Tx><View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><Head size={38} color={color}>{w.count(x.x, x.of)}</Head><Tx color={c.dim}>{w.games(x.of, n)}</Tx></View>{x.was ? <Tx testID={`was-${id}`} size={14} color={c.dim}>{w.was(...x.was)}</Tx> : null}</> : <Tx>{id === 'bad' ? w.noBad : w.noGood}</Tx>}
    </Card>
  );
}
const Rows = ({ l, id }: { l: Often[]; id: 'bad' | 'good' }) => {
  const { lang } = useStore(), all = meText[lang], w = all.all;
  return <Card style={{ gap: 14 }}>{l.map((x, i) => <View key={x.k} testID={id === 'bad' ? 'fix' : 'keep'} style={{ flexDirection: 'row', gap: 12 }}><Head size={24} color={id === 'bad' ? c.bad : c.good}>{String(i + 1)}</Head><View style={{ flex: 1, gap: 2 }}><Tx bold>{`${all[id][x.k]}: ${w.count(x.x, x.of)}`}</Tx>{id === 'bad' ? <Tx size={15} color={c.dim}>{all.fix[x.k]}</Tx> : null}</View></View>)}</Card>;
};
export function General({ b, before, have }: { b: Block | null; before?: Block; /** Games counted since. */ have: number }) {
  const { t, lang } = useStore(), w = meText[lang].all, wide = useWide(); if (!b) return <Section title={w.title}><Card><Tx testID="general-first">{w.first(have)}</Tx></Card></Section>;
  const bad = often(b, -1, before).slice(0, 3), good = often(b, 1, before).slice(0, 3), weak = weakest(b);
  return (
    <View testID="general" style={{ gap: 20 }}>
      <Section title={w.title} note={w.stays}>
        <View style={{ gap: 4 }}><Tx>{w.span(b.n, day(b.a, lang), day(b.b, lang), b.won)}</Tx><Tx size={14} color={c.dim}>{`${w.base(t.ten.medals[b.medal] ?? '', b.patch)} ${w.next(have)}`}</Tx></View>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: 12 }}><Top x={bad[0]} id="bad" n={b.n} /><Top x={good[0]} id="good" n={b.n} /></View>
      </Section>
      <Cols gap={20}>{bad.length ? <Section title={w.fix(bad.length)}><Rows l={bad} id="bad" /></Section> : null}{good.length ? <Section title={w.keep(good.length)}><Rows l={good} id="good" /></Section> : null}</Cols>
      {b.app[0] || weak ? <View style={{ gap: 6 }}>{b.app[0] ? <Tx testID="general-app">{w.app(...b.app)}</Tx> : null}{weak ? <Tx testID="general-weak" color={c.dim}>{w.weak(heroById.get(weak[0])?.name ?? '', weak[2], weak[1])}</Tx> : null}</View> : null}
    </View>
  );
}
