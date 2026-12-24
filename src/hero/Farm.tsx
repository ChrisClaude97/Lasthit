import { useState } from 'react';
import { View } from 'react-native';
import { MIN } from '../config';
import { ItemArt, PosChip } from '../art';
import { items } from '../store';
import { total } from '../stats';
import type { Farm as FarmData } from '../types';
import { Bar, c, Card, clock, dec, Fact, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { HalfBars, useHero, type TabProps } from './shared';
import { Todo, type Do } from './Todo';
import { Stamp } from '../Stamp';

const MARK = [5, 10, 15, 20, 25, 30];
export default function Farm({ hero }: TabProps) {
  const { d, b, who, t, lang, iname, few, sample } = useHero(hero), [pick, setPick] = useState(0), plan = b.plan;
  const all = (b.farm ?? []) as [string, FarmData][];
  const [pos, x] = all[pick] ?? all[0] ?? [];
  const big = plan ? [...plan.early, ...plan.core].filter((e) => items[e.k].c >= 1000).sort((x, y) => x.at - y.at) : [];
  const w = t.tc.farm, lh = (i: number) => (x?.lh[i] == null ? '' : num(x.lh[i]!, lang)), often = big.filter((e) => plan && e.n / plan.n >= 0.4), first = often.find((e) => (items[e.k]?.c ?? 0) >= 2000) ?? often[0], of = (k: string) => pct(x!.src[k] ?? 0, lang, 0), from = (k: string) => x?.src[k] ?? 0;
  // What to do, from the numbers right below.
  const todo: Do[] = x ? [
    ...(Number(pos) <= 3 && lh(1) && lh(3) ? [{ what: w.pace(lh(1), lh(3)), why: w.paceWhy(hero.name, num(x.n, lang)) }] : []),
    ...(from('neutral') >= 0.15 ? [{ what: w.camps(of('neutral')), why: w.campsWhy }] : []), ...(from('lane') >= 0.3 && from('neutral') < 0.3 ? [{ what: w.waves(of('lane')), why: w.wavesWhy }] : []), ...(from('hero') >= 0.25 ? [{ what: w.kills(of('hero')), why: w.killsWhy }] : []),
    ...(first ? [{ what: w.item(iname(first.k), clock(first.at)), why: w.itemWhy(pct(first.n / plan!.n, lang, 0), num(plan!.n, lang)) }] : []),
    ...(x.stacks >= 1 ? [{ what: w.stack(dec(x.stacks, lang)), why: w.stackWhy }] : []),
  ] : [];
  return (
    <>
      {all.length > 1 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{all.map(([p], i) => <PosChip key={p} p={Number(p)} on={p === pos} onPress={() => setPick(i)} />)}</View> : null}
      {x ? <Todo list={todo} sample={`${t.posName[Number(pos)]}. ${sample(x.n)}`} /> : null}
      <Section title={t.farmTitle} note={t.farmNote(who)}>
        {x ? (
          <>
            <Card style={{ gap: 10 }}>
              <View style={{ flexDirection: 'row' }}>
                <Tx size={13} color={c.dim} style={{ width: 52 }}>{t.minutes}</Tx>
                <Tx size={13} color={c.dim} style={{ flex: 1, textAlign: 'right' }}>{t.lastHits}</Tx>
                <Tx size={13} color={c.dim} style={{ flex: 1, textAlign: 'right' }}>{t.netGold}</Tx>
              </View>
              {MARK.map((m, i) => x.lh[i] == null ? null : (
                <View key={m} style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                  <Head size={22} style={{ width: 52 }}>{m}</Head>
                  <Head size={22} style={{ flex: 1, textAlign: 'right' }}>{num(x.lh[i]!, lang)}</Head>
                  <Head size={22} style={{ flex: 1, textAlign: 'right' }}>{x.gold[i] == null ? '' : num(x.gold[i]!, lang)}</Head>
                </View>
              ))}
            </Card>
            <Card>
              <Fact label={t.gpm} value={num(x.gpm, lang)} />
              <Fact label={t.xpm} value={num(x.xpm, lang)} />
              <Fact label={t.stacks} value={dec(x.stacks, lang)} />
              <Fact label={t.neutrals} value={num(x.neutrals, lang)} />
              <Tx size={13} color={c.dim}>{`${t.posName[Number(pos)]}. ${sample(x.n)}`}</Tx>
            </Card>
          </>
        ) : <NoData title={t.noData} why={few(MIN.farm)} />}
      </Section>
      {x ? (
        <Section title={t.goldFrom}>
          <Card style={{ gap: 12 }}>
            {Object.entries(x.src).filter(([, v]) => v >= 0.01).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
              <View key={k} style={{ gap: 5 }}>
                <View style={s.between}><Tx>{(t.goldSrc as Record<string, string>)[k] ?? k}</Tx><Tx bold>{pct(v, lang, 0)}</Tx></View><Bar v={v} />
              </View>
            ))}
            <Tx size={13} color={c.dim}>{`${t.posName[Number(pos)]}. ${sample(x.n)}`}</Tx>
          </Card>
        </Section>
      ) : null}
      <Section title={t.itemClock} note={t.itemClockNote(who)}>
        {b.plan && big.length ? (
          <Card>
            {big.map((e) => (
              <View key={e.k} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Head size={24} style={{ width: 30, textAlign: 'right' }}>{clock(e.at)}</Head><ItemArt k={e.k} />
                <Tx style={{ flex: 1 }}>{iname(e.k)}</Tx>
                <Tx size={14} color={c.dim}>{t.of(num(e.n, lang), num(b.plan!.n, lang))}</Tx>
              </View>
            ))}
            <Tx size={13} color={c.dim}>{sample(b.plan.n)}</Tx>
          </Card>
        ) : <NoData title={t.noData} why={few(MIN.proGames)} />}
      </Section>
      <Section title={t.byLen} note={t.byLenNote} stamp={<Stamp n={total(d?.br)[0]} of={t.stampOf(hero.name)} />}>
        {d?.len?.length ? <HalfBars rows={d.len.map(([from, n, w], i, a) => ({ label: a[i + 1] ? `${from}\u2013${a[i + 1][0]} ${t.minutes}` : `${from}+ ${t.minutes}`, wr: n >= MIN.length ? w / n : null, n }))} /> : <NoData title={t.noData} />}
      </Section>
    </>
  );
}
