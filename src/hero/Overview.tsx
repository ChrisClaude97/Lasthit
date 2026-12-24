import { View } from 'react-native';
import { MIN } from '../config';
import { rate, total, trend } from '../stats';
import { Attribute, ItemArt, ItemName, letterOf, Point, Role } from '../art';
import { items } from '../store';
import { useNav } from '../nav';
import { useAims } from './Aims';
import { Jump, usePlaces } from './Jump';
import { Kit } from './Kit';
import { Todo } from './Todo';
import { Bar, c, Card, Chip, clock, day, Fact, Head, NoData, num, pct, pts, s, Section, Tx, wrColor } from '../ui';
import { ChangesCard } from './Changes';
import { SituationalCard } from './Situational';
import { Pending, useHero, type TabProps } from './shared';
import Talents from './Talents';

export default function Overview({ hero, to }: TabProps) {
  const { d, b, side, role, who, whoAll, t, lang, both, snap, few, iname, sample, late } = useHero(hero), { go } = useNav();
  const build = b.builds?.[0], plan = b.plan, pos = b.pos, all = total(d?.br), wr = rate(all, MIN.bracket), tr = trend(snap, hero.id);
  const ult = build?.order.find((o) => o[1] === hero.ab[3].id), pro = snap.sources.pro.matches, steps = b.steps;
  // Some games come without the detail that tells the position.
  const known = (b.now?.pos ?? []).reduce((a, r) => a + r[1], 0), lost = b.all - known, here = pos?.find((p) => p.pos === role), row = b.now?.pos?.find((r) => r[0] === role);
  const goals = useAims(hero, side, role), at = usePlaces(), first = b.big, others = (b.now?.pos ?? []).filter((r) => r[1] && !pos?.some((p) => p.pos === r[0])).sort((x, y) => y[1] - x[1]), rest = others.reduce((a, r) => a + r[1], 0);
  return (
    <>
      <Jump role={role} at={at} />
      <Card style={{ backgroundColor: c.raised, gap: 14 }}>
        <Head h={2} size={25}>{t.glance}</Head>
        {build ? (
          <>
            <View style={{ gap: 6 }}>
              <Tx size={14} color={c.dim}>{t.first5}</Tx>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {build.order.slice(0, 5).map(([, id], i) => <Point key={i} hero={hero} k={letterOf(hero, id)} size={48} />)}
              </View>
              {ult ? <Tx bold>{t.ultAt(ult[0])}</Tx> : null}
              <Tx size={13} color={c.dim}>{`${t.patch} ${snap.patch.latest}. ${t.buildShare(num(build.n, lang), num(build.tot, lang), pct(build.n / build.tot, lang, 0), who)}.`}</Tx>
            </View>
          </>
        ) : <NoData title={`${t.build}: ${t.noData.toLowerCase()}`} why={few(MIN.build)} />}
        {plan ? (
          <>
            <View style={{ gap: 2 }}>
              <Tx size={14} color={c.dim}>{t.startWith}</Tx>
              <View style={{ gap: 7, paddingTop: 4 }}>{plan.start.slice(0, 5).map((e) => <ItemName key={e.k} k={e.k} w={38} size={16} />)}</View>
            </View>
            <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
            {first ? <View testID="first-big" style={{ gap: 2 }}><Tx size={14} color={c.dim}>{t.pl.big}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><ItemArt k={first.k} w={48} /><Tx bold style={{ flex: 1 }}>{t.itemAt(iname(first.k), clock(first.at))}</Tx></View><Tx size={13} color={c.dim}>{t.pl.bigNote(num(first.n, lang), num(first.of, lang), role <= 3)}</Tx></View> : null}
          </>
        ) : <NoData title={`${t.itemsStart}: ${t.noData.toLowerCase()}`} why={few(MIN.proGames)} />}
      </Card>
      {role ? <View ref={at.aims}><Todo title={t.ro.aims(t.posName[role])} list={goals} sample={sample(b.n)} /></View> : null}
      <Kit hero={hero} />
      <View ref={at.talents}><Talents hero={hero} /></View>
      <View ref={at.situ}><SituationalCard hero={hero} to={to} /></View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {([[t.wr, wr, true, t.stamp(snap.patch.latest, num(all[0], lang), ` ${t.ct.withResult}`)], [t.pr, all[0] / snap.sources.ranked.matches, false, t.stampPick(snap.patch.latest, num(all[0], lang), num(snap.sources.ranked.matches, lang))]] as const).map(([label, v, tone, from]) => (
          <Card key={label} style={{ flex: 1, gap: 2 }}>
            <Tx size={14} color={c.dim}>{label}</Tx>
            {v === null ? <Tx bold color={c.dim}>{t.noData}</Tx> : <Head size={36} color={tone ? wrColor(v) : c.ink}>{pct(v, lang)}</Head>}
            <Tx testID="stamp" size={13} color={c.dim}>{`${from}${late ? `, ${t.maybe}` : ''}.`}</Tx>
            <Tx size={13} color={c.dim}>{`(${t.ro.everywhere})`}</Tx>
          </Card>
        ))}
      </View>
      {here && here.wr !== null && row ? <Tx testID="role-won">{t.ro.won(t.posName[role], num(row[2], lang), num(row[1], lang), pct(here.wr, lang))}</Tx> : null}
      {steps?.length ? (
        <View ref={at.plan}><Section title={t.plan} note={t.planNote}>
          <Card style={{ gap: 12 }}>
            {steps.map((r, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                <Head size={24} style={{ width: 30, textAlign: 'right' }}>{clock(r.at)}</Head>
                {r.kind === 'lh' ? <View style={{ width: 44, alignItems: 'center' }}><Role of="Carry" size={22} /></View> : <ItemArt k={r.kind === 'item' ? r.k! : 'ward_observer'} />}
                <View style={{ flex: 1 }}>
                  <Tx>{r.kind === 'item' ? iname(r.k!) : r.kind === 'lh' ? t.planLh(num(r.n!, lang)) : t.planWard}</Tx>
                  {r.kind === 'item' && both && items[r.k!].en !== items[r.k!].es ? <Tx size={13} color={c.dim}>{items[r.k!].en}</Tx> : null}
                </View>
              </View>
            ))}
            <Tx size={13} color={c.dim}>{sample(plan!.n)}</Tx>
          </Card>
        </Section></View>
      ) : null}
      <Section title={t.byPos(whoAll)} note={t.posNote}>
        {pos ? (
          <View style={{ gap: 10 }}>
            {pos.map((p) => (
              <View key={p.pos} style={{ gap: 4 }}>
                <View style={s.between}>
                  <Role of={p.pos} size={18} color={c.ink} /><Tx bold>{t.posName[p.pos]}</Tx>
                  <Tx size={14} color={c.dim} style={{ flex: 1, textAlign: 'right' }}>{`${pct(p.share, lang, 0)}, ${num(p.n, lang)} ${t.games}${p.wr === null ? '' : `, ${t.wr.toLowerCase()} ${pct(p.wr, lang)}`}`}</Tx>
                </View>
                <Bar v={p.share} back={c.card} />
              </View>
            ))}
            {rest ? <View testID="pos-others" style={{ gap: 2 }}><View style={s.between}><Tx bold>{t.pl.count.others}</Tx><Tx size={14} color={c.dim}>{`${pct(rest / known, lang, 0)}, ${num(rest, lang)} ${t.games}`}</Tx></View><Tx size={14} color={c.dim}>{t.pl.count.othersWhy(others.map((r) => `${t.posName[r[0]]} ${num(r[1], lang)}`).join(', '))}</Tx></View> : null}
            <Tx size={13} color={c.dim}>{`${t.sampleOf(num(known, lang), snap.patch.latest, whoAll)}.${lost > 0 ? ` ${t.posLost(lost)}` : ''}`}</Tx>
          </View>
        ) : <NoData title={t.noData} why={few(MIN.position)} />}
        {side === 'pro' && d?.ban ? <Tx color={c.dim}>{`${t.patch} ${snap.patch.latest}: ${t.pickPro.toLowerCase()} ${pct(d.ban[1] / pro, lang)}, ${t.banRate.toLowerCase()} ${pct(d.ban[0] / pro, lang)} ${t.ofPro} (${num(pro, lang)}).`}</Tx> : null}
      </Section>
      <View style={{ flexDirection: 'row' }}><Chip label={t.me.compareWith(hero.name)} onPress={() => go({ k: 'compare', a: hero.id })} /></View>
      <ChangesCard hero={hero} />
      <Section title={t.profile} note={t.profileNote}>
        <View style={{ gap: 8 }}>
          <Fact label={t.attribute} value={t.attr[hero.attr]} icon={<Attribute attr={hero.attr} size={22} />} />
          <Fact label={t.complexity} value={t.cx[hero.cx]} />
          {[...hero.roles].sort((a, b) => b[1] - a[1]).map(([role, n]) => (
            <View key={role} style={s.between}>
              <View style={{ width: 22, alignItems: 'center' }}><Role of={role} size={20} color={c.ink} /></View><Tx style={{ flex: 1 }}>{(t.roles as Record<string, string>)[role] ?? role}</Tx>
              <View accessibilityLabel={`${n}/3`} style={{ flexDirection: 'row', gap: 5 }}>
                {[1, 2, 3].map((i) => <View key={i} style={{ width: 30, height: 10, borderRadius: 3, backgroundColor: i <= n ? c.ink : c.card }} />)}
              </View>
            </View>
          ))}
        </View>
      </Section>
      <Section title={t.trend}>
        {tr ? (
          <View style={{ gap: 2 }}>
            <Head size={30} color={!tr.solid ? c.ink : tr.delta > 0 ? c.good : c.bad}>{`${pts(tr.delta, lang)} ${t.points} ${t.since} ${day(Date.parse(`${tr.cut}T12:00:00`) / 1000, lang)}`}</Head>
            <Tx size={14} color={c.dim}>{`${tr.solid ? '' : `${t.noise}. `}${t.trendDays(snap.patch.latest)} ${t.me.roseLine(pct(tr.a[1] / tr.a[0], lang), num(tr.a[0], lang), pct(tr.b[1] / tr.b[0], lang), num(tr.b[0], lang), day(Date.parse(`${tr.cut}T12:00:00`) / 1000, lang))}`}</Tx>
          </View>
        ) : <NoData title={t.noData} why={t.trendNo} />}
      </Section>
      <Pending title={t.editorial} />
    </>
  );
}
