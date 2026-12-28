import { View } from 'react-native';
import { MIN } from '../config';
import { ItemArt } from '../art';
import { items } from '../store';
import { goldRows, total } from '../stats';
import { Bar, c, Card, clock, dec, Fact, Head, NoData, num, pct, s, Section, shown, Tx } from '../ui';
import { HalfBars, useHero, type TabProps } from './shared';
import { NeutralWay } from './Neutrals';
import { Lap } from '../map/Lap';
import { Todo, type Do } from './Todo';
import { Stamp } from '../Stamp';
import { useBigSum } from '../bigSum';

const MARK = [5, 10, 15, 20, 25, 30];
export default function Farm({ hero }: TabProps) {
  const { d, b, side, who, t, lang, iname, few, sample } = useHero(hero), bigSum = useBigSum(), plan = b.plan, x = b.farm, pos = b.role;
  const big = plan ? [...plan.early, ...plan.core].filter((e) => items[e.k].c >= 1000).sort((x, y) => x.at - y.at) : [];
  const w = t.tc.farm, lh = (i: number) => (x?.lh[i] == null ? '' : num(x.lh[i]!, lang)), first = b.big, of = (k: string) => pct(x!.src[k] ?? 0, lang, 0), from = (k: string) => x?.src[k] ?? 0;
  const src = goldRows(x?.src ?? {}), sum = src.reduce((a, [, v]) => a + shown(v, 0), 0), all = total(d?.br)[0];
  // What to do, from the numbers right below.
  const todo: Do[] = x ? [
    ...(pos <= 3 && lh(1) && lh(3) ? [{ what: w.pace(lh(1), lh(3)), why: w.paceWhy(hero.name, num(x.n, lang)) }] : []),
    ...(from('neutral') >= 0.15 ? [{ what: w.camps(of('neutral')), why: w.campsWhy }] : []), ...(from('lane') >= 0.3 && from('neutral') < 0.3 ? [{ what: w.waves(of('lane')), why: w.wavesWhy }] : []), ...(from('hero') >= 0.25 ? [{ what: w.kills(of('hero')), why: w.killsWhy }] : []),
    ...(first ? [{ what: w.item(iname(first.k), clock(first.at)), why: `${bigSum(first, b.n, who)} ${w.itemWhy}` }] : []),
    ...(x.stacks >= 1 ? [{ what: w.stack(dec(x.stacks, lang)), why: w.stackWhy }] : []),
  ] : [];
  return (
    <>
      {x ? <Todo list={todo} sample={sample(x.n)} /> : null}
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
              <Tx size={13} color={c.dim}>{sample(x.n)}</Tx>
            </Card>
          </>
        ) : <NoData title={t.noData} why={few(MIN.farm)} />}
      </Section>
      {x ? (
        <Section title={t.goldFrom}>
          <Card style={{ gap: 12 }}>
            {src.map(([k, v]) => (
              <View key={k} style={{ gap: 5 }}>
                <View style={s.between}><Tx>{k === 'rest' ? t.cs.farm.rest : (t.goldSrc as Record<string, string>)[k] ?? k}</Tx><Tx bold>{pct(v, lang, 0)}</Tx></View><Bar v={v} />
              </View>
            ))}
            <Tx testID="gold-sum" size={13} color={c.dim}>{`${sum === 100 ? '' : `${t.au.roundGold(sum)} `}${sample(x.n)}`}</Tx>
          </Card>
        </Section>
      ) : null}
      {pos <= 3 ? <Lap /> : null}
      <NeutralWay hero />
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
      <Section title={t.au.lenTitle} note={side === 'pro' ? t.au.lenPro(num(all, lang), hero.name) : t.au.lenNote(num(all, lang), hero.name, num(b.n, lang), t.posName[pos], num(MIN.length, lang))} stamp={<Stamp n={all} of={t.stampOf(hero.name)} />}>
        {d?.len?.length ? <HalfBars min={MIN.length} rows={d.len.map(([from, n, w], i, a) => ({ label: a[i + 1] ? `${from}\u2013${a[i + 1][0]} ${t.minutes}` : `${from}+ ${t.minutes}`, wr: n >= MIN.length ? w / n : null, n }))} /> : <NoData title={t.noData} />}
      </Section>
    </>
  );
}
