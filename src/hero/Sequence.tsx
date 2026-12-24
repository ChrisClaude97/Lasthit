import { View } from 'react-native';
import { skillsOf } from '../stats';
import { items } from '../store';
import type { Hero } from '../types';
import { ItemArt, Skill } from '../art';
import { c, Card, clock, dec, Fact, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { chain, type Step } from './chain';
import { useHero } from './shared';

/** A gap closer that most of its games buy goes before the first skill. */
const BLINKS = ['blink', 'overwhelming_blink', 'swift_blink', 'arcane_blink'], MOST = 0.4;
/** The combo in order, with the second of each step. Everything is worked out from Valve's times and from the skills that really deal this hero's damage: see chain.ts. */
export function Sequence({ hero }: { hero: Hero }) {
  const { b, t, lang, snap } = useHero(hero), w = t.tc.combo, x = chain(hero, (a) => b.dmg?.by.find(([k]) => k === String(a.id))?.[1] ?? 0), sec = (n: number) => dec(n, lang, 2);
  const asleep = skillsOf(hero).find((a) => a.ctl?.e === 'sleep'), sleep = asleep ? w.sleep(asleep[lang], sec(asleep.ctl!.s.at(-1)!)) : null;
  if (!x) return <Section title={w.title}><NoData title={hero.more ? w.orbs(hero.name) : w.none(hero.name)} why={hero.more ? w.orbsWhy : `${sleep ? `${sleep} ` : ''}${w.noneWhy}`} /></Section>;
  const plan = b.plan, dag = plan ? [...plan.early, ...plan.core].find((e) => BLINKS.includes(e.k) && e.n / plan.n >= MOST) : undefined;
  const says = ({ a, cast, what, at, until, waits }: Step) => {
    const e = a.ctl && until !== null ? w.holds(`${t.effect[a.ctl.e]}${a.ctl.max ? ` ${t.upTo}` : ''}`, sec(a.ctl.s.at(-1)!), sec(at + (cast ?? 0)), sec(until)) : null, one = a.ctl && until !== null && a.ctl.s.length > 1 ? w.atOne(sec(a.ctl.s[0])) : null;
    return { e: e ? `${e}${one ? ` (${one})` : ''}.` : null, how: [cast === null ? w.noCast : w.cast(sec(cast)), a.rng ? w.range(num(a.rng.at(-1)!, lang)) : a.t === 'none' ? w.near : null, a.dt ? t.dmgType[a.dt].toLowerCase() : null].filter(Boolean).join(', '), tip: what === 'channel' ? w.channel : waits ? w.waits : null };
  };
  return (
    <Section title={w.title} note={w.note(snap.patch.latest)}>
      <Card testID="sequence" style={{ gap: 14 }}>
        {dag ? <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Tx size={14} bold color={c.dim} style={{ width: 54 }}>{w.before}</Tx><ItemArt k={dag.k} w={48} /><Tx style={{ flex: 1 }}>{w.blink(items[dag.k][lang], pct(dag.n / plan!.n, lang, 0), num(plan!.n, lang), clock(dag.at))}</Tx></View> : null}
        {x.steps.map((y, i) => { const z = says(y); return (
          <View key={y.a.id} testID="step" style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 54 }}><Head size={24} accessibilityRole="none">{`${i + 1}`}</Head><Tx size={13} bold color={c.hot}>{w.second(sec(y.at))}</Tx></View>
            <Skill a={y.a} size={48} />
            <View style={{ flex: 1, gap: 2 }}><Tx bold>{y.a[lang]}</Tx>{z.e ? <Tx size={15} bold color={c.good}>{z.e}</Tx> : null}{z.tip ? <Tx size={14}>{z.tip}</Tx> : null}<Tx size={14} color={c.dim}>{z.how}</Tx></View>
          </View>
        ); })}
        <View style={{ height: 1, backgroundColor: c.line }} />
        {x.held ? <Fact label={w.held} value={w.second(sec(x.held))} /> : <Tx size={14}>{w.closes}</Tx>}
        <Fact label={w.out} value={w.second(sec(x.out))} />
        {x.held && x.left ? <Fact label={w.left} value={w.second(sec(x.left))} /> : null}
        {x.mana ? <Fact label={w.mana} value={num(x.mana, lang)} /> : null}
        <View style={{ gap: 2 }}><Tx size={14} color={c.dim}>{w.bkb}</Tx><Tx size={15}>{x.through.length === 0 ? w.bkbNone : x.through.length === x.steps.length ? w.bkbAll : w.bkbSome(x.through.map((a) => a[lang]).join(', '))}</Tx></View>
        {sleep ? <Tx size={14}>{sleep}</Tx> : null}
        <Tx size={13} color={c.dim}>{w.how}</Tx>
      </Card>
    </Section>
  );
}
