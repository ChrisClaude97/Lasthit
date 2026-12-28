import { mainRole } from '../pick';
import { View } from 'react-native';
import { MIN } from '../config';
import { startText } from '../startText';
import { scopeText } from '../scopeText';
import { rate, total, trend } from '../stats';
import { Attribute, Banner, ItemArt, ItemName, letterOf, Point, Role } from '../art';
import { items } from '../store';
import { useNav } from '../nav';
import { useAims } from './Aims';
import { useBigSum } from '../bigSum';
import { Jump, usePlaces } from './Jump';
import { Kit } from './Kit';
import { NeutralBrief } from './Neutrals';
import { Todo } from './Todo';
import { Bar, c, Card, Chip, clock, day, Fact, Head, NoData, num, pct, pts, s, Section, shown, Tx, wrColor } from '../ui';
import { ChangesCard } from './Changes';
import { SituationalCard } from './Situational';
import { Turn } from './Lift';
import { useHero, type TabProps } from './shared';
import { Stand } from './Stand';
import { Gold, Share, TangoLine, useFrom } from './Start';
import { Routes, Week } from './Steps';
import Talents from './Talents';
import { Aghs, BaseStats } from './Teach';
import { WrKey } from '../WrKey';

/** The place of the Items tab. */
const ITEMS = 2;
export default function Overview({ hero, to }: TabProps) {
  const { d, b, side, role, who, whoAll, t, lang, both, snap, few, iname, sample, late } = useHero(hero), { go } = useNav(), bigSum = useBigSum(), from = useFrom();
  const sq = scopeText[lang], build = b.builds?.[0], plan = b.plan, pos = b.pos, all = total(d?.br), wr = rate(all, MIN.bracket), tr = trend(snap, hero.id);
  const ult = build?.order.find((o) => o[1] === hero.ab[3].id), pro = snap.sources.pro.matches, steps = b.steps;
  // Some games come without the detail that tells the position.
  const known = (b.now?.pos ?? []).reduce((a, r) => a + r[1], 0), lost = b.all - known, here = pos?.find((p) => p.pos === role), row = b.now?.pos?.find((r) => r[0] === role);
  const on = (d: string) => day(Date.parse(`${d}T12:00:00`) / 1000, lang), goals = useAims(hero, side, role), at = usePlaces(), first = b.big, later = first ? plan?.by.get(first.k)?.[3] : undefined, others = (b.now?.pos ?? []).filter((r) => r[1] && !pos?.some((p) => p.pos === r[0])).sort((x, y) => y[1] - x[1]), rest = others.reduce((a, r) => a + r[1], 0);
  /** Pro games and wins, in all its positions. */
  const proOf = side === 'pro' ? (b.now?.pos ?? []).reduce((a, r) => [a[0] + r[1], a[1] + r[2]], [0, 0]) : [0, 0];
  /** What the percentages on the screen add up to: each one is rounded, so it can be 99 or 101. */
  const sum = (pos ?? []).reduce((a, p) => a + shown(p.share, 0), 0) + (rest ? shown(rest / known, 0) : 0);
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
              <Tx size={13} color={c.dim}>{`${t.patch} ${snap.patch.latest}. ${t.buildShare(num(build.n, lang), num(build.tot, lang), pct(build.n / build.tot, lang, 0), who)}.${build.tot < b.n ? ` ${t.va.noNine(num(b.n - build.tot, lang))}` : ''}`}</Tx>
            </View>
          </>
        ) : <NoData title={`${t.build}: ${t.noData}`} why={few(MIN.build)} />}
        {plan ? (
          <>
            <View style={{ gap: 2 }}>
              <Tx size={14} color={c.dim}>{t.startWith}</Tx>
              <Gold gold={plan.opens.gold} />
              <View testID="glance-start" style={{ gap: 7, paddingTop: 4 }}>{plan.start.map((e) => <ItemName key={e.k} k={e.k} name={iname(e.k)} extra={`${e.q > 1 ? ` x${e.q}` : ''}${plan.opens.how === 'like' ? `, ${pct(e.share, lang, 0)}` : ''}`} w={38} size={16} />)}</View>
              {plan.opens.how !== 'fit' ? <View style={{ paddingTop: 4 }}><Share same={plan.opens.same} n={plan.opens.n} each={plan.opens.how === 'like'} /></View> : null}
              <TangoLine opens={plan.opens} has={plan.start.some((e) => e.k === 'tango')} />
              <Tx size={13} color={c.dim}>{`${from(plan.opens)}${plan.opens.n && plan.opens.n < plan.n ? ` ${startText[lang].brief(num(plan.opens.n, lang), num(plan.n, lang))}` : ''}`}</Tx>
            </View>
            <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
            {first ? <View testID="first-big" style={{ gap: 2 }}><Tx size={14} color={c.dim}>{t.pl.big}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><ItemArt k={first.k} w={48} /><Tx bold style={{ flex: 1 }}>{t.itemAt(iname(first.k), clock(first.at))}</Tx></View><Tx size={13} color={c.dim}>{bigSum(first, b.n, who)}</Tx>{later && clock(later) !== clock(first.at) ? <Tx testID="two-minutes" size={13} color={c.dim}>{t.ls.items.two(clock(first.at), num(first.n, lang), clock(later))}</Tx> : null}</View> : null}
          </>
        ) : <NoData title={`${t.itemsStart}: ${t.noData}`} why={few(MIN.proGames)} />}
      </Card>
      <View ref={at.stand}><Stand hero={hero} /></View>
      <Routes hero={hero} onSee={to ? () => to(ITEMS) : undefined} />
      <Week hero={hero} brief />
      {role ? <View ref={at.aims}>{goals.length ? <Todo title={t.ro.aims(t.posName[role])} list={goals} sample={sample(b.n)} /> : <Section title={t.ro.aims(t.posName[role])}><NoData title={t.noData} why={t.au.aimsFew(num(b.n, lang), t.posName[role])} /></Section>}</View> : null}
      <Kit hero={hero} />
      <View ref={at.aghs}><Aghs hero={hero} brief onSee={to ? () => to(1) : undefined} /></View>
      <View ref={at.neutral}><NeutralBrief hero={hero} /></View>
      <View ref={at.talents}><Talents hero={hero} /></View>
      <View ref={at.situ}><SituationalCard hero={hero} to={to} /></View>
      {side === 'pro' ? (
        <View testID="pro-wins" style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Card style={{ flex: 1, gap: 2 }}>
              <Tx size={14} color={c.dim}>{t.au.pro.title}</Tx>
              {proOf[0] >= MIN.proGames ? <Head size={36} color={wrColor(proOf[1] / proOf[0])}>{pct(proOf[1] / proOf[0], lang)}</Head> : <Tx bold color={c.dim}>{t.noData}</Tx>}
              <Tx size={13} color={c.dim}>{proOf[0] >= MIN.proGames ? t.au.pro.won(num(proOf[1], lang), num(proOf[0], lang), snap.patch.latest) : t.au.pro.few(num(b.all, lang), MIN.proGames)}</Tx>
              {lost > 0 && proOf[0] >= MIN.proGames ? <Tx testID="pro-unseen" size={13} color={c.dim}>{t.ls.hero.unseen(lost)}</Tx> : null}
              <Tx size={13} color={c.dim}>{`(${t.ro.everywhere})`}</Tx>
            </Card>
            {d?.ban && pro ? <Card style={{ flex: 1, gap: 2 }}><Tx size={14} color={c.dim}>{t.au.pro.pick}</Tx><Head size={36}>{pct(d.ban[1] / pro, lang)}</Head><Tx size={13} color={c.dim}>{t.au.pro.picked(num(d.ban[1], lang), num(pro, lang), snap.patch.latest)}</Tx></Card> : null}
          </View>
          {wr !== null ? <Tx size={14} color={c.dim}>{t.pv.proRate(pct(wr, lang), num(all[0], lang))}</Tx> : null}
        </View>
      ) : <View style={{ flexDirection: 'row', gap: 12 }}>
        {([[t.wr, wr, true, t.stamp(snap.patch.latest, num(all[0], lang), ` ${t.ct.withResult}`)], [t.pr, all[0] / snap.sources.ranked.matches, false, t.stampPick(snap.patch.latest, num(all[0], lang), num(snap.sources.ranked.matches, lang))]] as const).map(([label, v, tone, from]) => (
          <Card key={label} style={{ flex: 1, gap: 2 }}>
            <Tx size={14} color={c.dim}>{label}</Tx>
            {v === null ? <Tx bold color={c.dim}>{t.noData}</Tx> : <Head size={36} color={tone ? wrColor(v) : c.ink}>{pct(v, lang)}</Head>}
            <Tx testID="stamp" size={13} color={c.dim}>{`${from}${late ? `, ${t.maybe}` : ''}.`}</Tx>
            <Tx size={13} color={c.dim}>{`(${t.ro.everywhere})`}</Tx>
          </Card>
        ))}
      </View>}
      <WrKey />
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
            <Turn hero={hero} />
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
                  <Tx size={14} color={c.dim} style={{ flex: 1, textAlign: 'right' }}>{`${pct(p.share, lang, 0)}, ${t.ro.games(num(p.n, lang))}${p.wr === null ? '' : `, ${t.wr.toLowerCase()} ${pct(p.wr, lang)}`}`}</Tx>
                </View>
                <Bar v={p.share} back={c.card} />
              </View>
            ))}
            {rest ? <View testID="pos-others" style={{ gap: 2 }}><View style={s.between}><Tx bold>{t.pl.count.others}</Tx><Tx size={14} color={c.dim}>{`${pct(rest / known, lang, 0)}, ${t.ro.games(num(rest, lang))}`}</Tx></View><Tx size={14} color={c.dim}>{t.pl.count.othersWhy(others.map((r) => `${t.posName[r[0]]} ${num(r[1], lang)}`).join(', '))}</Tx></View> : null}
            <Tx testID="pos-sum" size={13} color={c.dim}>{`${sum === 100 ? '' : `${t.au.round(sum)} `}${t.sampleOf(num(known, lang), snap.patch.latest, whoAll)}.${lost > 0 ? ` ${t.posLost(lost)}` : ''}`}</Tx>
          </View>
        ) : <NoData title={t.noData} why={few(MIN.position)} />}
        {side === 'pro' && d?.ban ? <Tx color={c.dim}>{`${t.patch} ${snap.patch.latest}: ${t.pickPro.toLowerCase()} ${pct(d.ban[1] / pro, lang)}, ${t.banRate.toLowerCase()} ${pct(d.ban[0] / pro, lang)} ${t.ofPro} (${num(pro, lang)}).`}</Tx> : null}
      </Section>
      <View style={{ flexDirection: 'row' }}><Chip label={t.me.compareWith(hero.name)} onPress={() => go({ k: 'compare', a: hero.id, ...(role && role !== mainRole(snap, hero.id, side) ? { pos: role } : {}) })} /></View>
      <ChangesCard hero={hero} />
      <View ref={at.base}><BaseStats hero={hero} /></View>
      <Banner hero={hero}><View style={{ paddingHorizontal: 16, paddingBottom: 14 }}><Head size={34} numberOfLines={2}>{hero.name}</Head></View></Banner>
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
      <Section title={side === 'pro' ? `${t.trend} (7k+)` : t.trend} note={side === 'pro' ? t.ls.hero.trendPro : undefined}>
        {tr ? (
          <View style={{ gap: 2 }}>
            <Tx testID="trend-is" bold size={18}>{`${!tr.solid ? sq.trend.flat : tr.delta > 0 ? sq.trend.up : sq.trend.down}: ${sq.trend.line(pct(tr.a[1] / tr.a[0], lang), pct(tr.b[1] / tr.b[0], lang), num(tr.b[0], lang))}`}</Tx><Tx size={14}>{!tr.solid ? sq.trend.flatWhy : tr.delta > 0 ? sq.trend.upWhy : sq.trend.downWhy}</Tx>
            <Head size={30} color={!tr.solid ? c.ink : tr.delta > 0 ? c.good : c.bad}>{`${pts(tr.delta, lang)} ±${pts(tr.off, lang).slice(1)} ${t.points} ${t.since} ${on(tr.cut)}`}</Head>
            <Tx testID="trend" size={14}>{`${tr.solid ? '' : `${t.noise}. `}${t.au.was(pct(tr.a[1] / tr.a[0], lang), t.ro.games(num(tr.a[0], lang)))} ${t.au.now(pct(tr.b[1] / tr.b[0], lang), t.ro.games(num(tr.b[0], lang)))}`}</Tx>
            <Tx size={14} color={c.dim}>{t.au.lately(snap.patch.latest, on(tr.cut), on(tr.to), on(tr.from), on(tr.end))}</Tx>
            {all[0] > tr.a[0] + tr.b[0] ? <Tx testID="trend-days" size={14} color={c.dim}>{t.au.whole(num(tr.a[0] + tr.b[0], lang), num(all[0], lang), num(all[0] - tr.a[0] - tr.b[0], lang))}</Tx> : null}
          </View>
        ) : <NoData title={t.noData} why={t.trendNo} />}
      </Section>
    </>
  );
}
