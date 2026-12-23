import { MIN } from '../config';
import { ItemArt } from '../art';
import { c, Card, clock, dec, Fact, NoData, num, pct, Section, Tx } from '../ui';
import { WardMap } from '../WardMap';
import { From, useHero, type TabProps } from './shared';

export default function MapTab({ hero }: TabProps) {
  const { b, who, t, lang, few, sample } = useHero(hero), o = b.obj?.v, v = b.sight?.v;
  return (
    <>
      <Section title={t.objTitle} note={t.objNote(who)}>
        {o ? (
          <From old={b.obj!.old}><Card>
            <Fact label={t.towerDmg} value={num(o.tower, lang)} />
            <Fact label={t.towers} value={dec(o.towers, lang)} />
            <Fact label={t.roshans} value={dec(o.rosh, lang, 2)} />
            <Fact label={t.fightsIn} value={pct(o.fights, lang, 0)} />
            <Tx size={13} color={c.dim}>{sample(o.n, b.obj!.old)}</Tx>
          </Card></From>
        ) : <NoData title={t.noData} why={few(MIN.farm)} />}
      </Section>
      <Section title={t.sightTitle}>
        {v ? (
          <From old={b.sight!.old}><Card>
            <Fact icon={<ItemArt k="ward_observer" w={36} />} label={t.obsAvg} value={dec(v.obs, lang)} />
            <Fact icon={<ItemArt k="ward_sentry" w={36} />} label={t.senAvg} value={dec(v.sen, lang)} />
            {v.first !== null && v.obs >= 1 ? <Fact icon={<ItemArt k="ward_observer" w={36} />} label={t.firstObs} value={t.minute(clock(v.first))} /> : null}
            <Tx size={13} color={c.dim}>{sample(v.n, b.sight!.old)}</Tx>
          </Card></From>
        ) : <NoData title={t.noData} why={few(MIN.farm)} />}
      </Section>
      {b.wards.some((w) => w.v.n) ? <Section title={t.wardMap}><WardMap phases={b.wards} label={t.wardMap} /></Section> : null}
    </>
  );
}
