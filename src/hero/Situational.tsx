import { useContext, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { cues, power, split, variantsOf, type Cue } from '../pick';
import { heroById, items, purposes, useStore } from '../store';
import { ItemArt, Portrait, Role, Skill, Talent, Wrap, ItemName } from '../art';
import type { Hero, Purpose, Variant, When } from '../types';
import { Bar, c, Card, Chip, clock, day, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { SideOf, type TabProps } from './shared';

/** The place of this tab, for the buttons that lead to it. */
export const SITUATIONAL = 3;
export function useWhen() { const { t } = useStore(); return (w: When[0]) => (typeof w === 'number' ? heroById.get(w)?.name ?? '' : t.va.when[w]); }
const What = ({ w }: { w: When[0] }) => (typeof w === 'number' ? <Portrait hero={heroById.get(w)!} w={50} /> : <View style={{ width: 50, alignItems: 'center' }}><Role of={w === 'magic' ? 'Nuker' : w === 'phys' ? 'Carry' : 'Initiator'} size={24} color={c.ink} /></View>);
/** One enemy: how often against it, with its games and the usual share next to it. */
function Line({ w, open }: { w: When; open: (id: number) => void }) {
  const { t, lang } = useStore(), name = useWhen()(w[0]), id = w[0];
  const row = <><What w={id} /><View style={{ flex: 1 }}><Tx bold>{name}</Tx><Tx size={13} color={c.dim}>{t.va.of(num(w[2], lang), num(w[1], lang))}</Tx></View><View style={{ alignItems: 'flex-end' }}><Head size={24}>{pct(w[2] / w[1], lang, 0)}</Head><Tx size={13} color={c.dim}>{t.va.usual(pct(w[3], lang, 0))}</Tx></View></>;
  return typeof id === 'number' ? <Pressable testID="against" accessibilityRole="button" onPress={() => open(id)} style={({ pressed }) => [s.line, { minHeight: 50 }, pressed && { opacity: 0.6 }]}>{row}</Pressable> : <View testID="against" style={[s.line, { minHeight: 50 }]}>{row}</View>;
}
function Against({ x, open, less }: { x: Variant; open: (id: number) => void; less?: boolean }) {
  const { t } = useStore(), up = (x.vs ?? []).filter((w) => power(w) > 0), down = less ? (x.vs ?? []).filter((w) => power(w) < 0) : [];
  return <>{([[t.va.more, up], [t.va.less, down]] as const).map(([label, l]) => (l.length ? <View key={label} style={{ gap: 2 }}><Tx size={14} bold color={c.dim}>{label}</Tx>{l.map((w) => <Line key={w[0]} w={w} open={open} />)}</View> : null))}</>;
}
/** One choice with its share, its games and its wins. */
function Choice({ icon, name, tag, x, n, open }: { icon: ReactNode; name: ReactNode; tag?: string; x: Variant; n: number; open: (id: number) => void }) {
  const { t, lang } = useStore();
  return (
    <View testID="choice" style={{ gap: 6 }}>
      <View style={s.between}>{icon}<View style={{ flex: 1, gap: 3 }}>{name}{tag ? <Tx size={13} color={c.dim}>{tag}</Tx> : null}</View><Head size={26}>{pct(x.k / n, lang, 0)}</Head></View>
      <Bar v={x.k / n} /><Tx size={13} color={c.dim}>{`${t.va.of(num(x.k, lang), num(n, lang))}. ${t.wr}: ${pct(x.w / x.k, lang, 0)}`}</Tx>
      <Against x={x} open={open} />
    </View>
  );
}
const Points = ({ hero, at, size = 34 }: { hero: Hero; at: string; size?: number }) => <View accessible accessibilityLabel={hero.ab.slice(0, 3).map((a, i) => `${a.key} ${at[i]}`).join(', ')} style={{ flexDirection: 'row', gap: 10 }}>{hero.ab.slice(0, 3).map((a, i) => <View key={a.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Skill a={a} size={size} /><Head size={22} accessibilityRole="none" color={at[i] === '0' ? c.dim : c.ink}>{at[i]}</Head></View>)}</View>;
/** Which patch, whose games and how many: the line under every block. */
export function useSampleLine(hero: Hero) {
  const { t, lang, snap, late } = useStore(), side = useContext(SideOf);
  return (n: number, all: number) => {
    const p = snap.sources.parsed; if (side === 'pro' || !p) return `${t.sampleOf(num(n, lang), snap.patch.latest, t.who[side], n < all ? num(all, lang) : undefined)}${late ? `, ${t.maybe}` : ''}.`;
    return `${t.va.from(snap.patch.latest, num(n, lang), hero.name, num(p.matches, lang), t.stampDays(day(p.from, lang), day(p.to, lang)))}${late ? ` ${t.maybe}.` : ''}`;
  };
}
/** Why there is nothing: how many games there are. */
export function useFew(hero: Hero) {
  const { t, snap } = useStore(), side = useContext(SideOf), d = snap.heroes[hero.id], n = side === 'ranked' ? d?.var?.n ?? 0 : d?.ban?.[1] ?? 0;
  return side === 'ranked' ? t.fewRanked(n, MIN.variants, snap.patch.latest) : t.fewPro(n, MIN.variants, snap.patch.latest);
}
/** What changes comes first, the items before the rest. What stays the same against everybody goes after it, and the explanations are one tap away, on top. */
export default function Situational({ hero, open }: TabProps) {
  const { t, lang, both, snap, notes, named } = useStore(), side = useContext(SideOf), v = variantsOf(snap, hero.id, side), few = useFew(hero);
  if (!v) return <NoData title={t.noData} why={few} />;
  const skill = (id: number) => hero.ab.find((a) => a.id === id), { yes, no } = split(v, items), moves = (l: Variant[]) => l.some((y) => (y.vs ?? []).some((w) => power(w) > 0)), tiers = v.tal.map((r, i) => ({ ...r, i })).filter((r) => moves(r.l));
  /** The games of a block, and where the rest went: `why` says what those lack. */
  const Under = ({ n, l, why }: { n: number; l?: Variant[]; why?: (x: string) => string }) => { const rest = l ? n - l.reduce((a, y) => a + y.k, 0) : 0; return <View style={{ gap: 2 }}>{rest > 0 ? <Tx testID="rest" size={13} color={c.dim}>{t.va.rest(num(rest, lang), rest === 1)}</Tx> : null}<Tx testID="stamp" size={13} color={c.dim}>{`${t.sampleOf(num(n, lang), snap.patch.latest, t.who[side], n < v.n ? num(v.n, lang) : undefined)}.${why && n < v.n ? ` ${why(num(v.n - n, lang))}` : ''}`}</Tx></View>; };
  const silent = (l: Variant[]) => (moves(l) ? null : <Tx size={14} color={c.dim}>{l.length > 1 ? t.va.none : t.va.one}</Tx>);
  const list = [
    { on: yes.length > 0, at: <Section key="items" title={t.va.items}>
      {yes.length ? <>{yes.map((y) => { const does = (Object.keys(purposes) as Purpose[]).filter((p) => purposes[p].includes(y.id)); return (
        <Card key={y.id} testID="situational-item" style={{ gap: 8 }}>
          <View style={s.between}><ItemArt k={y.id} w={52} /><View style={{ flex: 1 }}><Tx bold>{items[y.id][lang]}</Tx>{both && items[y.id].en !== items[y.id].es ? <Tx size={13} color={c.dim}>{items[y.id].en}</Tx> : null}{does.length ? <Tx size={13} color={c.dim}>{does.map((p) => t.does[p]).join('. ')}</Tx> : null}</View><Head size={26}>{pct(y.k / v.items.n, lang, 0)}</Head></View>
          <Against x={y} open={open} less />
          <Tx size={13} color={c.dim}>{`${t.va.bought(num(y.k, lang), num(v.items.n, lang), clock(y.at))}.`}</Tx>
          {notes.about?.[y.id] ? <Tx testID="about" size={14} color={c.dim}>{notes.about[y.id][lang]}</Tx> : null}
        </Card>); })}<Under n={v.items.n} />{notes.about?.[yes[0].id] ? <Tx size={13} color={c.dim}>{t.va.words(named(notes.patch))}</Tx> : null}</> : <NoData title={t.va.none} />}
    </Section> },
    { on: tiers.length > 0, at: <Section key="tal" title={t.va.tal} note={tiers.length ? t.va.talNote : undefined}>
      {tiers.length ? <>{tiers.map((r) => <Card key={r.i} style={{ gap: 14 }}><Head size={24}>{`${t.level} ${10 + 5 * r.i}`}</Head>{r.l.map((y) => { const a = hero.tal[r.i].find((z) => z.id === y.id)!; return <Choice key={y.id} x={y} n={r.n} open={open} icon={<Talent hero={hero} t={a} size={36} />} name={<Tx bold>{a[lang]}</Tx>} />; })}<Under n={r.n} l={r.l} why={t.va.noTal} /></Card>)}</> : <NoData title={t.va.none} />}
    </Section> },
    { on: moves(v.order.l), at: <Section key="order" title={t.va.order} note={t.va.orderNote}>
      {v.order.l.length ? <Card style={{ gap: 18 }}>{v.order.l.map((y, i) => <Choice key={y.at} x={y} n={v.order.n} open={open} icon={null} name={<Points hero={hero} at={y.at} />} tag={i ? t.va.other : t.va.main} />)}{silent(v.order.l)}<Under n={v.order.n} l={v.order.l} why={t.va.noNine} /></Card> : <NoData title={t.noData} />}
    </Section> },
    { on: moves(v.first.l), at: <Section key="first" title={t.va.first} note={t.va.firstNote}>
      {v.first.l.length ? <Card style={{ gap: 18 }}>{v.first.l.map((y, i) => { const a = skill(y.id); return <Choice key={y.id} x={y} n={v.first.n} open={open} icon={a ? <Skill a={a} size={46} /> : <Role of="Durable" size={24} />} name={<Tx bold>{a?.[lang] ?? t.stats}</Tx>} tag={i ? t.va.other : t.va.main} />; })}{silent(v.first.l)}<Under n={v.first.n} l={v.first.l} /></Card> : <NoData title={t.noData} />}
    </Section> },
  ];
  return (
    <>
      {[...list.filter((x) => x.on), ...list.filter((x) => !x.on)].map((x) => x.at)}
      {no.length ? <Section title={t.va.free} note={t.va.freeNote}><Card style={{ gap: 10 }}>{no.slice(0, 14).map((y) => <View key={y.id} style={s.between}><View style={{ flex: 1 }}><ItemName k={y.id} w={40} size={16} sub={both && items[y.id].en !== items[y.id].es ? items[y.id].en : undefined} /></View><View style={{ alignItems: 'flex-end' }}><Tx bold>{pct(y.k / v.items.n, lang, 0)}</Tx><Tx size={13} color={c.dim}>{`${num(y.k, lang)}, ${t.min} ${clock(y.at)}`}</Tx></View></View>)}<Under n={v.items.n} /></Card></Section> : null}
    </>
  );
}
function CueLine({ hero, x }: { hero: Hero; x: Cue }) {
  const { t, lang } = useStore(), who = useWhen()(x.w[0]), a = x.kind === 'first' ? hero.ab.find((y) => y.id === x.id) : undefined;
  return (
    <View testID="cue" style={{ gap: 4 }}>
      <View style={[s.between, { gap: 12 }]}>
        {x.kind === 'item' ? <ItemArt k={x.id} w={46} /> : a ? <Skill a={a} size={40} /> : null}
        <View style={{ flex: 1, gap: 2 }}>{x.kind === 'order' ? <View style={{ gap: 4 }}><Tx bold>{t.va.nine}</Tx><Points hero={hero} at={x.at} size={28} /></View> : <Tx bold>{x.kind === 'item' ? items[x.id][lang] : a ? t.va.start(`${a[lang]} (${a.key})`) : t.stats}</Tx>}
          <Tx size={14}>{t.va.against(who)}</Tx><Tx size={13} color={c.dim}>{t.va.of(num(x.w[2], lang), num(x.w[1], lang))}</Tx></View>
        <View style={{ alignItems: 'flex-end' }}><Head size={24}>{pct(x.w[2] / x.w[1], lang, 0)}</Head><Tx size={13} color={c.dim}>{t.va.usual(pct(x.w[3], lang, 0))}</Tx></View>
      </View>
    </View>
  );
}
/** On the first tab: the clearest changes, and the way to all of them. */
export function SituationalCard({ hero, to }: { hero: Hero; to?: (tab: number) => void }) {
  const { t, snap } = useStore(), v = variantsOf(snap, hero.id, useContext(SideOf)), line = useSampleLine(hero), few = useFew(hero), l = v ? cues(v, items) : [];
  return (
    <Section title={t.va.card}>
      {v ? <Card style={{ gap: 14 }}>
        {l.length ? l.map((y, i) => <CueLine key={i} hero={hero} x={y} />) : <Tx color={c.dim}>{t.va.none}</Tx>}
        <Tx testID="stamp" size={13} color={c.dim}>{line(v.n, v.n)}</Tx>
        {to ? <Wrap><Chip label={t.va.all} onPress={() => to(SITUATIONAL)} /></Wrap> : null}
      </Card> : <NoData title={t.noData} why={few} />}
    </Section>
  );
}
