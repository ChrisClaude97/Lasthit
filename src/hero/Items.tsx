import { View } from 'react-native';
import { MIN } from '../config';
import { situational } from '../stats';
import { items, previous, purposes } from '../store';
import { ItemArt, ItemName, Wrap } from '../art';
import type { HeroData } from '../types';
import { Bar, c, Card, Chip, clock, NoData, num, pct, s, Section, Tx } from '../ui';
import { From, Pending, useHero, type TabProps } from './shared';
import { SITUATIONAL } from './Situational';

export default function Items({ hero, to }: TabProps) {
  const { b, who, t, lang, few, iname, sample, snap, oldPatch } = useHero(hero), plan = b.plan?.v, old = !!b.plan?.old;
  if (!plan) return <NoData title={t.noData} why={few(MIN.proGames)} />;
  const groups = situational((old ? b.was : b.now) as HeroData, items, purposes) ?? [], all = num(plan.n, lang);
  const gone = old ? b.was?.gone : undefined, chg = (k: string) => old && previous.changed.includes(k);
  const List = ({ rows, time = true }: { rows: { k: string; share: number; n: number; wr: number | null; at: number }[]; time?: boolean }) => rows.length ? (
    <From old={old}><Card style={{ gap: 14 }}>
      {rows.map((e) => (
        <View key={e.k} style={{ gap: 5 }}>
          <View style={s.between}>
            <ItemArt k={e.k} w={52} />
            <View style={{ flex: 1 }}>
              <Tx bold>{iname(e.k)}</Tx>
              {lang === 'es' && items[e.k].en !== items[e.k].es ? <Tx size={13} color={c.dim}>{items[e.k].en}</Tx> : null}
            </View>
            <Tx bold>{time ? `${t.min} ${clock(e.at)}` : pct(e.share, lang, 0)}</Tx>
          </View>
          <Bar v={e.share} />
          <Tx size={13} color={c.dim}>{time ? `${t.of(num(e.n, lang), all)} (${pct(e.share, lang, 0)}). ${t.wr}: ${e.wr === null ? t.noData.toLowerCase() : pct(e.wr, lang, 0)}` : t.of(num(Math.round(e.share * plan.n), lang), all)}</Tx>
          {chg(e.k) ? <Tx size={13} color={c.old}>{t.itemChanged(snap.patch.id)}</Tx> : null}
        </View>
      ))}
      <Tx size={13} color={c.dim}>{sample(plan.n, old)}</Tx>
    </Card></From>
  ) : <NoData title={t.noData} />;
  return (
    <>
      <Section title={t.itemsStart} note={t.itemStartNote}><List rows={plan.start} time={false} /></Section>
      <Section title={t.itemsEarly} note={t.itemNote}><List rows={plan.early} /></Section>
      <Section title={t.itemsCore}><List rows={plan.core} /></Section>
      <Section title={t.situ} note={t.situNote(who)}>
        {to ? <View style={{ flexDirection: 'row' }}><Chip label={t.va.see} onPress={() => to(SITUATIONAL)} /></View> : null}
        {groups.length ? groups.map((g) => (
          <From key={g.purpose} old={old}><Card style={{ gap: 8 }}>
            <View><Tx bold size={17}>{t.purpose[g.purpose]}</Tx><Tx size={13} color={c.dim}>{t.does[g.purpose]}</Tx></View>
            {g.rows.map((r) => (
              <View key={r.k} style={s.between}>
                <ItemArt k={r.k} /><Tx style={{ flex: 1 }}>{iname(r.k)}</Tx>
                <View style={{ alignItems: 'flex-end' }}><Tx size={14}>{`${t.min} ${clock(r.at)}`}</Tx><Tx size={13} color={c.dim}>{t.of(num(r.n, lang), all)}</Tx>{chg(r.k) ? <Tx size={13} color={c.old}>{t.itemChanged(snap.patch.id)}</Tx> : null}</View>
              </View>
            ))}
            <Tx size={13} color={c.dim}>{sample(plan.n, old)}</Tx>
          </Card></From>
        )) : <NoData title={t.noData} />}
      </Section>
      <Section title={t.itemsFlex}><List rows={plan.flex} /></Section>
      <Section title={t.itemsLate} note={t.lateNote}><List rows={plan.late} /></Section>
      {old ? (
        <From old><View style={{ gap: 4 }}>
          {gone?.length ? <View style={{ gap: 6 }}><Tx size={14}>{`${t.itemsGone(snap.patch.id)}:`}</Tx><Wrap>{gone.map(([k, n]) => <ItemName key={k} k={k} name={previous.gone[k][lang]} extra={` (${t.of(num(n, lang), num(b.was!.n, lang))})`} />)}</Wrap></View> : null}
          <Tx size={14} color={c.dim}>{t.itemsNew(snap.patch.id, oldPatch)}</Tx>
        </View></From>
      ) : null}
      <Pending title={t.avoid} />
    </>
  );
}
