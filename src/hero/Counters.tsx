import { edges, pair } from '../stats';
import { find, SearchBox, useQuery } from '../heroList';
import { c, Card, NoData, Section, Tx } from '../ui';
import { EdgeList, EdgeRow, Pending, useHero, type TabProps } from './shared';

export default function Counters({ hero, open }: TabProps) {
  const { snap, t } = useHero(hero), [q, setQ] = useQuery(), vs = edges(snap, hero.id, 'vs'), al = edges(snap, hero.id, 'al');
  const hits = q ? find(q).filter((h) => h.id !== hero.id).slice(0, 4) : [];
  return (
    <>
      <Section title={t.anyVs} note={t.vsNote}>
        <SearchBox id="vs-search" value={q} onChange={setQ} placeholder={t.pickEnemy} />
        {hits.map((h) => {
          const e = pair(snap, hero.id, h.id, 'vs');
          return e ? (
            <Card key={h.id} style={{ gap: 4 }}><EdgeRow e={e} onOpen={open} /><Tx color={c.dim}>{e.solid ? (e.lift > 0 ? t.edgeUp : t.edgeDown) : t.noise}</Tx></Card>
          ) : <NoData key={h.id} title={`${h.name}: ${t.noData.toLowerCase()}`} />;
        })}
      </Section>
      <EdgeList title={t.worst} rows={vs.filter((e) => e.solid && e.lift < 0).slice(0, 6)} onOpen={open} />
      <EdgeList title={t.good} rows={vs.filter((e) => e.solid && e.lift > 0).reverse().slice(0, 6)} onOpen={open} />
      <EdgeList title={t.allies} rows={al.filter((e) => e.solid && e.lift > 0).reverse().slice(0, 6)} onOpen={open} />
      <EdgeList title={t.badAllies} rows={al.filter((e) => e.solid && e.lift < 0).slice(0, 4)} onOpen={open} />
      <Pending title={t.whenCountered} />
    </>
  );
}
