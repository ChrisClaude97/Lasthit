import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { MIN, THIN } from '../config';
import { find, SearchBox, useQuery } from '../heroList';
import { heroById, useStore } from '../store';
import type { Foe } from '../pick';
import { Portrait, PosChip } from '../art';
import { c, Card, Fact, gap, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { useHero, type TabProps } from './shared';

function FoeRow({ r, onOpen }: { r: Foe; onOpen: (id: number) => void }) {
  const { t, lang } = useStore(), h = heroById.get(r.id)!;
  return (
    <Pressable accessibilityRole="button" onPress={() => onOpen(r.id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
      <Portrait hero={h} w={64} />
      <View style={{ flex: 1 }}>
        <Tx bold numberOfLines={1}>{h.name}</Tx>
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
export default function Lane({ hero, open }: TabProps) {
  const { b, who, t, lang, few, snap, sample } = useHero(hero), [q, setQ] = useQuery(), [pick, setPick] = useState(0);
  const all = b.lane ?? [];
  if (!all.length) return <NoData title={t.noData} why={few(MIN.lane)} />;
  const [pos, l] = all[pick] ?? all[0], foes = b.foes(pos);
  const hits = q ? find(q).filter((h) => h.id !== hero.id).slice(0, 4) : [];
  const Rows = ({ rows }: { rows: Foe[] }) => <Card style={{ gap: 2, paddingVertical: 8 }}>{rows.map((r) => <FoeRow key={r.id} r={r} onOpen={open} />)}<Tx size={13} color={c.dim} style={{ paddingTop: 6 }}>{sample(l.n)}</Tx></Card>;
  const List = ({ test }: { test: (x: Foe) => boolean }) => {
    // Rivals with few games never go above the others.
    const best = foes.filter(test).sort((a, b) => Number(a.n < THIN.lane) - Number(b.n < THIN.lane) || Math.abs(b.gold) - Math.abs(a.gold)).slice(0, 5);
    return best.length ? <Rows rows={best} /> : <NoData title={t.noData} why={t.laneFew(MIN.laneVs)} />;
  };
  return (
    <>
      <Section title={t.laneTitle} note={t.laneNote(who)}>
        {all.length > 1 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{all.map(([p], i) => <PosChip key={p} p={Number(p)} on={p === pos} onPress={() => setPick(i)} />)}</View> : null}
        <Card style={{ backgroundColor: c.raised }}>
          <View style={s.between}><Tx bold>{t.laneWon}</Tx><Head size={34}>{pct(l.won / l.n, lang, 0)}</Head></View>
          <Fact label={t.lhAt(5)} value={num(l.lh[0], lang)} />
          <Fact label={t.lhAt(10)} value={num(l.lh[1], lang)} />
          <Fact label={t.dnAt} value={num(l.dn[1], lang)} />
          <Fact label={t.goldAt} value={num(l.gold10, lang)} />
          <Fact label={t.xpAt} value={num(l.xp10, lang)} />
          <Tx size={13} color={c.dim}>{t.laneOf(snap.patch.id, t.posName[Number(pos)], num(l.won, lang), num(l.n, lang))}</Tx>
        </Card>
      </Section>
      <Section title={t.laneVs} note={t.laneVsNote}>
        <SearchBox id="lane-search" value={q} onChange={setQ} placeholder={t.pickEnemy} />
        {hits.map((h) => {
          const r = foes.find((x) => x.id === h.id);
          return r ? <Rows key={h.id} rows={[r]} /> : <NoData key={h.id} title={`${h.name}: ${t.noData.toLowerCase()}`} why={t.sample(num(b.now?.lane?.[pos]?.vs[h.id]?.[0] ?? 0, lang))} />;
        })}
      </Section>
      <Section title={t.laneGood}><List test={(r) => r.gold > 0} /></Section>
      <Section title={t.laneBad}><List test={(r) => r.gold < 0} /></Section>
    </>
  );
}
