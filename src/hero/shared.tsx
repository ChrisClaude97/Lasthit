import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { blocks, gamesAt, gamesOf, mainRole, rolesIn, type Side } from '../pick';
import { margin, type Edge } from '../stats';
import { heroById, items, useStore } from '../store';
import type { Hero } from '../types';
import { Portrait, Role } from '../art';
import { c, Card, Chip, Head, NoData, num, pct, pts, s, Section, Tx } from '../ui';

export type TabProps = { hero: Hero; open: (id: number) => void; /** Goes to another tab of the same hero. */ to?: (tab: number) => void };
/** Whose games the page shows. */
export const SideOf = createContext<Side>('ranked');
/** Which position the page shows. 0: nobody chose one, so the one the hero is played in most. */
export const RoleOf = createContext(0);
export function useHero(hero: Hero) {
  const st = useStore(), side = useContext(SideOf), asked = useContext(RoleOf), d = st.snap.heroes[hero.id], role = asked || mainRole(st.snap, hero.id, side), b = useMemo(() => blocks(hero, st.snap, items, side, role), [hero, st.snap, side, role]), p = st.snap.patch.latest;
  /** Whose games these are, always with the hero and the position: nothing here is from another one. */
  const whoAll = st.t.who[side], who = role ? st.t.ro.of(whoAll, hero.name, st.t.posName[role]) : whoAll;
  /** Why a number is missing: too few games, or enough games split too thin. */
  const few = (min: number) => (b.n >= min ? st.t.ro.split(num(b.n, st.lang), p, who) : st.t.ro.few(num(b.n, st.lang), min, p, who));
  /** The sample line under every block: which patch, and how many of the hero's games. */
  const sample = (n: number) => `${st.t.sampleOf(num(n, st.lang), p, who, n < b.n ? num(b.n, st.lang) : undefined)}${st.late ? `, ${st.t.maybe}` : ''}.`;
  return { ...st, d, b, side, role, who, whoAll, few, sample, iname: (k: string) => items[k]?.[st.lang] ?? k, aname: (id: number) => hero.ab.find((a) => a.id === id)?.[st.lang] };
}
/** The switch at the top of a hero: ranked games of 7,000 MMR or more, or pro ones, each with its number. One at a time, never added. */
export function Sides({ hero, side, set, role = 0 }: { hero: Hero; side: Side; set: (s: Side) => void; /** The position whose games are counted. */ role?: number }) {
  const { t, lang, snap } = useStore(), of = (s: Side) => (role ? gamesAt(snap, hero.id, s, role) : gamesOf(snap, hero.id, s)), n = of('ranked'), pro = of('pro'), low = side === 'ranked' ? n < MIN.proGames : pro < MIN.proGames, name = role ? `${hero.name} ${t.posName[role]}` : hero.name;
  return (
    <View style={{ gap: 9 }}>
      <SideChips side={side} set={set} n={num(n, lang)} pro={num(pro, lang)} />
      {low ? <View testID="too-few" style={{ borderLeftWidth: 4, borderLeftColor: c.all, paddingLeft: 12, gap: 3 }}><Tx bold>{side === 'ranked' ? t.va.lowRanked(num(n, lang), name, snap.patch.latest) : t.va.lowPro(num(pro, lang), name, snap.patch.latest)}</Tx><Tx size={14} color={c.dim}>{`${t.va.lowWhy(MIN.proGames)}${(side === 'ranked' ? n : pro) >= MIN.lane ? ` ${t.au.pro.low(MIN.lane)}` : ''}`}</Tx></View> : null}
      {side === 'ranked' && !low && n < MIN.variants ? <Tx size={14} color={c.dim}>{t.va.soon(MIN.variants)}</Tx> : null}
    </View>
  );
}
export function SideChips({ side, set, n, pro }: { side: Side; set: (s: Side) => void; n: string; pro: string }) {
  const { t, snap } = useStore();
  return <View style={{ gap: 6 }}><View accessibilityLabel={t.va.whose} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip label={t.va.ranked(snap.patch.latest, n)} on={side === 'ranked'} onPress={() => set('ranked')} /><Chip label={t.va.pro(snap.patch.latest, pro)} on={side === 'pro'} onPress={() => set('pro')} /></View><Tx testID="seven-k" size={13} color={c.dim}>{t.au.sevenK}</Tx></View>;
}
/** The positions a hero is really played in, in 7k+ or in pro games. The one chosen stays in the list even when nobody plays it, so it is clear where the page is. */
export function useRoles(hero: Hero, side: Side) {
  const { snap } = useStore(); return useMemo(() => [...new Set([...rolesIn(snap, hero.id, side), ...rolesIn(snap, hero.id, 'ranked'), ...rolesIn(snap, hero.id, 'pro')].map((r) => r.pos))], [snap, hero, side]);
}
/** The switch of the position, on top of every tab: each one with its games on this side. */
export function Roles({ hero, side, role, set, note }: { hero: Hero; side: Side; role: number; set: (p: number) => void; note?: string }) {
  const { t, lang, snap } = useStore(), list = useRoles(hero, side); if (!list.length) return null;
  return (
    <View testID="roles" style={{ gap: 7 }}>
      <View accessibilityLabel={t.ro.ask} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Tx bold size={15} style={{ paddingRight: 2 }}>{t.ro.ask}</Tx>
        {(role && !list.includes(role) ? [...list, role] : list).map((p) => { const on = p === role; return <View key={p} testID={`role-${p}`}><Chip label={t.ro.chip(t.posName[p], num(gamesAt(snap, hero.id, side, p), lang))} icon={<Role of={p} size={17} color={on ? c.bg : c.dim} />} on={on} onPress={() => set(p)} /></View>; })}
      </View>
      {note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}
    </View>
  );
}
/** Instead of the numbers when nobody plays the hero there: how many games there are, and where it does have a guide. The build of another position is never shown under this name. */
export function NoRole({ hero, side, role, set, setSide }: { hero: Hero; side: Side; role: number; set: (p: number) => void; setSide?: (s: Side) => void }) {
  const { t, lang, snap } = useStore(), n = gamesAt(snap, hero.id, side, role), real = rolesIn(snap, hero.id, side), other: Side = side === 'ranked' ? 'pro' : 'ranked', there = rolesIn(snap, hero.id, other).some((r) => r.pos === role);
  return (
    <Card testID="no-role-data" style={{ gap: 12 }}>
      <Head h={2} size={25}>{t.ro.none(hero.name, t.posName[role])}</Head><Tx>{t.ro.noneWhy(num(n, lang), num(gamesOf(snap, hero.id, side), lang), t.who[side])}</Tx>
      {there && setSide ? <View style={{ flexDirection: 'row' }}><Chip label={t.ro.side(hero.name, t.posName[role], t.who[other])} onPress={() => setSide(other)} /></View> : null}
      {real.length ? <><Tx bold>{t.ro.noneGo}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{real.map((r) => <Chip key={r.pos} label={t.ro.chip(t.posName[r.pos], num(r.n, lang))} icon={<Role of={r.pos} size={17} />} onPress={() => set(r.pos)} />)}</View></> : null}
    </Card>
  );
}
export const Pending = ({ title }: { title: string }) => {
  const { t, snap } = useStore();
  return <NoData title={title} why={t.pending(snap.patch.latest)} />;
};
export function EdgeRow({ e, onOpen, extra }: { e: Edge; onOpen: (id: number) => void; extra?: ReactNode }) {
  const { t, lang } = useStore(), h = heroById.get(e.id)!;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t.pl.name.points(h.name, pts(e.lift, lang))} onPress={() => onOpen(e.id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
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
            <View style={{ width: 108 }}><Tx size={14}>{label}</Tx><Tx size={13} color={c.dim}>{t.ro.games(num(n, lang))}</Tx></View>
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
