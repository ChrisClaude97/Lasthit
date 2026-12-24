import { View } from 'react-native';
import { MIN } from '../config';
import { coreShare, situational } from '../stats';
import { items, purposes } from '../store';
import { ItemArt } from '../art';
import { Bar, c, Card, Chip, clock, NoData, num, pct, s, Section, Tx } from '../ui';
import { Pending, useHero, type TabProps } from './shared';
import { SITUATIONAL } from './Situational';
import { Kit } from './Kit';

export default function Items({ hero, to }: TabProps) {
  const { b, role, who, t, lang, both, few, iname, sample } = useHero(hero), plan = b.plan;
  if (!plan) return <NoData title={t.noData} why={few(MIN.proGames)} />;
  const groups = situational(b.now, items, purposes) ?? [], all = num(plan.n, lang);
  const List = ({ rows, time = true }: { rows: { k: string; share: number; n: number; wr: number | null; at: number }[]; time?: boolean }) => rows.length ? (
    <Card style={{ gap: 14 }}>
      {rows.map((e) => (
        <View key={e.k} style={{ gap: 5 }}>
          <View style={s.between}>
            <ItemArt k={e.k} w={52} />
            <View style={{ flex: 1 }}>
              <Tx bold>{iname(e.k)}</Tx>
              {both && items[e.k].en !== items[e.k].es ? <Tx size={13} color={c.dim}>{items[e.k].en}</Tx> : null}
            </View>
            <Tx bold>{time ? `${t.min} ${clock(e.at)}` : pct(e.share, lang, 0)}</Tx>
          </View>
          <Bar v={e.share} />
          <Tx size={13} color={c.dim}>{time ? `${t.of(num(e.n, lang), all)} (${pct(e.share, lang, 0)}). ${t.wr}: ${e.wr === null ? t.noData.toLowerCase() : pct(e.wr, lang, 0)}` : t.of(num(Math.round(e.share * plan.n), lang), all)}</Tx>
        </View>
      ))}
      <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
    </Card>
  ) : <NoData title={t.noData} />;
  return (
    <>
      <Section title={t.itemsStart} note={t.itemStartNote}><List rows={plan.start} time={false} /></Section>
      <Section title={t.itemsEarly} note={t.itemNote}><List rows={plan.early} /></Section>
      <Kit hero={hero} />
      <Section title={t.itemsCore} note={role ? t.ro.coreNote(pct(coreShare(role), lang, 0)) : undefined}><List rows={plan.core} /></Section>
      <Section title={t.situ} note={t.situNote(who)}>
        {to ? <View style={{ flexDirection: 'row' }}><Chip label={t.va.see} onPress={() => to(SITUATIONAL)} /></View> : null}
        {groups.length ? groups.map((g) => (
          <Card key={g.purpose} style={{ gap: 8 }}>
            <View><Tx bold size={17}>{t.purpose[g.purpose]}</Tx><Tx size={13} color={c.dim}>{t.does[g.purpose]}</Tx></View>
            {g.rows.map((r) => (
              <View key={r.k} style={s.between}>
                <ItemArt k={r.k} /><Tx style={{ flex: 1 }}>{iname(r.k)}</Tx>
                <View style={{ alignItems: 'flex-end' }}><Tx size={14}>{`${t.min} ${clock(r.at)}`}</Tx><Tx size={13} color={c.dim}>{t.of(num(r.n, lang), all)}</Tx></View>
              </View>
            ))}
            <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
          </Card>
        )) : <NoData title={t.noData} />}
      </Section>
      <Section title={t.itemsFlex}><List rows={plan.flex} /></Section>
      <Section title={t.itemsLate} note={t.lateNote}><List rows={plan.late} /></Section>
      <Pending title={t.avoid} />
    </>
  );
}
