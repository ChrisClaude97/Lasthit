import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { blocks, gamesAt, gamesOf, mainRole, rolesIn, type Side } from '../pick';
import { margin, total, type Edge } from '../stats';
import { heroById, items, useStore } from '../store';
import { nameOf } from '../goods';
import { scopeText } from '../scopeText';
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
  return { ...st, d, b, side, role, who, whoAll, few, sample, iname: (k: string) => nameOf(k, items, st.notes)?.[st.lang] ?? k, aname: (id: number) => hero.ab.find((a) => a.id === id)?.[st.lang] };
}
/** The switch at the top of a hero: ranked games of 7,000 MMR or more, or pro ones, each with its number. One at a time, never added. */
export function Sides({ hero, side, set, role = 0, told: said = false, children }: { hero: Hero; side: Side; set: (s: Side) => void; /** The position whose games are counted. */ role?: number; /** The card below says that there are too few. */ told?: boolean; /** What the tap did, right under the two buttons. */ children?: ReactNode }) {
  const { t, lang, snap } = useStore(), of = (s: Side) => (role ? gamesAt(snap, hero.id, s, role) : gamesOf(snap, hero.id, s)), n = of('ranked'), pro = of('pro'), low = side === 'ranked' ? n < MIN.proGames : pro < MIN.proGames, name = role ? `${hero.name} ${t.posName[role]}` : hero.name, whole = (s: Side) => gamesOf(snap, hero.id, s), part = (s: Side, x: number) => (role && whole(s) > x ? t.ex.of(num(x, lang), num(whole(s), lang)) : num(x, lang)), told = said || (!!role && !rolesIn(snap, hero.id, side).some((r) => r.pos === role)), q = scopeText[lang];
  return (
    <View style={{ gap: 9 }}>
      <SideChips side={side} set={set} n={part('ranked', n)} pro={part('pro', pro)} brief />
      {side === 'ranked' ? <Tx testID="pro-swap" size={13} color={pro < MIN.proGames ? c.ink : c.dim}>{`${q.pro(num(n, lang), num(pro, lang))}${pro < MIN.proGames ? ` ${q.proNone(MIN.proGames)}` : ''}`}</Tx> : null}
      {children}
      {/* With nothing to show in that position, the card below already says it, with the way out. */}
      {low && !told ? <View testID="too-few" style={{ borderLeftWidth: 4, borderLeftColor: c.all, paddingLeft: 12, gap: 3 }}><Tx bold>{side === 'ranked' ? t.va.lowRanked(num(n, lang), name, snap.patch.latest) : t.va.lowPro(num(pro, lang), name, snap.patch.latest)}</Tx><Tx size={14} color={c.dim}>{`${t.va.lowWhy(MIN.proGames)}${(side === 'ranked' ? n : pro) >= MIN.lane ? ` ${t.au.pro.low(MIN.lane)}` : ''}`}</Tx></View> : null}
    </View>
  );
}
/** Under the numbers of the page: what the positions and the two buttons of the top count. It used to stand between the name of the hero and its first number. */
export function SideNotes({ hero, side, role, note, sides }: { hero: Hero; side: Side; role: number; note: string; /** The page has the two buttons. */ sides: boolean }) {
  const { t, lang, snap } = useStore(), whole = gamesOf(snap, hero.id, 'pro'), n = gamesAt(snap, hero.id, side, role), list = useRoles(hero, side), all = gamesOf(snap, hero.id, side);
  /** Where its pro games were played, one position after another. They add up to all of them. */
  const rows = [1, 2, 3, 4, 5].map((p) => [t.posName[p], gamesAt(snap, hero.id, 'pro', p)] as const).filter((r) => r[1]).sort((a, b) => b[1] - a[1]), lost = whole - rows.reduce((a, r) => a + r[1], 0), where = [...rows.map(([p, k]) => `${p} (${num(k, lang)})`), ...(lost > 0 ? [t.pl.count.unseen(num(lost, lang))] : [])].join(', ');
  const out = [1, 2, 3, 4, 5].flatMap((p) => { const k = gamesAt(snap, hero.id, side, p); return k && !list.includes(p) && p !== role ? [{ p, n: k }] : []; }).sort((a, b) => b.n - a.n);
  return (
    <View testID="side-notes" style={{ gap: 7 }}>
      {list.length ? <Tx size={14} color={c.dim}>{note}</Tx> : null}
      {out.length ? <Tx testID="roles-out" size={13} color={c.dim}>{t.ls.hero.noGuide(out.map((x) => `${t.posName[x.p]} ${num(x.n, lang)} (${pct(x.n / all, lang)})`).join(', '), side === 'pro')}</Tx> : null}
      {role && sides ? <Tx testID="side-count" size={13} color={c.dim}>{`${t.ex.counted(hero.name, t.posName[role], num(total(snap.heroes[hero.id]?.br)[0], lang))} ${t.ex.pros(num(whole, lang), where)}`}</Tx> : null}
      {sides ? <Tx testID="seven-k" size={13} color={c.dim}>{t.au.sevenK}</Tx> : null}
      {sides && side === 'ranked' && n >= MIN.proGames && n < MIN.variants ? <Tx size={14} color={c.dim}>{t.va.soon(MIN.variants)}</Tx> : null}
    </View>
  );
}
/** Under the two buttons, when the side they tapped hardly plays the position that was on screen: why the page went to another one, and the way back. */
export function Moved({ hero, from, to, side, back }: { hero: Hero; from: number; to: number; side: Side; back: () => void }) {
  const { t, lang, snap } = useStore(), n = (p: number) => num(gamesAt(snap, hero.id, side, p), lang), pro = side === 'pro';
  return (
    <View testID="moved" style={{ borderLeftWidth: 4, borderLeftColor: c.all, paddingLeft: 12, gap: 6 }}>
      <Tx bold>{t.ck.hero.moved(pro, hero.name, t.posName[from], n(from), num(gamesOf(snap, hero.id, side), lang), t.posName[to], n(to))}</Tx>
      <View style={{ flexDirection: 'row' }}><Chip label={t.ck.hero.back(t.posName[from], !pro)} onPress={back} /></View>
    </View>
  );
}
/** On a page that only has 7k+ games, or that has none: what happened to the choice of Pro, instead of leaving it out in silence. */
export function OneSide({ guides, back }: { /** The guides of creators. */ guides: boolean; back: () => void }) {
  const { t, lang, snap } = useStore(), w = t.pv.only;
  return (
    <View testID="one-side" style={{ borderLeftWidth: 4, borderLeftColor: c.all, paddingLeft: 12, gap: 6 }}>
      {guides ? <Tx size={14}>{w.guides}</Tx> : <><Tx bold>{w.title}</Tx><Tx size={14}>{w.why(MIN.matchup, num(snap.sources.pro.matches, lang))}</Tx></>}
      <View style={{ flexDirection: 'row' }}><Chip label={w.back} onPress={back} /></View>
    </View>
  );
}
export function SideChips({ side, set, n, pro, brief }: { side: Side; set: (s: Side) => void; n: string; pro: string; /** What 7k+ means goes further down. */ brief?: boolean }) {
  const { t, snap } = useStore();
  return <View style={{ gap: 6 }}><View accessibilityLabel={t.va.whose} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip label={brief ? `7k+: ${n}` : t.va.ranked(snap.patch.latest, n)} on={side === 'ranked'} onPress={() => set('ranked')} /><Chip label={brief ? `Pro: ${pro}` : t.va.pro(snap.patch.latest, pro)} on={side === 'pro'} onPress={() => set('pro')} /></View>{brief ? null : <Tx testID="seven-k" size={13} color={c.dim}>{t.au.sevenK}</Tx>}</View>;
}
/** The positions a hero is really played in on this side, and the ones that have a guide on the other. One that qualifies there with a handful of games has no guide anywhere, so it isn't offered as if it did. The one chosen stays in the list even when nobody plays it, so it is clear where the page is. */
export function useRoles(hero: Hero, side: Side) {
  const { snap } = useStore(); return useMemo(() => [...new Set([...rolesIn(snap, hero.id, side), ...rolesIn(snap, hero.id, side === 'pro' ? 'ranked' : 'pro').filter((r) => r.n >= MIN.role)].map((r) => r.pos))], [snap, hero, side]);
}
/** The switch of the position, on top of every tab: each one with its games on this side. */
export function Roles({ hero, side, role, set }: { hero: Hero; side: Side; role: number; set: (p: number) => void }) {
  const { t, lang, snap } = useStore(), list = useRoles(hero, side); if (!list.length) return null;
  return (
    <View testID="roles" style={{ gap: 7 }}>
      <View accessibilityLabel={t.ro.ask} style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <Tx bold size={15} style={{ paddingRight: 2 }}>{t.ro.ask}</Tx>
        {(role && !list.includes(role) ? [...list, role] : list).map((p) => { const on = p === role; return <View key={p} testID={`role-${p}`}><Chip label={t.ro.chip(t.posName[p], num(gamesAt(snap, hero.id, side, p), lang))} icon={<Role of={p} size={17} color={on ? c.onPick : c.dim} />} on={on} onPress={() => set(p)} /></View>; })}
      </View>
    </View>
  );
}
/** Pro, with too few games in this position to be a guide: the count, the reason and the way back. */
export function ThinPro({ hero, role, n, back }: { hero: Hero; role: number; n: number; back: () => void }) {
  const { t, lang, snap } = useStore(), q = scopeText[lang], k = gamesAt(snap, hero.id, 'ranked', role);
  return (
    <Card testID="thin-pro" style={{ gap: 12 }}>
      <Head h={2} size={25}>{q.proTitle(q.games(num(n, lang)), `${hero.name}, ${t.posName[role]}`)}</Head><Tx>{q.proWhy(MIN.proGames)}</Tx>
      {k ? <View style={{ flexDirection: 'row' }}><Chip label={q.back(num(k, lang))} icon={<Role of={role} size={17} />} onPress={back} /></View> : null}
    </Card>
  );
}
/** Instead of the numbers when nobody plays the hero there: how many games there are, and where it does have a guide. The build of another position is never shown under this name. */
export function NoRole({ hero, side, role, set, setSide }: { hero: Hero; side: Side; role: number; set: (p: number) => void; setSide?: (s: Side) => void }) {
  const { t, lang, snap } = useStore(), n = gamesAt(snap, hero.id, side, role), real = rolesIn(snap, hero.id, side), /** Positions that do have a guide here: Pro asks for its 30 games. */ own = side === 'pro' ? real.filter((r) => r.n >= MIN.proGames) : real, other: Side = side === 'ranked' ? 'pro' : 'ranked', there = rolesIn(snap, hero.id, other).some((r) => r.pos === role), all = gamesOf(snap, hero.id, side), ban = snap.heroes[hero.id]?.ban, games = snap.sources.pro.matches;
  // On this side no position has enough: another position is no way out, so it says so and leads to the side that does have a guide.
  if (side === 'pro' && !real.length) {
    const w = t.pv.noSide, rows = [1, 2, 3, 4, 5].map((p) => [t.posName[p], gamesAt(snap, hero.id, side, p)] as const).filter((r) => r[1]).sort((a, b) => b[1] - a[1]), lost = all - rows.reduce((a, r) => a + r[1], 0);
    return (
      <Card testID="no-side-data" style={{ gap: 12 }}>
        <Head h={2} size={25}>{w.title(hero.name, num(all, lang))}</Head><Tx>{w.why(num(all, lang), [...rows.map(([p, k]) => `${p} ${num(k, lang)}`), ...(lost > 0 ? [w.unseen(num(lost, lang))] : [])].join(', '), MIN.position)}</Tx>
        {all && ban ? <Tx testID="pro-picked" size={14} color={c.dim}>{w.picked(num(all, lang), num(games, lang), pct(all / games, lang), num(ban[0], lang))}</Tx> : null}
        {there && setSide ? <View style={{ flexDirection: 'row' }}><Chip label={w.go(hero.name, t.posName[role], num(gamesAt(snap, hero.id, other, role), lang))} icon={<Role of={role} size={17} />} onPress={() => setSide(other)} /></View> : null}
      </Card>
    );
  }
  return (
    <Card testID="no-role-data" style={{ gap: 12 }}>
      <Head h={2} size={25}>{t.ro.none(hero.name, t.posName[role])}</Head><Tx>{t.ro.noneWhy(num(n, lang), num(gamesOf(snap, hero.id, side), lang), t.who[side])}</Tx>
      {there && setSide ? <View style={{ flexDirection: 'row' }}><Chip label={t.ro.side(hero.name, t.posName[role], t.who[other])} onPress={() => setSide(other)} /></View> : null}
      {own.length ? <><Tx bold>{t.ro.noneGo}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{own.map((r) => <Chip key={r.pos} label={t.ro.chip(t.posName[r.pos], num(r.n, lang))} icon={<Role of={r.pos} size={17} />} onPress={() => set(r.pos)} />)}</View></> : null}
    </Card>
  );
}
export function EdgeRow({ e, onOpen, extra }: { e: Edge; onOpen: (id: number) => void; extra?: ReactNode }) {
  const { t, lang } = useStore(), h = heroById.get(e.id)!;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t.pl.name.points(h.name, pts(e.lift, lang), pts(margin(e.n), lang).slice(1))} onPress={() => onOpen(e.id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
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
export function HalfBars({ rows, min }: { /** Games a row needs to have a number. */ min: number; rows: { label: string; wr: number | null; n: number }[] }) {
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
            <Tx size={14} bold color={wr === null ? c.dim : c.ink} style={{ width: wr === null ? 118 : 56, textAlign: 'right' }}>{wr === null ? scopeText[lang].fewOf(num(n, lang), num(min, lang)) : pct(wr, lang)}</Tx>
          </View>
        );
      })}
    </View>
  );
}
