import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { CONNECTED, site } from '../creators/api';
import { Button, Copied, Icon, Page, PATHS, useLink } from '../creators/parts';
import { From, SideChips } from '../hero/shared';
import { find, SearchBox, useQuery } from '../heroList';
import { useNav } from '../nav';
import { blocks, lanesOf, planOf, together, type Foe, type Side } from '../pick';
import { inBracket, pair, rate, shared, type Edge } from '../stats';
import { heroById, items, previous, useStore } from '../store';
import type { Hero, Tally } from '../types';
import { Attribute, ItemArt, Portrait, Role } from '../art';
import { c, Card, clock, gap, Head, NoData, num, pct, pts, s, Section, Tx } from '../ui';
import { Stamp } from '../Stamp';

type Cell = { text: string; n?: string; old?: boolean } | null;
/** One fact of both heroes. The better one is brighter, only when `best` says so. */
function Both({ label, a, b, best, head }: { label: ReactNode; a: Cell; b: Cell; best?: 'a' | 'b' | null; head?: boolean }) {
  const { t } = useStore();
  const Cell = ({ x, on, right }: { x: Cell; on: boolean; right?: boolean }) => (
    <View style={{ flex: 1, alignItems: right ? 'flex-end' : 'flex-start' }}>
      {x ? <Head size={head ? 34 : 22} accessibilityRole="none" color={on ? c.good : c.ink}>{x.text}</Head> : <Tx size={14} color={c.dim} style={{ textAlign: right ? 'right' : 'left' }}>{t.noData}</Tx>}
      {x?.n ? <Tx size={13} color={x.old ? c.old : c.dim} style={{ textAlign: right ? 'right' : 'left' }}>{x.n}</Tx> : null}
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

function Choose({ skip, onPick }: { skip: number; onPick: (id: number) => void }) {
  const { t, fav, recent } = useStore(), [q, setQ] = useQuery(), quick = [...new Set([...fav, ...recent])].filter((x) => x !== skip && heroById.has(x)).slice(0, 6);
  const list = q ? find(q).filter((h) => h.id !== skip).slice(0, 6) : quick.map((x) => heroById.get(x)!);
  return (
    <View style={{ gap: 8 }}>
      <SearchBox id="compare-search" value={q} onChange={setQ} placeholder={t.me.pickOther} />
      {list.map((h) => <Pressable key={h.id} accessibilityRole="button" onPress={() => onPick(h.id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}><Portrait hero={h} w={64} /><Tx bold style={{ flex: 1 }}>{h.name}</Tx></Pressable>)}
      {q && !list.length ? <Tx color={c.dim}>{t.none}</Tx> : null}
    </View>
  );
}
function Body({ A, B }: { A: Hero; B: Hero }) {
  const { t, lang, snap } = useStore(), { go } = useNav(), [side, setSide] = useState<Side>('ranked'), who = t.who[side], a = snap.heroes[A.id], b = snap.heroes[B.id], m = t.me;
  const x = useMemo(() => ({ a: blocks(A, snap, previous, items, side), b: blocks(B, snap, previous, items, side), s: shared(snap, A.id, B.id), duel: pair(snap, A.id, B.id, 'vs') }), [A, B, snap, side]);
  const cell = (y: Tally, min: number = MIN.bracket): Cell => { const r = rate(y, min); return r === null ? null : { text: pct(r, lang), n: num(y[0], lang) }; };
  const two = (p: Tally, q: Tally, min?: number) => ({ a: cell(p, min), b: cell(q, min), best: p[0] >= (min ?? MIN.bracket) && q[0] >= (min ?? MIN.bracket) ? real(p, q) : null });
  const each = <Stamp n={inBracket(a, 'all')[0]} of={t.stampTwo(A.name, num(inBracket(b, 'all')[0], lang), B.name)} />;
  const mark = (old: boolean) => (old ? `${t.patch} ${previous.patch}` : `${t.patch} ${snap.patch.id}`);

  /** The same two heroes in one lane. The current patch first; never both patches together. */
  const lanes = (['now', 'old'] as const).flatMap((k) => ['1', '2', '3', '4', '5'].map((p) => ({ k, p, f: x.a.foes(p)[k].find((r) => r.id === B.id) })).filter((r): r is { k: 'now' | 'old'; p: string; f: Foe } => !!r.f));
  const seen = lanes.some((l) => l.k === 'now') ? lanes.filter((l) => l.k === 'now') : lanes;
  // Two heroes are only put in one table with numbers of the same patch. When there is no such patch, each goes in its own card.
  type Own = { p: number; l: NonNullable<typeof x.a.lane>['v'][number][1]; old: boolean } | null;
  const lane2 = together(A, B, snap, previous, side, lanesOf), plan2 = together(A, B, snap, previous, side, (d) => { const p = planOf(items)(d); return p?.spike ? p : null; });
  const [ownA, ownB]: Own[] = (lane2 ? [lane2.a, lane2.b] : [x.a.lane?.v, x.b.lane?.v]).map((v, i) => (v ? { p: Number(v[0][0]), l: v[0][1], old: lane2 ? lane2.old : !![x.a, x.b][i].lane?.old } : null));
  const FACTS: [string, (l: NonNullable<Own>['l']) => string][] = [[m.laneWon, (l) => pct(l.won / l.n, lang, 0)], [m.lh10, (l) => num(l.lh[1], lang)], [m.gold10, (l) => num(l.gold10, lang)], [m.xp10, (l) => num(l.xp10, lang)], [m.samples, (l) => num(l.n, lang)]];

  const len = (a?.len ?? []).map(([from, n, w], i, all) => ({ label: all[i + 1] ? `${from}\u2013${all[i + 1][0]} ${t.minutes}` : `${from}+ ${t.minutes}`, a: [n, w] as Tally, b: (([, y, z] = [0, 0, 0]) => [y, z] as Tally)(b?.len?.find((r) => r[0] === from)) }));
  const peak = (k: 'a' | 'b') => [...len].filter((r) => r[k][0] >= MIN.length).sort((p, q) => q[k][1] / q[k][0] - p[k][1] / p[k][0])[0]?.label.replace(` ${t.minutes}`, '');
  const One = ({ e, onPress }: { e: Edge; onPress: () => void }) => { const h = heroById.get(e.id)!; return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.line, { minHeight: 52, gap: 9 }, pressed && { opacity: 0.6 }]}><Portrait hero={h} w={50} /><View style={{ flex: 1 }}><Tx size={15} bold numberOfLines={1}>{h.name}</Tx><Tx size={13} color={c.dim}>{`${num(e.n, lang)} ${t.games}`}</Tx></View><Tx bold color={c.bad}>{pts(e.lift, lang)}</Tx></Pressable>; };
  return (
    <>
      <Section title={m.duel} note={m.duelNote} stamp={x.duel ? <Stamp n={x.duel.n} of={t.stampDuel(A.name, B.name)} /> : null}>
        {x.duel ? (
          <Card style={{ backgroundColor: c.raised }}>
            <Both head label={m.duelIn(num(x.duel.n, lang))} a={{ text: pct(x.duel.wr, lang) }} b={{ text: pct(1 - x.duel.wr, lang) }} best={x.duel.solid ? (x.duel.lift > 0 ? 'a' : 'b') : null} />
            <Tx>{x.duel.solid ? m.duelEdge(x.duel.lift > 0 ? A.name : B.name, pts(Math.abs(x.duel.lift), lang).slice(1)) : Math.abs(x.duel.wr - 0.5) > 1.96 * Math.sqrt(0.25 / x.duel.n) ? m.duelNormal(x.duel.wr > 0.5 ? A.name : B.name) : m.duelEven}</Tx>
          </Card>
        ) : <NoData title={m.duelNone} />}
      </Section>
      <Section title={m.general} note={m.generalNote} stamp={each}>
        <Card style={{ gap: 8 }}>
          <Both head label={m.overall} {...two(inBracket(a, 'all'), inBracket(b, 'all'))} />
          <Both label={t.pr} a={{ text: pct(inBracket(a, 'all')[0] / snap.sources.ranked.matches, lang) }} b={{ text: pct(inBracket(b, 'all')[0] / snap.sources.ranked.matches, lang) }} />
          {['1', '2', '3', '4', '5', '6', '7'].map((r) => <Both key={r} label={t.brackets[Number(r)]} {...two(inBracket(a, r), inBracket(b, r))} />)}
        </Card>
      </Section>
      <Section title={m.bothBad} note={m.bothNote} stamp={each}>
        {x.s.both.length ? (
          <Card style={{ gap: 2, paddingVertical: 8 }}>
            {x.s.both.slice(0, 6).map((r) => {
              const h = heroById.get(r.id)!;
              return (
                <Pressable key={r.id} testID="both-bad" accessibilityRole="button" onPress={() => go({ k: 'hero', id: r.id })} style={({ pressed }) => [{ paddingVertical: 6 }, pressed && { opacity: 0.6 }]}>
                  <Both label={<View style={{ alignItems: 'center', gap: 3 }}><Portrait hero={h} w={64} /><Tx size={14} bold numberOfLines={1}>{h.name}</Tx></View>}
                    a={{ text: pts(r.a.lift, lang), n: `${num(r.a.n, lang)} ${t.games}` }} b={{ text: pts(r.b.lift, lang), n: `${num(r.b.n, lang)} ${t.games}` }} />
                </Pressable>
              );
            })}
          </Card>
        ) : <NoData title={m.bothNone} />}
        {([[A, x.s.onlyA], [B, x.s.onlyB]] as const).map(([h, list]) => <Card key={h.id} style={{ gap: 2 }}><Tx bold>{m.onlyOne(h.name)}</Tx>{list.length ? list.slice(0, 3).map((e) => <One key={e.id} e={e} onPress={() => go({ k: 'hero', id: e.id })} />) : <Tx color={c.dim}>{m.onlyNone}</Tx>}</Card>)}
      </Section>
      <Section title={m.lane} note={m.laneNote(who)}>
        <SideChips side={side} set={setSide} n={`${num(a?.rk?.n ?? 0, lang)} / ${num(b?.rk?.n ?? 0, lang)}`} pro={`${num(a?.ban?.[1] ?? 0, lang)} / ${num(b?.ban?.[1] ?? 0, lang)}`} />
        {seen.length ? seen.map(({ k, p, f }) => (
          <From key={k + p} old={k === 'old'}><Card style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Role of={Number(p)} size={18} color={c.ink} /><Tx bold style={{ flex: 1 }}>{m.laneDuel(A.name, B.name, t.posName[Number(p)])}</Tx></View>
            <View style={s.between}><Tx style={{ flex: 1 }}>{t.laneRow(pct(f.won, lang, 0), num(f.n, lang))}</Tx><View style={{ alignItems: 'flex-end' }}><Head size={26} color={f.gold > 0 ? c.good : c.bad}>{gap(f.gold, lang)}</Head><Tx size={13} color={c.dim}>{t.goldGap}</Tx></View></View>
            <Tx size={13} color={k === 'old' ? c.old : c.dim}>{t.sampleOf(num(f.n, lang), k === 'old' ? previous.patch : snap.patch.id, who)}</Tx>
          </Card></From>
        )) : <NoData title={m.laneNone(who)} />}
        {lane2 && ownA && ownB ? (
          <From old={lane2.old}><Card testID="own-lanes" style={{ gap: 8 }}>
            <Tx bold>{m.laneOwn}</Tx><Tx size={13} color={lane2.old ? c.old : c.dim}>{m.samePatch(lane2.old ? previous.patch : snap.patch.id)}</Tx>
            <Both label={<View style={{ height: 1 }} />} a={{ text: t.posName[ownA.p] }} b={{ text: t.posName[ownB.p] }} />
            {FACTS.map(([label, read]) => <Both key={label} label={label} a={{ text: read(ownA.l) }} b={{ text: read(ownB.l) }} />)}
          </Card></From>
        ) : ownA || ownB ? (
          <><Tx testID="own-apart">{m.apart}</Tx>{([[A, ownA], [B, ownB]] as const).map(([h, o]) => (o ? (
            <From key={h.id} old={o.old}><Card style={{ gap: 6 }}><Tx bold>{`${h.name}, ${t.posName[o.p]}`}</Tx><Tx size={13} color={o.old ? c.old : c.dim}>{mark(o.old)}</Tx>{FACTS.map(([label, read]) => <View key={label} style={s.between}><Tx color={c.dim}>{label}</Tx><Tx bold>{read(o.l)}</Tx></View>)}</Card></From>
          ) : <NoData key={h.id} title={`${h.name}: ${t.noData.toLowerCase()}`} />))}</>
        ) : <NoData title={t.noData} />}
      </Section>
      <Section title={m.power} note={m.powerNote} stamp={each}>
        <Card style={{ gap: 8 }}>
          {len.map((r) => <Both key={r.label} label={r.label} {...two(r.a, r.b, MIN.length)} />)}
          {([[A, peak('a')], [B, peak('b')]] as const).map(([h, w]) => (w ? <Tx key={h.id} size={15} bold>{m.best(h.name, w)}</Tx> : null))}
        </Card>
        {!plan2 && x.a.plan && x.b.plan && x.a.plan.old !== x.b.plan.old ? <Tx>{m.apart}</Tx> : null}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {([[A, plan2 ? { v: plan2.a, old: plan2.old } : x.a.plan], [B, plan2 ? { v: plan2.b, old: plan2.old } : x.b.plan]] as const).map(([h, p]) => { const k = p?.v.spike; return (
            <View key={h.id} style={{ flex: 1 }}><Card style={{ gap: 6, padding: 13, ...(p?.old ? { backgroundColor: c.oldCard, borderWidth: 1.5, borderColor: c.old } : {}) }}>
              <Tx size={14} color={c.dim}>{`${m.firstBig}: ${h.name}`}</Tx>
              {k ? <><ItemArt k={k.k} w={60} /><Tx bold>{items[k.k][lang]}</Tx><Tx size={14}>{m.at(clock(k.at))}</Tx><Tx size={13} color={p!.old ? c.old : c.dim}>{`${mark(p!.old)}: ${m.boughtBy(num(k.n, lang), num(p!.v.n, lang))}, ${who}`}</Tx></> : <Tx size={14} color={c.dim}>{t.noData}</Tx>}
            </Card></View>
          ); })}
        </View>
      </Section>
    </>
  );
}
/** Two heroes side by side. Every number carries its games. The two are in the address, so it can be shared and survives a reload. */
export default function Compare({ a, b }: { a: number; b?: number }) {
  const { t } = useStore(), { replace } = useNav(), link = useLink(), two: [number, number | undefined] = [a, b], [pick, setPick] = useState<0 | 1 | null>(b ? null : 1), A = heroById.get(two[0]), B = two[1] ? heroById.get(two[1]) : undefined;
  if (!A) return null;
  const Top = ({ h, i }: { h?: Hero; i: 0 | 1 }) => (
    <Pressable accessibilityRole="button" accessibilityLabel={h ? t.me.change(h.name) : t.me.pickOther} onPress={() => setPick(pick === i ? null : i)} style={({ pressed }) => ({ flex: 1, gap: 6, opacity: pressed ? 0.7 : 1 })}>
      {h ? <><Portrait hero={h} w={171} r={12} style={{ borderWidth: pick === i ? 3 : 0, borderColor: c.hot }} /><Head size={23} numberOfLines={1}>{h.name}</Head><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Attribute attr={h.attr} size={16} /><Tx size={14} color={c.dim}>{t.attr[h.attr]}</Tx></View></>
        : <View style={{ height: 96, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.hot, alignItems: 'center', justifyContent: 'center' }}><Head size={34} color={c.hot}>+</Head></View>}
    </Pressable>
  );
  return (
    <Page title={t.me.compareTitle}>
      <View style={{ flexDirection: 'row', gap: 14 }}><Top h={A} i={0} /><Top h={B} i={1} /></View>
      {pick !== null ? <Choose skip={(pick ? two[0] : two[1]) ?? 0} onPick={(id) => { setPick(null); replace({ k: 'compare', a: pick ? two[0] : id, b: pick ? id : two[1] }); }} /> : null}
      {A && B && CONNECTED ? (() => { const url = `${site()}/compare/${A.key}/${B.key}`; return <View style={{ gap: 8 }}><Button tone="plain" icon={<Icon d={PATHS.share} size={18} />} label={t.me.shareCompare} onPress={() => link.give(t.me.shareCompareText(A.name, B.name), url)} />{link.done ? <Copied url={url} /> : null}</View>; })() : null}
      {B ? <Body A={A} B={B} /> : null}
    </Page>
  );
}
