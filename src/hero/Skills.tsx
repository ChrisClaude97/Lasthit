import { useState } from 'react';
import { View } from 'react-native';
import { MIN } from '../config';
import { letterOf, Skill } from '../art';
import { Ladder } from '../Ladder';
import { STATS } from '../creators';
import { c, Card, Chip, NoData, num, pct, s, Section, Tx } from '../ui';
import { useHero, type TabProps } from './shared';
import { useSameOrder } from './same';
import { SITUATIONAL } from './Situational';
import Talents from './Talents';

export default function Skills({ hero, to }: TabProps) {
  const { b: all, t, lang, both, few, snap, side, role, who } = useHero(hero), [pick, setPick] = useState(0), same = useSameOrder(hero, side, role);
  const builds = all.builds ?? [], b = builds[pick] ?? builds[0];
  /** Everything taken at one level, together. Only Invoker takes two points at some levels. */
  const steps = (b?.order ?? []).reduce<NonNullable<typeof b>['order'][]>((a, o) => { const last = a[a.length - 1]; if (last?.[0][0] === o[0]) last.push(o); else a.push([o]); return a; }, []);
  return (
    <>
      <Section title={t.build} note={b ? t.buildNote : undefined}>
        {b ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{builds.map((x, i) => <Chip key={i} label={`${i ? t.alt : t.main}: ${num(x.n, lang)} ${t.games}`} on={x === b} onPress={() => setPick(i)} />)}</View>
            {b.tot > builds.reduce((a, x) => a + x.n, 0) ? <Tx testID="other-orders" size={14} color={c.dim}>{t.otherOrders(num(b.tot, lang), builds.map((x) => num(x.n, lang)), num(b.tot - builds.reduce((a, x) => a + x.n, 0), lang))}</Tx> : null}
            <Tx color={c.dim}>{`${t.patch} ${snap.patch.latest}. ${t.buildShare(num(b.n, lang), num(b.tot, lang), pct(b.n / b.tot, lang, 0), who)}. ${t.buildWon(num(b.w, lang), num(b.n, lang), pct(b.w / b.n, lang, 0))}.`}</Tx>
            <Ladder hero={hero} by="data" size={46} order={b.order.map((o) => letterOf(hero, o[1])).join('')} foot={(i) => { const [, , took, got] = b.order[i]; return got ? `${Math.round((100 * took) / got)}%` : ''; }} />
            {same && b === builds[0] ? <Tx testID="same-order" size={14}>{same}</Tx> : null}
            {b.order.some((o) => o[1] === STATS) ? <Tx size={14} color={c.dim}>{t.statsNote}</Tx> : null}
          </>
        ) : <NoData title={t.noData} why={few(MIN.build)} />}
      </Section>
      <Talents hero={hero} />
      {b ? (
        <Section title={t.whenUp}>
          <Card style={{ gap: 4 }}>
            {hero.ab.map((a) => (
              <View key={a.key} style={[s.line, { minHeight: 64 }]}>
                <Skill a={a} size={48} />
                <View style={{ flex: 1 }}>
                  <Tx bold>{a[lang]}</Tx>
                  {both && a.en !== a.es ? <Tx size={13} color={c.dim}>{a.en}</Tx> : null}
                  <Tx size={14} color={c.dim}>{b.order.some((o) => o[1] === a.id) ? `${t.levels} ${steps.map((g) => [g[0][0], g.filter((o) => o[1] === a.id).length]).filter(([, n]) => n).map(([l, n]) => (n > 1 ? t.pointsAt(l, n) : l)).join(', ')}` : a.own ? t.innate : t.notSkilled}</Tx>
                </View>
              </View>
            ))}
          </Card>
          {to ? <View style={{ flexDirection: 'row' }}><Chip label={t.va.see} onPress={() => to(SITUATIONAL)} /></View> : null}
        </Section>
      ) : null}
    </>
  );
}
