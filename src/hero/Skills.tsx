import { useState } from 'react';
import { View } from 'react-native';
import { MIN } from '../config';
import { letterOf, Point, Skill, Talent } from '../art';
import { STATS } from '../creators';
import { Bar, c, Card, Chip, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { From, Pending, useHero, type TabProps } from './shared';

export default function Skills({ hero }: TabProps) {
  const { b: all, t, lang, few, sample, snap, oldPatch } = useHero(hero), [pick, setPick] = useState(0);
  const builds = all.builds?.v ?? [], old = !!all.builds?.old, b = builds[pick] ?? builds[0], tal = all.tal;
  const keyOf = (id: number) => hero.ab.find((a) => a.id === id)?.key;
  return (
    <>
      <Section title={t.build} note={b ? t.buildNote : undefined}>
        {b ? (
          <From old={old}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{builds.map((x, i) => <Chip key={i} label={`${i ? t.alt : t.main}: ${num(x.n, lang)} ${t.games}`} on={x === b} onPress={() => setPick(i)} />)}</View>
            <Tx color={c.dim}>{`${t.patch} ${old ? oldPatch : snap.patch.id}. ${t.buildShare(num(b.n, lang), num(b.tot, lang), pct(b.n / b.tot, lang, 0))}. ${t.buildWon(num(b.w, lang), num(b.n, lang), pct(b.w / b.n, lang, 0))}.`}</Tx>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {b.order.map(([lvl, id, took, got], i) => (
                <View key={i} accessibilityLabel={`${t.level} ${lvl}: ${id === STATS ? t.stats : keyOf(id) ?? t.talents}`} style={{ width: 46, alignItems: 'center', gap: 2 }}>
                  <Tx size={13} color={c.dim}>{lvl}</Tx>
                  <Point hero={hero} k={letterOf(hero, id)} size={46} />
                  <Tx size={13} color={c.dim}>{got ? `${Math.round((100 * took) / got)}%` : ''}</Tx>
                </View>
              ))}
            </View>
            <Card style={{ gap: 4 }}>
              {hero.ab.map((a) => (
                <View key={a.key} style={[s.line, { minHeight: 64 }]}>
                  <Skill a={a} size={48} />
                  <View style={{ flex: 1 }}>
                    <Tx bold>{a[lang]}</Tx>
                    {lang === 'es' && a.en !== a.es ? <Tx size={13} color={c.dim}>{a.en}</Tx> : null}
                    <Tx size={14} color={c.dim}>{b.order.some((o) => o[1] === a.id) ? `${t.levels} ${b.order.filter((o) => o[1] === a.id).map((o) => o[0]).join(', ')}` : t.notSkilled}</Tx>
                  </View>
                </View>
              ))}
            </Card>
            {b.order.some((o) => o[1] === STATS) ? <Tx size={14} color={c.dim}>{t.statsNote}</Tx> : null}
            {builds.length > 1 ? <Pending title={t.whenAlt} /> : null}
          </From>
        ) : <NoData title={t.noData} why={few(MIN.build)} />}
      </Section>
      <Section title={t.talents}>
        {tal.some((x) => x.v.n >= MIN.talentTier) ? (
          <View style={{ gap: 12 }}>
            {[...tal].reverse().map(({ v: tier, old }) => {
              const chg = all.was?.chg.tal[tier.level], none = tier.n < MIN.talentTier;
              return (
                <From key={tier.level} old={old}>
                  <Card style={{ gap: 10 }}>
                    <View style={s.between}><Head size={24}>{`${t.level} ${tier.level}`}</Head></View>
                    {tier.sides.map((x) => {
                      const top = x.share !== null && x.share > 0.5;
                      return (
                        <View key={x.t.id} style={{ gap: 5 }}>
                          <View style={[s.between, { gap: 10 }]}>
                            <Talent hero={hero} t={x.t} size={34} /><Tx bold={top} style={{ flex: 1 }} color={top ? c.ink : c.dim}>{x.t[lang]}</Tx>
                            <Tx bold={top} color={top ? c.ink : c.dim}>{x.share === null ? '' : pct(x.share, lang, 0)}</Tx>
                          </View>
                          {none ? null : <><Bar v={x.share ?? 0} color={top ? undefined : c.dim} />
                            <Tx size={13} color={c.dim}>{`${t.of(num(x.n, lang), num(tier.n, lang))}. ${t.wr}: ${x.wr === null ? t.noData.toLowerCase() : pct(x.wr, lang, 0)}`}</Tx></>}
                        </View>
                      );
                    })}
                    {none ? <Tx size={13} color={c.dim}>{`${t.noData}. ${chg === 'r' ? t.talSwap(snap.patch.id, oldPatch) : few(MIN.talentTier)}`}</Tx>
                      : <Tx size={13} color={c.dim}>{`${sample(tier.n, old)}${old && chg === 'c' ? ` ${t.talTuned(snap.patch.id)}` : ''}`}</Tx>}
                  </Card>
                </From>
              );
            })}
          </View>
        ) : <NoData title={t.noData} why={few(MIN.talentTier)} />}
      </Section>
    </>
  );
}
