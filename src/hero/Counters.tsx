import { useState } from 'react';
import { View } from 'react-native';
import { MIN } from '../config';
import { SearchBox, useHits, useQuery } from '../heroList';
import { edges, leaning, met, pair, total } from '../stats';
import { c, Card, Chip, NoData, num, Section, Tx } from '../ui';
import { EdgeList, EdgeRow, Pending, useHero, type TabProps } from './shared';
import { General } from '../General';
import { Stamp } from '../Stamp';
import { heroes } from '../store';
import Rising from './Rising';

const LANE = 5, CHANGE = 3;

export default function Counters({ hero, open, to }: TabProps) {
  const { snap, t, d, lang } = useHero(hero), all = heroes.length - 1, stamp = <Stamp n={total(d?.br)[0]} of={t.stampOf(hero.name)} />, [q, setQ] = useQuery(), vs = edges(snap, hero.id, 'vs'), al = edges(snap, hero.id, 'al');
  const [every, setEvery] = useState(false), w = t.ct.edge;
  const { hits, line } = useHits(q, 4, (h) => h.id !== hero.id);
  return (
    <>
      <Section title={t.anyVs} note={t.vsNote} stamp={stamp}>
        <General id={hero.id} size={15} />
        <Tx testID="known" size={14} color={c.dim}>{t.vsHave(hero.name, vs.length, all, MIN.matchup)}</Tx>
        <SearchBox id="vs-search" value={q} onChange={setQ} placeholder={t.pickEnemy} />
        {line ?? (q.trim() && !hits.length ? <Tx color={c.dim}>{t.none}</Tx> : null)}
        {hits.map((h) => {
          const e = pair(snap, hero.id, h.id, 'vs');
          return e ? (
            <Card key={h.id} style={{ gap: 4 }}><EdgeRow e={e} onOpen={open} /><Tx color={c.dim}>{e.solid ? (e.lift > 0 ? t.edgeUp : t.edgeDown) : t.noise}</Tx></Card>
          ) : <NoData key={h.id} title={`${h.name}: ${t.noData.toLowerCase()}`} why={t.pairFew(num(met(snap, hero.id, h.id, 'vs'), lang), MIN.matchup)} />;
        })}
      </Section>
      {vs.length ? <Tx testID="edge-legend" size={14} color={c.dim}>{`${w.legend} ${w.luck}`}</Tx> : null}
      <EdgeList title={t.worst} known={vs.length} stamp={stamp} {...leaning(vs, false)} onOpen={open} />
      <Rising hero={hero} open={open} />
      <EdgeList title={t.good} known={vs.length} stamp={stamp} {...leaning(vs, true)} onOpen={open} />
      {vs.length > 12 ? every ? <Section title={w.allTitle} note={w.allNote} stamp={stamp}><Card testID="edges-all" style={{ gap: 2, paddingVertical: 8 }}>{vs.map((e) => <EdgeRow key={e.id} e={e} onOpen={open} />)}</Card></Section> : <View style={{ flexDirection: 'row' }}><Chip label={w.all(vs.length)} onPress={() => setEvery(true)} /></View> : null}
      {to ? <Section title={w.more} note={w.moreNote}><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><Chip label={w.lane} onPress={() => to(LANE)} /><Chip label={w.change} onPress={() => to(CHANGE)} /></View></Section> : null}
      <Tx size={14} color={c.dim}>{t.alHave(hero.name, al.length, all, MIN.matchup)}</Tx>
      <EdgeList title={t.allies} known={al.length} stamp={stamp} {...leaning(al, true)} onOpen={open} />
      <EdgeList title={t.badAllies} known={al.length} stamp={stamp} {...leaning(al, false, 4)} onOpen={open} />
      <Pending title={t.whenCountered} />
    </>
  );
}
