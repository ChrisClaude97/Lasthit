/** What the hero leaves the fountain with: one whole purchase that fits in the gold everybody starts with, how common it is and when it makes sense to copy it. */
import { View } from 'react-native';
import { ItemArt } from '../art';
import { MIN, START_GOLD } from '../config';
import { names } from '../notify';
import { startText } from '../startText';
import { laneOf, USUAL, vsRest, type Plan } from '../stats';
import { stepText } from '../stepText';
import { useStore } from '../store';
import type { Hero, Left, Opening } from '../types';
import { c, Card, Head, num, pct, Section, Tx } from '../ui';
import { useHero } from './shared';

/** 0:08. Seconds after the horn. */
const second = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/** Where the purchase comes from, in one line with its count. */
export function useFrom() { const { lang } = useStore(), w = stepText[lang], n = (v: number) => num(v, lang); return (o: Plan['opens']) => (o.how === 'fit' ? w.fit : o.over ? w.near(n(o.same), n(o.n), o.same === 1) : w[o.how](n(o.same), n(o.n), o.same === 1)); }
/** What it costs out of the gold there is. */
export const Gold = ({ gold, size = 20 }: { gold: number; size?: number }) => { const { lang } = useStore(); return <Head testID="start-gold" size={size} color={c.hot}>{stepText[lang].gold(num(gold, lang), num(START_GOLD, lang))}</Head>; };
/** How many of every hundred leave with exactly this. Under half, it is one of many and the page says so before anybody copies it. */
export function Share({ same, n, brief, each }: { same: number; n: number; brief?: boolean; /** The purchase is what is repeated item by item, not one that many copy whole. */ each?: boolean }) {
  const { lang } = useStore(), w = startText[lang], of = Math.max(1, Math.round((100 * same) / n)), minor = same / n < USUAL;
  if (each) return <View testID="start-share" style={{ flexDirection: 'row' }}><View style={{ borderRadius: 8, borderWidth: 1, borderColor: c.all, paddingHorizontal: 9, paddingVertical: 3, flexShrink: 1 }}><Tx size={14} bold color={c.all}>{w.each}</Tx></View></View>;
  return (
    <View testID="start-share" style={{ gap: 2 }}>
      <View style={{ flexDirection: 'row' }}><View style={{ borderRadius: 8, borderWidth: 1, borderColor: minor ? c.all : c.good, paddingHorizontal: 9, paddingVertical: 3 }}><Tx size={14} bold color={minor ? c.all : c.good}>{(minor ? w.minor : w.usual)(num(of, lang))}</Tx></View></View>
      {minor && !brief ? <Tx size={13} color={c.dim}>{w.minorNote(num(100 - of, lang))}</Tx> : null}
    </View>
  );
}
/** The items, each one with how many. */
export function Bag({ hero, l, w = 46, share }: { hero: Hero; l: { k: string; q: number; share?: number }[]; w?: number; /** How many leave with each one, under it. */ share?: boolean }) {
  const { iname, lang } = useHero(hero); return (
    <View testID="start-bag" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 10 }}>{l.map((e) => (
      <View key={e.k} testID="start-item" accessible accessibilityLabel={`${iname(e.k)}${e.q > 1 ? ` x${e.q}` : ''}`} style={{ width: w + 26, alignItems: 'center', gap: 2 }}>
        <ItemArt k={e.k} w={w} name={iname(e.k)} /><Tx size={13} style={{ textAlign: 'center' }}>{iname(e.k)}</Tx>{e.q > 1 ? <Tx bold size={15}>{`x${e.q}`}</Tx> : null}{share && e.share ? <Tx testID="start-each" bold size={15}>{pct(e.share, lang, 0)}</Tx> : null}
      </View>))}</View>);
}
/** When and why to leave with this: the Tango, what comes next, who is in front and how it does. Everything counted from the games that left with it. `brief`: in short lines, and the lane only when it matters. */
/** In the summary: whether that start carries its own Tango and, if not, what they do about it. The same count as in Items. */
export function TangoLine({ opens, has }: { opens: { is?: Left; same: number }; has: boolean }) {
  const { lang } = useStore(), w = startText[lang], q = w.short, v = (x: number) => num(x, lang), is = opens.is; if (!is) return null; const drink = is.then.find((x) => x[0] === 'tango');
  return <Tx testID="glance-tango" size={14}>{`${w.tango}: ${has ? q.own : [drink ? q.later(v(drink[1]), v(opens.same), second(drink[2])) : q.bare, ...(is.mate ? [q.mate(v(is.mate), v(opens.same))] : [])].join(' ')}`}</Tx>;
}
export function Why({ hero, l, same, n, won, is, brief }: { hero: Hero; l: { k: string }[]; same: number; /** All the games that say their whole purchase, and their wins. */ n: number; won: number; is: Left; brief?: boolean }) {
  const { lang, iname } = useHero(hero), w = startText[lang], v = (x: number) => num(x, lang), p = (x: number) => pct(x, lang, 0), has = l.some((e) => e.k === 'tango'), drink = is.then.find((x) => x[0] === 'tango'), next = is.then.filter((x) => x[0] !== 'tango'), kind = laneOf(is.lane), told = is.lane.flatMap(([a, b], i) => (a >= MIN.against ? [w.foe(w.kinds[i], p(b / a), v(b), v(a))] : [])), x = vsRest(same, is.w, n, won);
  const next3 = names([...next].sort((a, b) => a[2] - b[2]).map(([k, m, at]) => w.one(iname(k), second(at), v(m), v(same))), lang, 9), verdict = same < MIN.item ? w.few(v(same), MIN.item) : `${w.won(p(x.wr), v(same), p(x.rest))} ${!x.solid ? w.same : (x.lift > 0 ? w.better : w.worse)(v(same))}`, q = w.short;
  // The ones below the first: the same facts, each in one line.
  if (brief) return <View testID="start-why" style={{ gap: 3 }}>{[`${w.tango}: ${has ? q.own : [drink ? q.later(v(drink[1]), v(same), second(drink[2])) : q.bare, ...(is.mate ? [q.mate(v(is.mate), v(same))] : [])].join(' ')}`, ...(next3 ? [`${w.next}: ${next3}.`] : []), ...(kind ? [`${w.lane}: ${(kind.more ? w.more : w.less)(w.kinds[kind.at])}`] : []), `${w.wins}: ${verdict}`].map((l) => <Tx key={l} size={14}>{l}</Tx>)}</View>;
  const rows: [string, string, string[]][] = [
    ['tango', w.tango, has ? [w.own] : [drink ? w.later(v(drink[1]), v(same), second(drink[2])) : w.bare, ...(is.mate ? [w.mate(v(is.mate), v(same))] : [])]],
    ['next', w.next, [next.length ? w.then(next3) : w.nothing]],
    ['lane', w.lane, told.length > 1 ? [w.foes(told.join('; ')), kind ? (kind.more ? w.more : w.less)(w.kinds[kind.at]) : w.luck] : [w.noLane(MIN.against)]],
    ['wins', w.wins, [verdict]],
  ];
  return (
    <View testID="start-why" style={{ gap: 9 }}>
      <Tx bold color={c.hot}>{w.when}</Tx>
      {rows.map(([id, title, text]) => <View key={id} testID={`start-${id}`} style={{ gap: 1 }}><Tx bold size={15}>{title}</Tx><Tx size={14} color={c.dim}>{text.join(' ')}</Tx></View>)}
    </View>
  );
}
/** Another one is repeated more and isn't the one shown first: why. */
export const Over = ({ o }: { o: Pick<Opening, 'over' | 'n' | 'won'> }) => { const { lang } = useStore(); if (!o.over || o.won === undefined) return null; const [n, k] = o.over, x = vsRest(n, k, o.n, o.won); return <Tx testID="start-over" size={14}>{startText[lang].over(num(n, lang), pct(x.wr, lang, 0), pct(x.rest, lang, 0))}</Tx>; };
export default function Start({ hero, plan }: { hero: Hero; plan: Plan }) {
  const { t, lang, iname, sample } = useHero(hero), w = stepText[lang], q = startText[lang], from = useFrom(), o = plan.opens, n = (v: number) => num(v, lang);
  return (
    <Section title={t.itemsStart}>
      <Card testID="start" style={{ gap: 12 }}>
        <Gold gold={o.gold} />
        <Bag hero={hero} l={plan.start} share={o.how === 'like'} />
        {o.how !== 'fit' ? <Share same={o.same} n={o.n} each={o.how === 'like'} /> : null}
        <View style={{ gap: 4 }}><Tx size={14} color={c.dim}>{from(o)}</Tx><Over o={o} /></View>
        {o.how === 'top' && o.is && o.won !== undefined ? <Why hero={hero} l={plan.start} same={o.same} n={o.n} won={o.won} is={o.is} /> : null}
        {o.n ? <View testID="start-from" style={{ gap: 2, borderLeftWidth: 3, borderLeftColor: c.line, paddingLeft: 10 }}><Tx bold size={14}>{q.from}</Tx><Tx size={14} color={c.dim}>{o.n < plan.n ? `${q.since(n(o.n), n(plan.n))}${plan.instead.length ? ` ${q.singles(n(plan.n))}` : ''}` : q.whole(n(o.n))}</Tx></View> : null}
        {plan.instead.length ? <View testID="instead" style={{ gap: 8, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>
          <Tx bold>{w.instead}</Tx><Tx size={13} color={c.dim}>{w.insteadNote(num(START_GOLD, lang))}</Tx>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 10 }}>{plan.instead.map((e) => <View key={e.k} accessible accessibilityLabel={`${iname(e.k)}, ${pct(e.share, lang, 0)}`} style={{ width: 72, alignItems: 'center', gap: 2 }}><ItemArt k={e.k} w={40} name={iname(e.k)} /><Tx size={13} style={{ textAlign: 'center' }}>{iname(e.k)}</Tx><Tx bold size={14}>{pct(e.share, lang, 0)}</Tx></View>)}</View>
          <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
        </View> : null}
      </Card>
    </Section>
  );
}
