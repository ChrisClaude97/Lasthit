import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { blocks, level, type Side } from '../pick';
import type { Edge } from '../stats';
import { heroById, items, previous, useStore } from '../store';
import type { Hero } from '../types';
import { Portrait, SkillName, TreeName, Wrap } from '../art';
import { c, Card, Chip, day, Frame, Head, NoData, num, pct, pts, s, Section, Tx } from '../ui';

export type TabProps = { hero: Hero; open: (id: number) => void; /** Goes to another tab of the same hero. */ to?: (tab: number) => void };
/** Whose games the page shows. Every hero opens with the ranked ones of this patch. */
export const SideOf = createContext<Side>('ranked');
export function useHero(hero: Hero) {
  const st = useStore(), side = useContext(SideOf), d = st.snap.heroes[hero.id];
  const b = useMemo(() => blocks(hero, st.snap, previous, items, side), [hero, st.snap, side]), games = b.n, was = b.was?.n ?? 0, who = st.t.who[side];
  /** Why a number is missing: too few games, or enough games split too thin. Pro games may also come from the patch before. */
  const few = (min: number) => (side === 'ranked' ? st.t.fewRanked(games, min, st.snap.patch.id) : Math.max(games, was) >= min ? st.t.fewSplit(games, st.snap.patch.id, was, previous.patch)
    : was ? st.t.fewBoth(games, was, min, st.snap.patch.id, previous.patch) : st.t.few(games, min, st.snap.patch.id));
  /** The sample line under every block: which patch, and how many of the hero's games. */
  const sample = (n: number, old: boolean) => `${st.t.sampleOf(num(n, st.lang), old ? previous.patch : st.snap.patch.id, who, n < (old ? was : games) ? num(old ? was : games, st.lang) : undefined)}${st.late && !old ? `, ${st.t.maybe}` : ''}.`;
  return { ...st, d, b, side, who, few, sample, oldPatch: previous.patch, iname: (k: string) => items[k]?.[st.lang] ?? k, aname: (id: number) => hero.ab.find((a) => a.id === id)?.[st.lang] };
}
/** The switch at the top of a hero: ranked games of this patch, or pro ones, each with its number. One at a time, never added. */
export function Sides({ hero, side, set }: { hero: Hero; side: Side; set: (s: Side) => void }) {
  const { t, lang, snap } = useStore(), n = snap.heroes[hero.id]?.rk?.n ?? 0, more = (snap.heroes[hero.id]?.var?.n ?? 0) - n, pro = snap.heroes[hero.id]?.ban?.[1] ?? 0, p = snap.sources.parsed, rank = level(p), fills = previous.fills === snap.patch.id;
  return (
    <View style={{ gap: 7 }}>
      <SideChips side={side} set={set} n={num(n, lang)} pro={num(pro, lang)} />
      {side === 'ranked' ? <Tx testID="side-note" size={14} color={c.dim}>{[t.va.readOf(num(n, lang), hero.name, p && n ? t.stampDays(day(p.from, lang), day(p.to, lang)) : ''), more > 0 ? t.va.earlier(num(more, lang)) : '', rank && n ? t.readLevel(rank.of10, t.brackets[rank.medal]) : '', n < MIN.variants ? t.va.soon(MIN.variants) : ''].filter(Boolean).join(' ')}</Tx>
        : <Tx testID="side-note" size={14} color={c.dim}>{`${t.va.prosOnly}${fills ? ` ${t.va.prosOld(snap.patch.id, previous.patch)}` : ''}`}</Tx>}
    </View>
  );
}
export function SideChips({ side, set, n, pro }: { side: Side; set: (s: Side) => void; n: string; pro: string }) {
  const { t, snap } = useStore();
  return <View accessibilityLabel={t.va.whose} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip label={t.va.ranked(snap.patch.id, n)} on={side === 'ranked'} onPress={() => set('ranked')} /><Chip label={t.va.pro(snap.patch.id, pro)} on={side === 'pro'} onPress={() => set('pro')} /></View>;
}
/** Wrap any block that came from `blocks()`: older numbers get their own labelled frame. */
export function From({ old, children }: { old?: boolean; children: ReactNode }) {
  const { t } = useStore();
  return <Frame old={old ? previous.patch : null} label={`${t.patch} ${previous.patch}: ${t.maybe}`}>{children}</Frame>;
}
/** What Valve changed on this hero since the older games were played. */
export function OldNote({ hero, full }: { hero: Hero; full: boolean }) {
  const { t, snap, d, b, lang } = useHero(hero), chg = b.was?.chg;
  if (!b.was || !chg) return null;
  const tal = Object.keys(chg.tal), join = (x: string[]) => (x.length > 1 ? `${x.slice(0, -1).join(', ')} ${t.and} ${x[x.length - 1]}` : x[0]);
  const abs = chg.ab.map((k) => hero.ab.find((a) => a.key === k)!), what = [...(chg.base ? [t.chgBase] : []), ...(chg.other ? [t.chgOther] : [])];
  return (
    <View testID="old-note" style={{ borderLeftWidth: 3, borderLeftColor: c.old, paddingLeft: 12, gap: 4 }}>
      {full ? <Tx size={14} color={c.dim}>{t.oldWhy(num(d?.ban?.[1] ?? 0, lang), snap.patch.id, num(b.was.n, lang), previous.patch)}</Tx> : null}
      {abs.length || tal.length || what.length ? (
        <><Tx size={14} bold>{`${t.changedIn(snap.patch.id)}:`}</Tx>
          <Wrap gap={5}>{abs.map((a) => <SkillName key={a.key} a={a} extra={` (${a.key})`} color={c.dim} />)}{tal.length ? <TreeName color={c.dim}>{t.chgTal(join(tal))}</TreeName> : null}{what.map((x) => <Tx key={x} size={14} color={c.dim}>{x}</Tx>)}</Wrap></>
      ) : <Tx size={14} color={c.dim}>{t.noChange(snap.patch.id)}</Tx>}
    </View>
  );
}
export const Pending = ({ title }: { title: string }) => {
  const { t, snap } = useStore();
  return <NoData title={title} why={t.pending(snap.patch.latest)} />;
};
export function EdgeRow({ e, onOpen, extra }: { e: Edge; onOpen: (id: number) => void; extra?: ReactNode }) {
  const { t, lang } = useStore(), h = heroById.get(e.id)!;
  return (
    <Pressable accessibilityRole="button" onPress={() => onOpen(e.id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
      <Portrait hero={h} w={64} />
      <View style={{ flex: 1 }}>
        <Tx bold numberOfLines={1}>{h.name}</Tx>
        <Tx size={13} color={c.dim}>{`${t.wr} ${pct(e.wr, lang)}, ${num(e.n, lang)} ${t.games}`}</Tx>
        {extra}
      </View>
      <Head size={26} color={e.solid ? (e.lift > 0 ? c.good : c.bad) : c.dim}>{pts(e.lift, lang)}</Head>
    </Pressable>
  );
}
export function EdgeList({ title, rows, onOpen, stamp }: { title: string; rows: Edge[]; onOpen: (id: number) => void; stamp: ReactNode }) {
  const { t } = useStore();
  return (
    <Section title={title} stamp={stamp}>
      {rows.length ? <Card style={{ gap: 2, paddingVertical: 8 }}>{rows.map((e) => <EdgeRow key={e.id} e={e} onOpen={onOpen} />)}</Card>
        : <NoData title={t.noData} />}
    </Section>
  );
}
/** Bars that grow left or right from 50%, each with its games. */
export function HalfBars({ rows }: { rows: { label: string; wr: number | null; n: number }[] }) {
  const { t, lang } = useStore();
  return (
    <View style={{ gap: 8 }}>
      {rows.map(({ label, wr, n }) => {
        const w = wr === null ? 0 : (Math.min(0.08, Math.abs(wr - 0.5)) / 0.08) * 50;
        return (
          <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 108 }}><Tx size={14}>{label}</Tx><Tx size={13} color={c.dim}>{`${num(n, lang)} ${t.games}`}</Tx></View>
            <View style={{ flex: 1, height: 18, borderRadius: 4, backgroundColor: c.card, overflow: 'hidden' }}>
              {wr !== null ? <View style={{ position: 'absolute', top: 0, bottom: 0, left: `${wr >= 0.5 ? 50 : 50 - w}%`, width: `${w}%`, backgroundColor: wr >= 0.5 ? c.good : c.bad }} /> : null}
              <View style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, backgroundColor: c.dim }} />
            </View>
            <Tx size={14} bold color={wr === null ? c.dim : c.ink} style={{ width: wr === null ? 96 : 56, textAlign: 'right' }}>{wr === null ? t.noData : pct(wr, lang)}</Tx>
          </View>
        );
      })}
    </View>
  );
}
