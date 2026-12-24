import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { blocks, gamesOf, type Side } from '../pick';
import { margin, type Edge } from '../stats';
import { heroById, items, useStore } from '../store';
import type { Hero } from '../types';
import { Portrait } from '../art';
import { c, Card, Chip, Head, NoData, num, pct, pts, s, Section, Tx } from '../ui';

export type TabProps = { hero: Hero; open: (id: number) => void; /** Goes to another tab of the same hero. */ to?: (tab: number) => void };
/** Whose games the page shows. */
export const SideOf = createContext<Side>('ranked');
export function useHero(hero: Hero) {
  const st = useStore(), side = useContext(SideOf), d = st.snap.heroes[hero.id], b = useMemo(() => blocks(hero, st.snap, items, side), [hero, st.snap, side]), who = st.t.who[side], p = st.snap.patch.latest;
  /** Why a number is missing: too few games, or enough games split too thin. */
  const few = (min: number) => (b.n >= min ? st.t.fewSplit(num(b.n, st.lang), p, who) : side === 'ranked' ? st.t.fewRanked(b.n, min, p) : st.t.fewPro(b.n, min, p));
  /** The sample line under every block: which patch, and how many of the hero's games. */
  const sample = (n: number) => `${st.t.sampleOf(num(n, st.lang), p, who, n < b.n ? num(b.n, st.lang) : undefined)}${st.late ? `, ${st.t.maybe}` : ''}.`;
  return { ...st, d, b, side, who, few, sample, iname: (k: string) => items[k]?.[st.lang] ?? k, aname: (id: number) => hero.ab.find((a) => a.id === id)?.[st.lang] };
}
/** The switch at the top of a hero: ranked games of 7,000 MMR or more, or pro ones, each with its number. One at a time, never added. */
export function Sides({ hero, side, set }: { hero: Hero; side: Side; set: (s: Side) => void }) {
  const { t, lang, snap } = useStore(), n = gamesOf(snap, hero.id, 'ranked'), pro = gamesOf(snap, hero.id, 'pro'), low = side === 'ranked' ? n < MIN.proGames : pro < MIN.proGames;
  return (
    <View style={{ gap: 9 }}>
      <SideChips side={side} set={set} n={num(n, lang)} pro={num(pro, lang)} />
      {low ? <View testID="too-few" style={{ borderLeftWidth: 4, borderLeftColor: c.all, paddingLeft: 12, gap: 3 }}><Tx bold>{side === 'ranked' ? t.va.lowRanked(num(n, lang), hero.name, snap.patch.latest) : t.va.lowPro(num(pro, lang), hero.name, snap.patch.latest)}</Tx><Tx size={14} color={c.dim}>{t.va.lowWhy(MIN.proGames)}</Tx></View> : null}
      {side === 'ranked' && !low && n < MIN.variants ? <Tx size={14} color={c.dim}>{t.va.soon(MIN.variants)}</Tx> : null}
    </View>
  );
}
export function SideChips({ side, set, n, pro }: { side: Side; set: (s: Side) => void; n: string; pro: string }) {
  const { t, snap } = useStore();
  return <View accessibilityLabel={t.va.whose} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip label={t.va.ranked(snap.patch.latest, n)} on={side === 'ranked'} onPress={() => set('ranked')} /><Chip label={t.va.pro(snap.patch.latest, pro)} on={side === 'pro'} onPress={() => set('pro')} /></View>;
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
        <Tx bold numberOfLines={2}>{h.name}</Tx>
        <Tx size={13} color={c.dim}>{(e.kind === 'vs' ? t.inDuel : t.inPair)(pct(e.wr, lang), num(e.n, lang))}</Tx>
        {extra}
      </View>
      <View style={{ alignItems: 'flex-end' }}><Head size={26} color={e.solid ? (e.lift > 0 ? c.good : c.bad) : c.dim}>{pts(e.lift, lang)}</Head><Tx testID="edge-margin" size={13} color={c.dim}>{t.ct.edge.margin(pts(margin(e.n), lang).slice(1))}</Tx></View>
    </Pressable>
  );
}
/** `known`: how many heroes have enough games to say something. An empty list says which of the two things is missing. `maybe`: the next ones, whose difference fits inside the margin: they go apart and in grey. */
export function EdgeList({ title, rows, maybe = [], onOpen, stamp, known }: { title: string; rows: Edge[]; maybe?: Edge[]; onOpen: (id: number) => void; stamp: ReactNode; known: number }) {
  const { t } = useStore(), w = t.ct.edge;
  return (
    <Section title={title} stamp={stamp}>
      {rows.length ? <Card testID="edges-clear" style={{ gap: 2, paddingVertical: 8 }}>{maybe.length ? <Tx bold>{w.clear}</Tx> : null}{rows.map((e) => <EdgeRow key={e.id} e={e} onOpen={onOpen} />)}</Card>
        : <NoData title={maybe.length ? w.noClear : t.noData} why={known ? t.pairEven(known) : t.pairNone(MIN.matchup)} />}
      {maybe.length ? <Card testID="edges-maybe" style={{ gap: 2, paddingVertical: 8 }}><Tx bold>{w.maybe}</Tx><Tx size={14} color={c.dim}>{w.maybeNote}</Tx>{maybe.map((e) => <EdgeRow key={e.id} e={e} onOpen={onOpen} />)}</Card> : null}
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
