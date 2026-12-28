/** How much more a hero wins with each item than without it, what it carries at the end by how long the match lasts, its starting sets and its build with minutes. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt } from '../art';
import { MIN } from '../config';
import { lifts, startOf, type DeepRole, type LiftBy } from '../deep';
import { deepText } from '../deepText';
import { startText } from '../startText';
import { Share, Why } from './Start';
import { scopeText } from '../scopeText';
import { stepText } from '../stepText';
import { items } from '../store';
import { names } from '../notify';
import type { Hero } from '../types';
import { c, Card, Chip, clock, Head, NoData, num, pct, pts, Row, s, Section, Tx } from '../ui';
import { WithDeep } from './deepData';
import { useHero } from './shared';

/** Games of an item to be in the list from the start: with a hundred, five points can still be luck, and with thirty, ten. A position with few games starts lower, or it would be empty. */
const FIRST = 8, LOW = 30, OURS = 100, MANY = 400, MINS = [LOW, 50, OURS, 300];
function LiftList({ hero, x }: { hero: Hero; x: DeepRole }) {
  const { lang, iname, t, b } = useHero(hero), w = deepText[lang], q = scopeText[lang], named = useMemo(() => new Set([...(b.plan?.main ?? []), ...(b.plan?.early ?? []), ...(b.plan?.core ?? []), ...(b.plan?.tail ?? []).filter((e) => e.plan)].map((e) => e.k)), [b.plan]), [by, setBy] = useState<LiftBy>('n'), ours = x.lift.of[0] >= MANY ? OURS : LOW, [min, setMin] = useState<number>(ours), [all, setAll] = useState(false), n = (v: number) => num(v, lang);
  const { rows, always, few, parts } = lifts(x.lift, min, by, items, named), [N, W] = x.lift.of, list = all ? rows : rows.slice(0, FIRST);
  return (
    <>
      <Row>{(['n', 'wr', 'lift'] as const).map((k) => <Chip key={k} label={q.orders[k]} on={by === k} onPress={() => setBy(k)} />)}</Row>
      <View style={{ gap: 6 }}><Tx size={14} bold color={c.dim}>{w.min(ours)}</Tx><Row>{MINS.map((m) => <Chip key={m} label={String(m)} on={min === m} onPress={() => setMin(m)} />)}</Row><Tx testID="lift-min" size={13} color={c.dim}>{w.minWhy(MIN.matchup)}</Tx></View>
      {by === 'n' ? null : <Tx testID="lift-beware" size={14} bold color={c.warn}>{q.beware}</Tx>}
      {list.length ? <Card testID="lift" style={{ gap: 16 }}>
        {list.map((r) => (
          <View key={r.k} testID="lift-row" style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <ItemArt k={r.k} w={52} />
            <View style={{ flex: 1, gap: 1 }}>
              <Tx bold>{iname(r.k)}</Tx>
              <Tx size={13}>{`${w.withIt(pct(r.wr, lang), n(r.n))}, ${w.without(pct(r.without, lang), n(N - r.n))}`}</Tx>
              <Tx size={13} color={c.dim}>{w.buys(pct(r.share, lang, 0), n(r.n), n(N))}</Tx>
            </View>
            {by !== 'lift' ? <View style={{ alignItems: 'flex-end' }}><Head size={26}>{pct(by === 'n' ? r.share : r.wr, lang, by === 'n' ? 0 : 1)}</Head><Tx size={13} color={c.dim}>{by === 'n' ? q.bought : q.wins('').trim()}</Tx><Tx size={14} bold>{by === 'n' ? q.wins(pct(r.wr, lang)) : ''}</Tx></View> : <View style={{ alignItems: 'flex-end' }}><Head size={26} color={!r.solid ? c.ink : r.lift > 0 ? c.good : c.bad}>{pts(r.lift, lang)}</Head><Tx size={13} color={c.dim}>{t.au.plus(pts(r.off, lang).slice(1))}</Tx><Tx size={13} color={c.warn}>{r.solid ? q.notWhy : w.luck}</Tx></View>}
          </View>
        ))}
        {rows.length > FIRST ? <Pressable testID="lift-more" accessibilityRole="button" aria-expanded={all} onPress={() => setAll(!all)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={14} bold color={c.hot}>{all ? t.pv.list.less : t.pv.list.more(rows.length - FIRST)}</Tx></Pressable> : null}
      </Card> : <NoData title={t.noData} why={w.noLift(min)} />}
      {always.length ? <Tx testID="lift-always" size={13} color={c.dim}>{w.always(names(always.map(iname), lang, 9), min)}</Tx> : null}
      {parts.length ? <Tx testID="lift-parts" size={13} color={c.dim}>{w.parts(parts.map(([k, to]) => w.part(iname(k), iname(to))).join(', '))}</Tx> : null}
      {few ? <Tx size={13} color={c.dim}>{w.few(few, min)}</Tx> : null}
      <Tx testID="lift-bias" size={13} color={c.dim}>{w.bias}</Tx>
    </>
  );
}
export function Lift({ hero }: { hero: Hero }) {
  const { lang, few, t } = useHero(hero), w = deepText[lang];
  return <Section title={scopeText[lang].list} note={scopeText[lang].listNote}><WithDeep hero={hero}>{(x) => (x ? <LiftList hero={hero} x={x} /> : <NoData title={t.noData} why={few(MIN.role)} />)}</WithDeep></Section>;
}
/** The six slots when the match ended, by how long it lasted. */
export function Bags({ hero }: { hero: Hero }) {
  const { lang, few, t, b } = useHero(hero), w = deepText[lang], n = (v: number) => num(v, lang);
  return (
    <Section title={w.bag}><WithDeep hero={hero}>{(x) => (x ? <>
      {x.bag.map((g, i) => (
        <Card key={i} testID={`bag-${i}`} style={{ gap: 10 }}>
          <View style={[s.between, { gap: 10 }]}><Head h={3} size={22}>{w.stretch[i]}</Head><Tx size={14} color={c.dim}>{g.l.length ? w.wonOf(pct(g.w / g.n, lang), n(g.n)) : w.low(n(g.n), MIN.item)}</Tx></View>
          {g.l.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 6, rowGap: 10 }}>{g.l.map(([k, m]) => <View key={k} style={{ width: 46, alignItems: 'center' }}><ItemArt k={k} w={46} /><Tx bold size={14}>{pct(m / g.n, lang, 0)}</Tx><Tx size={13} color={c.dim}>{n(m)}</Tx></View>)}</View> : null}
        </Card>
      ))}
      <Tx testID="bag-note" size={13} color={c.dim}>{w.bagNote(n(x.ends), n(b.n), n(x.ends - x.bag.reduce((a, g) => a + g.n, 0)))}</Tx>
    </> : <NoData title={t.noData} why={few(MIN.role)} />)}</WithDeep></Section>
  );
}
/** Whole starting purchases with how many of each: the most used and the next ones. */
export function Openings({ hero }: { hero: Hero }) {
  const { lang, few, t, b, iname } = useHero(hero), w = deepText[lang], q = startText[lang], n = (v: number) => num(v, lang), top = b.plan?.opens.how === 'top' ? b.plan.start : [];
  /** The one of the block above isn't told twice. */
  const shown = (set: string) => { const l = startOf(set); return l.length === top.length && l.every(([k, v]) => top.some((e) => e.k === k && e.q === v)); };
  return (
    <Section title={q.others}><WithDeep hero={hero}>{(x) => { const all = x?.start.l.filter((r) => r[1] >= MIN.build) ?? [], l = all.filter((r) => !shown(r[0])), most = Math.max(0, ...all.map((r) => r[1])); return x ? <>
      {l.length ? <Card testID="openings" style={{ gap: 20 }}>{l.map(([set, m, won, is]) => (
        <View key={set} testID="opening" style={{ gap: 8 }}>
          <Tx bold size={17}>{m === most && all.filter((r) => r[1] === most).length === 1 ? q.most : q.other}</Tx>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{startOf(set).map(([k, q]) => <View key={k} accessible accessibilityLabel={`${iname(k)}${q > 1 ? ` x${q}` : ''}`} style={{ alignItems: 'center' }}><ItemArt k={k} w={42} name={iname(k)} />{q > 1 ? <Tx bold size={13}>{`x${q}`}</Tx> : null}</View>)}</View>
          <Tx size={14}>{startOf(set).map(([k, q]) => `${iname(k)}${q > 1 ? ` x${q}` : ''}`).join(', ')}</Tx>
          <Share same={m} n={x.start.n} brief />
          <Tx size={13} color={c.dim}>{is ? w.used(n(m), n(x.start.n), pct(m / x.start.n, lang, 0)) : `${w.used(n(m), n(x.start.n), pct(m / x.start.n, lang, 0))}, ${m >= MIN.item ? w.wins(pct(won / m, lang, 0), n(m)) : w.low(n(m), MIN.item)}`}</Tx>
          {is && x.start.w !== undefined ? <Why hero={hero} l={startOf(set).map(([k]) => ({ k }))} same={m} n={x.start.n} won={x.start.w} is={is} brief /> : null}
        </View>))}</Card> : all.length ? <Tx testID="no-other" size={14} color={c.dim}>{q.none(MIN.build)}</Tx> : <NoData title={t.noData} why={w.noOpen(n(x.start.n), MIN.build)} />}
      <Tx size={13} color={c.dim}>{w.openNote(n(x.start.n), n(b.n))}</Tx>
    </> : <NoData title={t.noData} why={few(MIN.role)} />; }}</WithDeep></Section>
  );
}
/** The whole build in one look: each item with its middle minute and its games. */
export function BuildLine({ hero }: { hero: Hero }) {
  const { b, lang, iname, sample } = useHero(hero), w = deepText[lang], plan = b.plan; if (!plan) return null;
  const list = [...new Map([...plan.early, ...plan.main].map((e) => [e.k, e])).values()].filter((e) => items[e.k] && e.k !== plan.turn?.down).sort((x, y) => x.at - y.at);
  return !list.length ? null : (
    <Section title={w.build}>
      <Card testID="build-line" style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 12 }}>{list.map((e) => <View key={e.k} testID="build-item" accessible accessibilityLabel={`${iname(e.k)}, min ${clock(e.at)}, ${num(e.n, lang)}`} style={{ width: 58, alignItems: 'center' }}><ItemArt k={e.k} w={58} /><Head size={20}>{`${clock(e.at)}′`}</Head><Tx size={13} color={c.dim}>{num(e.n, lang)}</Tx>{e.into && items[e.into] ? <View accessible accessibilityLabel={stepText[lang].into(iname(e.into))} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Tx size={13} color={c.dim}>{'\u2192'}</Tx><ItemArt k={e.into} w={28} /></View> : null}</View>)}</View>
        <Turn hero={hero} />
        <Tx size={13} color={c.dim}>{`${w.buildNote} ${sample(plan.n)}`}</Tx>
      </Card>
    </Section>
  );
}
/** Two pairs of boots that changed places this week: which one goes in the plan and why, with both counts. */
export function Turn({ hero }: { hero: Hero }) {
  const { b, lang, iname } = useHero(hero), x = b.plan?.turn; if (!x) return null; const p = (v: number) => pct(v, lang, 0);
  return <Tx testID="boots-turn" size={14}>{stepText[lang].turn(iname(x.up), p(x.now[0]), iname(x.down), p(x.now[1]), p(x.all[0]), p(x.all[1]), num(x.n, lang))}</Tx>;
}
