import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MIN, SMALL } from '../config';
import { CONNECTED, site, useServer } from '../creators/api';
import { Button, Copied, Icon, Page, PATHS, useLink } from '../creators/parts';
import { SideChips } from '../hero/shared';
import { Small } from '../hero/Source';
import { ChooseHero } from '../ChooseHero';
import { useView, viewAt } from '../address';
import { addressOf, asQuery, fromQuery, useNav, type Page as Route } from '../nav';
import { blocks, foesAt, gamesOf, opens, rolesIn, type Side } from '../pick';
import { bestLength, goldOff, laneIs, margin, met, pair, rate, shared, total, type Edge } from '../stats';
import { scopeText } from '../scopeText';
import { heroById, heroes, items, useStore } from '../store';
import type { Hero, Lane, Tally } from '../types';
import { Attribute, ItemArt, Portrait, Role } from '../art';
import { c, Card, Chip, clock, day, gap, Head, NoData, num, pct, pts, s, Section, Tx } from '../ui';
import { Stamp } from '../Stamp';
import { useBigSum } from '../bigSum';
import { useEscape } from '../escape';

type Cell = { text: string; n?: string } | null;
/** One fact of both heroes. The better one is brighter, only when `best` says so. */
function Both({ label, a, b, best, head }: { label: ReactNode; a: Cell; b: Cell; best?: 'a' | 'b' | null; head?: boolean }) {
  const { t } = useStore();
  const Cell = ({ x, on, right }: { x: Cell; on: boolean; right?: boolean }) => (
    <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      {x ? <Head size={head ? 34 : 22} color={on ? c.good : c.ink}>{x.text}</Head> : <Tx size={14} color={c.dim} style={{ textAlign: right ? 'right' : 'left' }}>{t.noData}</Tx>}
      {x?.n ? <Tx size={13} color={c.dim} style={{ textAlign: right ? 'right' : 'left' }}>{x.n}</Tx> : null}
    </View>
  );
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40 }}>
      <Cell x={a} on={best === 'a'} />
      <View style={{ width: 118, alignItems: 'center' }}>{typeof label === 'string' ? <Tx size={14} color={c.dim} style={{ textAlign: 'center' }}>{label}</Tx> : label}</View>
      <Cell x={b} on={best === 'b'} right />
    </View>
  );
}
const real = (a: Tally, b: Tally) => { const d = a[1] / a[0] - b[1] / b[0]; return Math.abs(d) > 1.96 * Math.sqrt(0.25 / a[0] + 0.25 / b[0]) ? (d > 0 ? 'a' as const : 'b' as const) : null; };

/** Who to compare with. Each row says where its heroes come from, and a hero goes only in the first one it belongs to. */
/** `out`: the hero that leaves its place, or nobody when the place is empty. `stays`: the other one. */
function Choose({ out, stays, list, onPick, close }: { out?: Hero; stays?: Hero; list?: number[]; onPick: (id: number) => void; close: () => void }) {
  const { t, fav, recent } = useStore(), w = t.ck.compare, taken = useMemo(() => [out, stays].flatMap((h) => (h ? [h.id] : [])), [out, stays]), seen = new Set(taken); useEscape(true, close);
  const rows = ([['list', t.au.ofList, list ?? []], ['mine', t.au.ofMine, fav], ['recent', t.au.ofRecent, recent]] as const).flatMap(([k, name, l]) => { const own = l.filter((x) => !seen.has(x) && heroById.has(x)).slice(0, 6); own.forEach((x) => seen.add(x)); return own.length ? [{ k, name, own }] : []; });
  return (
    <View testID="choose" style={{ gap: 10 }}>
      <View style={s.between}><Head h={2} size={24} style={{ flex: 1 }}>{out ? w.replace(out.name) : w.add(stays?.name ?? '')}</Head><Chip label={w.close} onPress={close} /></View>
      {taken.length ? <Tx testID="why-gray" size={14} color={c.dim}>{w.gray(taken.map((id) => heroById.get(id)!.name).join(` ${t.ck.and} `), taken.length === 1)}</Tx> : null}
      {rows.map(({ k, name, own }) => <View key={k} testID={`from-${k}`} style={{ gap: 6 }}><Tx size={14} bold color={c.dim}>{name}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingBottom: 4 }}>{own.map((x) => { const h = heroById.get(x)!; return <Pressable key={x} accessibilityRole="button" accessibilityLabel={h.name} onPress={() => onPick(x)} style={({ pressed }) => ({ width: 96, gap: 4, opacity: pressed ? 0.6 : 1 })}><Portrait hero={h} w={96} r={8} /><Tx size={14} bold numberOfLines={2}>{h.name}</Tx></Pressable>; })}</View></View>)}
      <ChooseHero id="compare-search" taken={taken} onPick={onPick} placeholder={w.find} />
    </View>
  );
}
function Body({ A, B, pos }: { A: Hero; B: Hero; /** The position to compare both in, or 0: each in the one it plays most. */ pos: number }) {
  const { t, lang, snap } = useStore(), { go } = useNav(), [side, setSide] = useState<Side>(() => (opens(snap, A.id) === 'pro' && opens(snap, B.id) === 'pro' ? 'pro' : 'ranked')), who = t.who[side], a = snap.heroes[A.id], b = snap.heroes[B.id], m = t.me, bigSum = useBigSum();
  /** A hero that isn't played there keeps its own position, and the page says so. */
  const plays = (h: Hero) => !!pos && rolesIn(snap, h.id, side).some((r) => r.pos === pos), as = (h: Hero) => blocks(h, snap, items, side, plays(h) ? pos : undefined);
  const x = useMemo(() => ({ a: as(A), b: as(B), s: shared(snap, A.id, B.id), duel: pair(snap, A.id, B.id, 'vs') }), [A, B, snap, side, pos]);
  const cell = (y: Tally, min: number = MIN.bracket): Cell => { const r = rate(y, min); return r === null ? null : { text: pct(r, lang), n: num(y[0], lang) }; };
  const two = (p: Tally, q: Tally, min?: number) => ({ a: cell(p, min), b: cell(q, min), /** Nothing on this page is called better with fewer games than a head to head needs. */ best: Math.min(p[0], q[0]) >= MIN.matchup ? real(p, q) : null });
  const each = <Stamp n={total(a?.br)[0]} of={t.stampTwo(A.name, num(total(b?.br)[0], lang), B.name)} />;
  /** The same two heroes in one lane. */
  const seen = ['1', '2', '3', '4', '5'].flatMap((p) => { const f = foesAt(snap, A.id, side, Number(p)).find((r) => r.id === B.id); return f ? [{ p, f }] : []; });
  type Own = { p: number; l: Lane } | null;
  const [ownA, ownB]: Own[] = [x.a, x.b].map((v) => (v.lane ? { p: v.role, l: v.lane } : null));
  /** Where the games of the table went: read whole, in that position, with a clear rival. Nothing when it counts them all. */
  const fewer = (h: Hero, o: NonNullable<Own>, y: { all: number; n: number }) => (y.all > y.n || y.n > o.l.n ? <Tx testID="own-why" size={14}>{t.pv.less.own(h.name, num(y.all, lang), who, num(y.n, lang), t.posName[o.p], num(o.l.n, lang), num(y.n - o.l.n, lang))}</Tx> : null);
  const FACTS: [string, (l: NonNullable<Own>['l']) => string][] = [[m.laneWon, (l) => pct(l.won / l.n, lang, 0)], [m.lh10, (l) => num(l.lh[1], lang)], [m.gold10, (l) => num(l.gold10, lang)], [m.xp10, (l) => num(l.xp10, lang)], [m.samples, (l) => num(l.n, lang)]];

  const len = (a?.len ?? []).map(([from, n, w], i, all) => ({ label: all[i + 1] ? `${from}\u2013${all[i + 1][0]} ${t.minutes}` : `${from}+ ${t.minutes}`, a: [n, w] as Tally, b: (([, y, z] = [0, 0, 0]) => [y, z] as Tally)(b?.len?.find((r) => r[0] === from)) }));
  const w = t.pv.compare, tops = (['a', 'b'] as const).map((k) => bestLength(len.map((r) => r[k]))), at = (i: number) => len[i].label.replace(` ${t.minutes}`, ''), clear = tops.map((x) => (x?.sure ? x.i : -1)), meet = clear[0] >= 0 && clear[0] === clear[1] ? clear[0] : -1;
  const all = snap.sources.ranked, whole = side === 'pro' ? snap.sources.pro : snap.sources.parsed ?? all, dates = (r: { from: number; to: number }) => w.dates(day(r.from, lang), day(r.to, lang)), counts = (f: (id: number) => number) => `${A.name} ${num(f(A.id), lang)}, ${B.name} ${num(f(B.id), lang)}`;
  const One = ({ e, onPress }: { e: Edge; onPress: () => void }) => { const h = heroById.get(e.id)!; return <Pressable accessibilityRole="button" accessibilityLabel={t.pl.name.points(h.name, pts(e.lift, lang), pts(margin(e.n), lang).slice(1))} onPress={onPress} style={({ pressed }) => [s.line, { minHeight: 52, gap: 9 }, pressed && { opacity: 0.6 }]}><Portrait hero={h} w={50} /><View style={{ flex: 1 }}><Tx size={15} bold numberOfLines={2}>{h.name}</Tx><Tx size={13} color={c.dim}>{t.ro.games(num(e.n, lang))}</Tx></View><Tx bold color={c.bad}>{pts(e.lift, lang)}</Tx></Pressable>; };
  return (
    <>
      <Section title={w.from}>
        <Card testID="from-where" style={{ gap: 12 }}>
          <View style={{ gap: 2 }}><Tx bold>{w.all}</Tx><Tx testID="from-all">{counts((id) => total(snap.heroes[id]?.br)[0])}</Tx><Tx size={14} color={c.dim}>{`${w.allWhy} ${dates(all)}`}</Tx></View>
          {side === 'pro' ? null : <View testID="from-adds" style={{ gap: 2 }}>{[A, B].flatMap((h) => { const n = total(snap.heroes[h.id]?.br)[0], k = gamesOf(snap, h.id, 'ranked'); return n >= k ? [<Tx key={h.id} size={14}>{t.cs.adds(h.name, num(n, lang), num(k, lang), num(n - k, lang))}</Tx>] : []; })}<Tx size={14} color={c.dim}>{t.cs.sameList}</Tx></View>}
          <View style={{ gap: 2 }}><Tx bold>{w.read(who)}</Tx><Tx testID="from-read">{counts((id) => gamesOf(snap, id, side))}</Tx><Tx size={14} color={c.dim}>{`${side === 'pro' ? w.readPro : w.readWhy} ${dates(whole)}`}</Tx></View>
          {side !== 'pro' && dates(all) === dates(whole) ? <Tx size={14}>{w.same(snap.patch.latest)}</Tx> : null}
        </Card>
      </Section>
      <Section title={m.duel} note={m.duelNote} stamp={x.duel ? <Stamp n={x.duel.n} of={t.stampDuel(A.name, B.name)} /> : null}>
        {x.duel ? (
          <Card style={{ backgroundColor: c.raised }}>
            <Tx testID="compare-key" size={13} color={c.dim}>{scopeText[lang].compare}</Tx>
            <Both head label={m.duelIn(num(x.duel.n, lang))} a={{ text: pct(x.duel.wr, lang) }} b={{ text: pct(1 - x.duel.wr, lang) }} best={x.duel.solid ? (x.duel.lift > 0 ? 'a' : 'b') : null} />
            <Tx>{x.duel.solid ? m.duelEdge(x.duel.lift > 0 ? A.name : B.name, pts(Math.abs(x.duel.lift), lang).slice(1)) : Math.abs(x.duel.wr - 0.5) > 1.96 * Math.sqrt(0.25 / x.duel.n) ? m.duelNormal(x.duel.wr > 0.5 ? A.name : B.name) : m.duelEven}</Tx>
          </Card>
        ) : <NoData title={m.duelNone} why={t.pairFew(num(met(snap, A.id, B.id, 'vs'), lang), MIN.matchup)} />}
      </Section>
      <Section title={m.general} note={w.generalNote} stamp={each}>
        <Card style={{ gap: 8 }}>
          <Tx testID="compare-key" size={13} color={c.dim}>{scopeText[lang].compare}</Tx>
          <Both head label={m.overall} {...two(total(a?.br), total(b?.br))} />
          <Both label={t.pr} a={{ text: pct(total(a?.br)[0] / snap.sources.ranked.matches, lang) }} b={{ text: pct(total(b?.br)[0] / snap.sources.ranked.matches, lang) }} />
          <Tx testID="pick-is" size={14} color={c.dim}>{t.pl.picked(num(snap.sources.ranked.matches, lang))}</Tx>
        </Card>
      </Section>
      <Section title={m.bothBad} note={m.bothNote} stamp={each}>
        {x.s.both.length ? (
          <Card style={{ gap: 2, paddingVertical: 8 }}>
            {x.s.both.slice(0, 6).map((r) => {
              const h = heroById.get(r.id)!;
              return (
                <Pressable key={r.id} testID="both-bad" accessibilityRole="button" accessibilityLabel={h.name} onPress={() => go({ k: 'hero', id: r.id })} style={({ pressed }) => [{ paddingVertical: 6 }, pressed && { opacity: 0.6 }]}>
                  <Both label={<View style={{ alignItems: 'center', gap: 3 }}><Portrait hero={h} w={64} /><Tx size={14} bold numberOfLines={2}>{h.name}</Tx></View>}
                    a={{ text: pts(r.a.lift, lang), n: t.ro.games(num(r.a.n, lang)) }} b={{ text: pts(r.b.lift, lang), n: t.ro.games(num(r.b.n, lang)) }} />
                </Pressable>
              );
            })}
          </Card>
        ) : <NoData title={m.bothNone} />}
        {([[A, x.s.onlyA], [B, x.s.onlyB]] as const).map(([h, list]) => <Card key={h.id} style={{ gap: 2 }}><Tx bold>{m.onlyOne(h.name)}</Tx>{list.length ? list.slice(0, 3).map((e) => <One key={e.id} e={e} onPress={() => go({ k: 'hero', id: e.id })} />) : <Tx color={c.dim}>{m.onlyNone}</Tx>}</Card>)}
      </Section>
      <Section title={m.lane} note={w.laneNote(who)}>
        <SideChips side={side} set={setSide} n={`${num(a?.rk?.n ?? 0, lang)} / ${num(b?.rk?.n ?? 0, lang)}`} pro={`${num(a?.ban?.[1] ?? 0, lang)} / ${num(b?.ban?.[1] ?? 0, lang)}`} />
        {pos ? [[A, x.a.role] as const, [B, x.b.role] as const].map(([h, r]) => (r === pos ? null : <Tx key={h.id} testID="not-as" size={14}>{t.au.notAs(h.name, t.posName[pos], t.posName[r])}</Tx>)) : null}
        <Tx testID="face" bold>{t.ex.lane.face(A.name, B.name)}</Tx>
        {seen.length ? seen.map(({ p, f }) => (
          <Card key={p} style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Role of={Number(p)} size={18} color={c.ink} /><Tx bold style={{ flex: 1 }}>{m.laneDuel(A.name, B.name, t.posName[Number(p)])}</Tx></View>
            <View style={s.between}><Tx style={{ flex: 1 }}>{t.laneRow(pct(f.won, lang, 0), num(f.n, lang))}</Tx><View style={{ alignItems: 'flex-end' }}><Head size={26} color={{ good: c.good, bad: c.bad, even: c.dim, maybe: c.dim }[laneIs(f.gold, f.n, Number(p))]}>{gap(f.gold, lang)}</Head><Tx size={13} color={c.dim}>{t.ex.lane.off(num(goldOff(f.n, Number(p)), lang))}</Tx></View></View>
            {f.n < SMALL ? <Small n={f.n} /> : null}<Tx size={13} color={c.dim}>{t.sampleOf(num(f.n, lang), snap.patch.latest, who)}</Tx>
          </Card>
        )) : <NoData title={m.laneNone(who)} why={`${t.cs.compare.faceMin(MIN.laneVs)} ${t.ex.lane.faceNot}`} />}
        {ownA || ownB ? <View style={{ gap: 2 }}><Tx testID="own-head" bold>{t.ex.lane.own}</Tx><Tx size={14} color={c.dim}>{t.ex.lane.ownNote}</Tx></View> : null}
        {ownA && ownB ? (
          <Card testID="own-lanes" style={{ gap: 8 }}>
            <Tx bold>{!pos ? m.laneOwn : ownA.p === pos && ownB.p === pos ? t.au.bothAs(t.posName[pos]) : t.au.eachAs}</Tx><Tx size={13} color={c.dim}>{m.samePatch(who, snap.patch.latest)}</Tx>
            {fewer(A, ownA, x.a) || fewer(B, ownB, x.b) ? <View testID="own-first" style={{ gap: 6, borderLeftWidth: 3, borderLeftColor: c.old, paddingLeft: 12 }}><Tx bold size={15}>{t.cs.compare.first}</Tx>{fewer(A, ownA, x.a)}{fewer(B, ownB, x.b)}{x.a.n > ownA.l.n || x.b.n > ownB.l.n ? <Tx testID="own-clear" size={13} color={c.dim}>{t.pv.less.clear}</Tx> : null}</View> : null}
            <Both label={<View style={{ height: 1 }} />} a={{ text: t.posName[ownA.p] }} b={{ text: t.posName[ownB.p] }} />
            {FACTS.map(([label, read]) => <Both key={label} label={label} a={{ text: read(ownA.l) }} b={{ text: read(ownB.l) }} />)}
            {[[A, ownA] as const, [B, ownB] as const].map(([h, o]) => (o.l.n < SMALL ? <Small key={h.id} n={o.l.n} of={h.name} /> : null))}
          </Card>
        ) : ([[A, ownA, x.a], [B, ownB, x.b]] as const).map(([h, o, y]) => (o ? (
          <Card key={h.id} style={{ gap: 6 }}><Tx bold>{`${h.name}, ${t.posName[o.p]}`}</Tx><Tx size={13} color={c.dim}>{t.sampleOf(num(o.l.n, lang), snap.patch.latest, who)}</Tx>{fewer(h, o, y)}{FACTS.map(([label, read]) => <View key={label} style={s.between}><Tx color={c.dim}>{label}</Tx><Tx bold>{read(o.l)}</Tx></View>)}{o.l.n < SMALL ? <Small n={o.l.n} /> : null}</Card>
        ) : <NoData key={h.id} title={`${h.name}: ${t.noData}`} why={t.cs.compare.noLane(y.n, num(y.n, lang), who, y.role ? t.posName[y.role] : '', MIN.lane)} />))}
      </Section>
      <Section title={m.power} note={`${w.powerNote} ${t.ck.compare.min(MIN.length, MIN.matchup)}`} stamp={each}>
        <Card style={{ gap: 8 }}>
          {len.map((r) => <Both key={r.label} label={r.label} {...two(r.a, r.b, MIN.length)} />)}
          {([[A, tops[0]], [B, tops[1]]] as const).map(([h, x]) => (x ? <Tx key={h.id} testID="peak" size={15} bold>{x.sure ? w.peak(h.name, at(x.i), pct(x.wr, lang), pct(x.rest, lang)) : x.few ? t.ck.compare.few(h.name, at(x.i), pct(x.wr, lang), num(x.n, lang), MIN.matchup) : w.flat(h.name, pct(x.low, lang), pct(x.wr, lang))}</Tx> : null))}
          {clear.some((i) => i >= 0) ? <Tx testID="peak-note" size={14} color={c.dim}>{meet < 0 ? w.peakNote : `${w.both(at(meet))} ${(() => { const { a: p, b: q } = len[meet], win = real(p, q), [y, z] = [pct(p[1] / p[0], lang), pct(q[1] / q[0], lang)]; return win ? w.there((win === 'a' ? A : B).name, at(meet), ...(win === 'a' ? [y, z] as const : [z, y] as const)) : w.even(at(meet), y, z); })()}`}</Tx> : null}
        </Card>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {([[A, x.a], [B, x.b]] as const).map(([h, y]) => { const k = y.big, at = y.role ? t.posName[y.role] : ''; return (
            <View key={h.id} style={{ flex: 1 }}><Card style={{ gap: 6, padding: 13 }}>
              <Tx size={14} color={c.dim}>{`${t.pl.big}: ${h.name}${at ? ` (${at})` : ''}`}</Tx>
              {k ? <><ItemArt k={k.k} w={60} /><Tx bold>{items[k.k][lang]}</Tx><Tx size={14}>{m.at(clock(k.at))}</Tx><Tx size={13} color={c.dim}>{`${t.patch} ${snap.patch.latest}. ${bigSum(k, y.n, at ? t.ro.of(who, h.name, at) : who)}`}</Tx></> : <Tx size={14} color={c.dim}>{t.noData}</Tx>}
            </Card></View>
          ); })}
        </View>
      </Section>
    </>
  );
}
/** Two heroes side by side. Every number carries its games. The two are in the address, so it can be shared and survives a reload. */
/** Two heroes side by side: the two pictures, that change with a tap, and every fact below. The same one for a shared address and inside Selection. */
export function Duel({ a, b, pos, list, put, children }: { a: number; b?: number; pos: number; list?: number[]; put: (x: { a?: number; b?: number }) => void; children?: ReactNode }) {
  const { t } = useStore(), [pick, setPick] = useState<0 | 1 | null>(b ? null : 1), [art, setArt] = useState(150), A = heroById.get(a), B = b ? heroById.get(b) : undefined; if (!A) return null;
  /** Never wider than half of the page: on the narrowest phones the second one was cut by the edge. */
  const top = (h: Hero | undefined, i: 0 | 1) => (
    <Pressable testID={`duel-${i}`} accessibilityRole="button" accessibilityLabel={h ? t.me.change(h.name) : t.me.pickOther} onPress={() => setPick(pick === i ? null : i)} style={({ pressed }) => ({ flex: 1, gap: 6, opacity: pressed ? 0.7 : 1 })}>
      {h ? <><Portrait hero={h} w={art} r={12} style={{ borderWidth: pick === i ? 3 : 0, borderColor: c.hot }} /><Head size={23} numberOfLines={2}>{h.name}</Head><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Attribute attr={h.attr} size={16} /><Tx size={14} color={c.dim}>{t.attr[h.attr]}</Tx></View></>
        : <View style={{ height: 96, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.hot, alignItems: 'center', justifyContent: 'center' }}><Head size={34} color={c.hot}>+</Head></View>}
    </Pressable>
  );
  return (
    <>
      <View testID="two" onLayout={(e) => setArt(Math.min(171, Math.floor((e.nativeEvent.layout.width - 14) / 2)))} style={{ flexDirection: 'row', gap: 14, maxWidth: 480 }}>{top(A, 0)}{top(B, 1)}</View>
      {children}
      {pick !== null ? <Choose out={pick ? B : A} stays={pick ? A : B} list={list} close={() => setPick(null)} onPick={(id) => { setPick(null); put(pick ? { b: id } : { a: id }); }} /> : null}
      {B ? <Body A={A} B={B} pos={pos} /> : null}
    </>
  );
}
export default function Compare({ a, b, from, pos: asked, list }: Extract<Route, { k: 'compare' }>) {
  const { t } = useStore(), [start] = useState(() => Number(fromQuery(viewAt(addressOf({ k: 'compare', a, ...(b ? { b } : {}) }, heroes)))('pos'))), pos = asked ?? ([1, 2, 3, 4, 5].includes(start) ? start : 0), { me } = useServer(), { replace } = useNav(), link = useLink(), A = heroById.get(a), B = b ? heroById.get(b) : undefined;
  const base = addressOf({ k: 'compare', a, ...(b ? { b } : {}) }, heroes), view = asQuery({ pos: pos || '' }), put = (x: Partial<Extract<Route, { k: 'compare' }>>) => replace({ k: 'compare', a, ...(b ? { b } : {}), ...(pos ? { pos } : {}), ...(list ? { list } : {}), ...x }); useView(base, view);
  if (!A) return null;
  return (
    <Page title={t.me.compareTitle} tabTitle={[A?.name, B?.name].filter(Boolean).join(' / ')}>
      <Duel a={a} b={b} pos={pos} list={list} put={put}>
        {from ? <Tx testID="whose" size={14} color={c.dim}>{from === 'list' ? t.au.listOne(A.name) : from === 'first' ? t.au.firstOne(A.name) : t.au.mine(B ? `${A.name} / ${B.name}` : A.name, !me)}</Tx> : null}
        {pos ? <View testID="compare-as" style={{ gap: 8, alignItems: 'flex-start' }}><Tx size={14}>{t.au.as(t.posName[pos])}</Tx><Chip label={t.au.asOwn} onPress={() => put({ pos: 0 })} /></View> : null}
        {B && CONNECTED ? <View style={{ gap: 8 }}><Button tone="plain" icon={<Icon d={PATHS.share} size={18} />} label={t.me.shareCompare} onPress={() => link.give(t.me.shareCompareText(A.name, B.name), `${site()}${base}${view}`)} />{link.done ? <Copied url={`${site()}${base}${view}`} /> : null}</View> : null}
      </Duel>
    </Page>
  );
}
