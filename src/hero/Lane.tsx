import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { MIN, THIN } from '../config';
import { SearchBox, useHits, useQuery } from '../heroList';
import { heroById, useStore } from '../store';
import type { Foe } from '../pick';
import { Portrait, PosChip } from '../art';
import { c, Card, Fact, gap, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { margin } from '../stats';
import { useHero, type TabProps } from './shared';
import { Todo, type Do } from './Todo';

function FoeRow({ r, onOpen }: { r: Foe; onOpen: (id: number) => void }) {
  const { t, lang } = useStore(), h = heroById.get(r.id)!;
  return (
    <Pressable accessibilityRole="button" onPress={() => onOpen(r.id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
      <Portrait hero={h} w={64} />
      <View style={{ flex: 1 }}>
        <Tx bold numberOfLines={2}>{h.name}</Tx>
        <Tx size={13} color={c.dim}>{t.laneRow(pct(r.won, lang, 0), num(r.n, lang))}</Tx>
        {r.n < THIN.lane ? <Tx size={13} color={c.hot}>{t.me.thinLane}</Tx> : null}
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Head size={26} color={r.gold > 0 ? c.good : c.bad}>{gap(r.gold, lang)}</Head>
        <Tx size={13} color={c.dim}>{t.goldGap}</Tx>
      </View>
    </Pressable>
  );
}
/** A lane rival is worth a line from this much gold at minute 10. */
const EDGE = 150;
const Rows = ({ rows, onOpen, line }: { rows: Foe[]; onOpen: (id: number) => void; line: string }) => <Card style={{ gap: 2, paddingVertical: 8 }}>{rows.map((r) => <FoeRow key={r.id} r={r} onOpen={onOpen} />)}<Tx size={13} color={c.dim} style={{ paddingTop: 6 }}>{line}</Tx></Card>;
/** Rivals with few games never go above the others. */
const order = (l: Foe[]) => [...l].sort((a, b) => Number(a.n < THIN.lane) - Number(b.n < THIN.lane) || Math.abs(b.gold) - Math.abs(a.gold));
export default function Lane({ hero, open }: TabProps) {
  const { b, who, t, lang, few, snap, sample } = useHero(hero), [q, setQ] = useQuery(), [pick, setPick] = useState(0);
  const all = b.lane ?? [];
  if (!all.length) return <NoData title={t.noData} why={few(MIN.lane)} />;
  const [pos, l] = all[pick] ?? all[0], foes = b.foes(pos);
  const { hits, line } = useHits(q, 4, (h) => h.id !== hero.id);
  const list = (test: (x: Foe) => boolean) => { const best = order(foes.filter(test)).slice(0, 5); return best.length ? <Rows rows={best} onOpen={open} line={sample(l.n)} /> : <NoData title={t.noData} why={t.laneFew(MIN.laneVs)} />; };
  // What to do, from the numbers right below.
  const w = t.tc.lane, wins = l.won / l.n, share = pct(wins, lang, 0), sure = order(foes.filter((x) => x.n >= THIN.lane)), good = sure.find((x) => x.gold >= EDGE), bad = sure.find((x) => x.gold <= -EDGE), name = (x: Foe) => heroById.get(x.id)!.name;
  const todo: Do[] = [
    Number(pos) >= 4 ? { what: w.help, why: w.helpWhy(num(l.lh[1], lang)) } : { what: w.pace(hero.name, num(l.lh[0], lang), num(l.lh[1], lang)), why: w.paceWhy(hero.name, num(l.n, lang)) },
    ...(l.n < THIN.lane ? [] : wins - 0.5 > margin(l.n) ? [{ what: w.strong(share), why: w.strongWhy }] : 0.5 - wins > margin(l.n) ? [{ what: w.weak(share), why: w.weakWhy }] : l.n >= MIN.bkb ? [{ what: w.even(share), why: w.evenWhy }] : []),
    ...(good ? [{ what: w.good(name(good)), why: w.goodWhy(gap(good.gold, lang), num(good.n, lang)) }] : []), ...(bad ? [{ what: w.bad(name(bad)), why: w.badWhy(gap(bad.gold, lang), num(bad.n, lang)) }] : []),
    ...(l.dn[1] >= 2 ? [{ what: w.deny(num(l.dn[1], lang)), why: w.denyWhy }] : []),
  ];
  return (
    <>
      {all.length > 1 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{all.map(([p], i) => <PosChip key={p} p={Number(p)} on={p === pos} onPress={() => setPick(i)} />)}</View> : null}
      <Todo list={todo} sample={`${t.posName[Number(pos)]}. ${sample(l.n)}`} />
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
      <Section title={t.laneVs} note={t.laneVsNote}>
        <SearchBox id="lane-search" value={q} onChange={setQ} placeholder={t.pickEnemy} />
        {line ?? (q.trim() && !hits.length ? <Tx color={c.dim}>{t.none}</Tx> : null)}
        {hits.map((h) => {
          const r = foes.find((x) => x.id === h.id);
          return r ? <Rows key={h.id} rows={[r]} onOpen={open} line={sample(l.n)} /> : <NoData key={h.id} title={`${h.name}: ${t.noData.toLowerCase()}`} why={t.sample(num(b.now?.lane?.[pos]?.vs[h.id]?.[0] ?? 0, lang))} />;
        })}
      </Section>
      <Section title={t.laneGood}>{list((r) => r.gold > 0)}</Section>
      <Section title={t.laneBad}>{list((r) => r.gold < 0)}</Section>
    </>
  );
}
