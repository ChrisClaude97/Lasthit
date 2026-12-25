import { MIN } from '../config';
import { ItemArt } from '../art';
import { c, Card, clock, dec, Fact, NoData, num, pct, Section, Tx } from '../ui';
import { WardMap } from '../WardMap';
import { Full } from '../wide';
import { useHero, type TabProps } from './shared';

/** Only the lane and the farming are shown with fewer games than the rest of the guide, as the notice above says. */
const enough = <T extends { n: number }>(x: T | null | undefined) => (x && x.n >= MIN.proGames ? x : null);
export default function MapTab({ hero }: TabProps) {
  const { b, who, t, lang, few, sample } = useHero(hero), o = enough(b.obj), v = enough(b.sight);
  return (
    <>
      {b.wards.some((w) => w.n) ? <Full><Section title={t.wardMap}><WardMap phases={b.wards} label={t.wardMap} games={v?.all ? v.n : undefined} /></Section></Full> : null}
      <Section title={t.objTitle} note={t.objNote(who)}>
        {o ? (
          <Card>
            <Fact label={t.towerDmg} value={num(o.tower, lang)} />
            <Fact label={t.towers} value={dec(o.towers, lang)} />
            <Fact label={t.roshans} value={dec(o.rosh, lang, 2)} />
            <Fact label={t.fightsIn} value={pct(o.fights, lang, 0)} />
            <Tx size={13} color={c.dim}>{sample(o.n)}</Tx>
          </Card>
        ) : <NoData title={t.noData} why={few(MIN.proGames)} />}
      </Section>
      <Section title={t.sightTitle}>
        {v ? (
          <Card>
            <Fact icon={<ItemArt k="ward_observer" w={36} />} label={t.obsAvg} value={dec(v.obs, lang)} />
            <Fact icon={<ItemArt k="ward_sentry" w={36} />} label={t.senAvg} value={dec(v.sen, lang)} />
            {v.first !== null && v.obs >= 1 ? <Fact icon={<ItemArt k="ward_observer" w={36} />} label={t.firstObs} value={t.minute(clock(v.first))} /> : null}
            <Tx size={13} color={c.dim}>{`${v.all ? `${t.cl.ofGames(num(v.all.reduce((a, x) => a + x, 0), lang), num(v.n, lang))} ` : ''}${sample(v.n)}`}</Tx>
          </Card>
        ) : <NoData title={t.noData} why={few(MIN.proGames)} />}
      </Section>
    </>
  );
}
