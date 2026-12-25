import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { MIN, THIN } from '../config';
import { Nothing, SearchBox, useHits, useQuery } from '../heroList';
import { heroById, heroes, useStore } from '../store';
import type { Foe } from '../pick';
import { Portrait } from '../art';
import { c, Card, Fact, gap, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { EVEN, goldOff, laneIs, margin, type LaneIs } from '../stats';
import { useHero, type TabProps } from './shared';
import { Todo, type Do } from './Todo';
import { LaneLook } from './LaneLook';

function FoeRow({ r, pos, onOpen }: { r: Foe; pos: number; onOpen: (id: number) => void }) {
  const { t, lang } = useStore(), h = heroById.get(r.id)!, is = laneIs(r.gold, r.n, pos);
  return (
    <Pressable testID="foe-row" accessibilityRole="button" onPress={() => onOpen(r.id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
      <Portrait hero={h} w={64} />
      <View style={{ flex: 1 }}>
        <Tx bold numberOfLines={2}>{h.name}</Tx>
        <Tx size={13} color={c.dim}>{t.laneRow(pct(r.won, lang, 0), num(r.n, lang))}</Tx>
        {r.n < THIN.lane ? <Tx size={13} color={c.hot}>{t.me.thinLane}</Tx> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Head size={26} color={is === 'good' ? c.good : is === 'bad' ? c.bad : c.dim}>{gap(r.gold, lang)}</Head>
        <Tx testID="gold-margin" size={13} color={c.dim}>{t.ex.lane.off(num(goldOff(r.n, pos), lang))}</Tx>
      </View>
    </Pressable>
  );
}
const FIRST = 5;
/** The first ones of a list already in order, and the rest on demand. */
function Rows({ rows, pos, onOpen, line, id }: { rows: Foe[]; pos: number; onOpen: (id: number) => void; line: string; id?: string }) {
  const { t } = useStore(), [all, setAll] = useState(false);
  return (
    <Card testID={id} style={{ gap: 2, paddingVertical: 8 }}>{rows.slice(0, all ? undefined : FIRST).map((r) => <FoeRow key={r.id} r={r} pos={pos} onOpen={onOpen} />)}
      {rows.length > FIRST ? <Pressable accessibilityRole="button" aria-expanded={all} onPress={() => setAll(!all)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={14} bold color={c.hot}>{all ? t.pv.list.less : t.pv.list.more(rows.length - FIRST)}</Tx></Pressable> : null}
      <Tx size={13} color={c.dim} style={{ paddingTop: 6 }}>{line}</Tx></Card>
  );
}
export default function Lane({ hero, open }: TabProps) {
  const { b, who, t, lang, few, snap, sample } = useHero(hero), [q, setQ] = useQuery(), l = b.lane, foes = b.foes, pos = String(b.role);
  const { hits, line } = useHits(q, 4, (h) => h.id !== hero.id);
  if (!l) return <><LaneLook hero={hero} /><NoData title={t.noData} why={few(MIN.lane)} /></>;
  // `foes` comes from the most gold to the least. Each list has one kind of rival, so its order is the one of its numbers.
  const at = b.role, ex = t.ex.lane, of = (k: LaneIs) => foes.filter((x) => laneIs(x.gold, x.n, at) === k), good = of('good'), bad = of('bad').reverse(), maybe = of('maybe'), even = of('even'), show = (id: string, rows: Foe[]) => <Rows id={id} rows={rows} pos={at} onOpen={open} line={sample(l.n)} />, none = foes.length ? <NoData title={t.ct.edge.noClear} why={ex.none(foes.length)} /> : <NoData title={t.noData} why={t.laneFew(MIN.laneVs)} />, pm = (x: Foe) => ex.pm(gap(x.gold, lang), num(goldOff(x.n, at), lang));
  /** Each lane game counts one rival, the one in front: the lists below hold only the ones met often enough. */
  const seen = foes.reduce((a, x) => a + x.n, 0);
  // What to do, from the numbers right below.
  const w = t.tc.lane, wins = l.won / l.n, share = pct(wins, lang, 0), name = (x: Foe) => heroById.get(x.id)!.name;
  const todo: Do[] = [
    Number(pos) >= 4 ? { what: w.help, why: w.helpWhy(num(l.lh[1], lang)) } : { what: w.pace(hero.name, num(l.lh[0], lang), num(l.lh[1], lang)), why: w.paceWhy(hero.name, num(l.n, lang)) },
    ...(l.n < THIN.lane ? [] : wins - 0.5 > margin(l.n) ? [{ what: w.strong(share), why: w.strongWhy }] : 0.5 - wins > margin(l.n) ? [{ what: w.weak(share), why: w.weakWhy }] : l.n >= MIN.bkb ? [{ what: w.even(share), why: w.evenWhy }] : []),
    ...good.slice(0, 1).map((x) => ({ what: w.good(name(x)), why: w.goodWhy(pm(x), num(x.n, lang)) })), ...bad.slice(0, 1).map((x) => ({ what: w.bad(name(x)), why: w.badWhy(pm(x), num(x.n, lang)) })),
    ...(l.dn[1] >= 2 ? [{ what: w.deny(num(l.dn[1], lang)), why: w.denyWhy }] : []),
  ];
  return (
    <>
      <LaneLook hero={hero} />
      <Todo list={todo} sample={sample(l.n)} />
      <Section title={t.laneTitle} note={t.laneNote(who)}>
        <Card style={{ backgroundColor: c.raised }}>
          <View style={s.between}><Tx bold>{t.laneWon}</Tx><Head size={34}>{pct(l.won / l.n, lang, 0)}</Head></View>
          <Fact label={t.lhAt(5)} value={num(l.lh[0], lang)} />
          <Fact label={t.lhAt(10)} value={num(l.lh[1], lang)} />
          <Fact label={t.dnAt} value={num(l.dn[1], lang)} />
          <Fact label={t.goldAt} value={num(l.gold10, lang)} />
          <Fact label={t.xpAt} value={num(l.xp10, lang)} />
          <Tx size={13} color={c.dim}>{t.laneOf(snap.patch.latest, t.posName[Number(pos)], num(l.won, lang), num(l.n, lang))}</Tx>
        </Card>
      </Section>
      <Section title={t.laneVs} note={ex.vsNote}>
        <Tx testID="lane-known" size={14}>{t.ls.lane.known(hero.name, t.posName[at], MIN.laneVs, foes.length, heroes.length - 1, num(seen, lang), num(l.n, lang), num(l.n - seen, lang))}</Tx>
        <SearchBox id="lane-search" value={q} onChange={setQ} placeholder={t.pickEnemy} />
        {line ?? (q.trim() && !hits.length ? <Nothing clear={() => setQ('')} /> : null)}
        {hits.map((h) => {
          const r = foes.find((x) => x.id === h.id);
          return r ? <Rows key={h.id} rows={[r]} pos={at} onOpen={open} line={sample(l.n)} /> : <NoData key={h.id} title={`${h.name}: ${t.noData}`} why={t.laneFew(MIN.laneVs)} />;
        })}
      </Section>
      <Section title={t.laneGood} note={good.length ? ex.good : undefined}>{good.length ? show('lane-good', good) : none}</Section>
      <Section title={t.laneBad} note={bad.length ? ex.bad : undefined}>{bad.length ? show('lane-bad', bad) : none}</Section>
      {maybe.length ? <Section title={ex.maybe} note={ex.maybeNote}>{show('lane-maybe', maybe)}</Section> : null}
      {even.length ? <Section title={ex.even} note={ex.evenNote(num(EVEN, lang))}>{show('lane-even', even)}</Section> : null}
    </>
  );
}
