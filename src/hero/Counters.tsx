import { MIN } from '../config';
import { SearchBox, useHits, useQuery } from '../heroList';
import { edges, met, pair, total } from '../stats';
import { c, Card, NoData, num, Section, Tx } from '../ui';
import { EdgeList, EdgeRow, Pending, useHero, type TabProps } from './shared';
import { General } from '../General';
import { Stamp } from '../Stamp';
import { heroes } from '../store';

export default function Counters({ hero, open }: TabProps) {
  const { snap, t, d, lang } = useHero(hero), all = heroes.length - 1, stamp = <Stamp n={total(d?.br)[0]} of={t.stampOf(hero.name)} />, [q, setQ] = useQuery(), vs = edges(snap, hero.id, 'vs'), al = edges(snap, hero.id, 'al');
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
      <EdgeList title={t.worst} known={vs.length} stamp={stamp} rows={vs.filter((e) => e.solid && e.lift < 0).slice(0, 6)} onOpen={open} />
      <EdgeList title={t.good} known={vs.length} stamp={stamp} rows={vs.filter((e) => e.solid && e.lift > 0).reverse().slice(0, 6)} onOpen={open} />
      <Tx size={14} color={c.dim}>{t.alHave(hero.name, al.length, all, MIN.matchup)}</Tx>
      <EdgeList title={t.allies} known={al.length} stamp={stamp} rows={al.filter((e) => e.solid && e.lift > 0).reverse().slice(0, 6)} onOpen={open} />
      <EdgeList title={t.badAllies} known={al.length} stamp={stamp} rows={al.filter((e) => e.solid && e.lift < 0).slice(0, 4)} onOpen={open} />
      <Pending title={t.whenCountered} />
    </>
  );
}
