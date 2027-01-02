import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt, Portrait, Talent } from '../art';
import { learned, lift, talentsVs } from '../build';
import { viewOf } from '../pick';
import { meText } from '../me/text';
import { useSlip } from '../me/use';
import { MIN } from '../config';
import { Button } from '../creators/parts';
import { Block, Order, TalentVs } from '../draft/Build';
import { nameOf } from '../goods';
import { Chosen } from '../hero/Neutrals';
import { RoleOf, SideOf, useHero } from '../hero/shared';
import { craftedBy, tiersOf } from '../neutral';
import { Me, Places } from '../panel/Lane';
import { host } from '../scan/eye';
import { heroById, items, useStore } from '../store';
import { mmss, useMatch, useNow } from '../timer';
import { c, Card, Head, NoData, num, pct, Row, Section, Tx } from '../ui';
import { drafts } from '../draftText';
import { reason, type Plan } from './coach';
import { against, inside, nextBuys, pieces, type Buy } from './shop';
import { big } from '../ten';
import type { Goods } from '../build';
import type { Hero } from '../types';
import { coachText } from './text';
import { usePlan } from './use';

const who = (id: number) => heroById.get(id)?.name ?? '';
/** One purchase: what it is, when, what it costs, why against these enemies, and the button that takes it off the list. */
function One({ b, first }: { b: Buy; first?: boolean }) {
  const { lang, notes } = useStore(), { match, got } = useMatch(), w = coachText[lang], { x } = b, name = (k: string) => nameOf(k, items, notes)?.[lang] ?? k, p = pieces(x.k, items, (y) => items[y]?.c ?? notes.parts?.[y]?.c), foe = x.proofs.find((y) => typeof y.foe === 'number' && lift(y) > 0)?.foe as number | undefined, n = (v: number) => num(v, lang);
  return (
    <Card testID={`buy-${x.k}`} style={{ gap: 12, ...(first ? { borderWidth: 2, borderColor: c.hot } : {}) }}>
      <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <ItemArt k={x.k} w={first ? 84 : 66} name={name(x.k)} />
        <View style={{ flex: 1, gap: 2 }}><Head h={3} size={first ? 26 : 22}>{name(x.k)}</Head><Tx bold>{`${w.gold(n(b.cost))}. ${b.some ? w.after(mmss(x.at)) : w.at(mmss(x.at))}`}</Tx></View>
        {foe && heroById.has(foe) ? <Portrait hero={heroById.get(foe)!} w={48} r={6} /> : null}
      </View>
      <Tx size={15}>{reason(b, lang, who)}</Tx>
      {p ? <View style={{ gap: 6 }}><Tx size={14} bold color={c.dim}>{w.made}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>{p.l.map((y) => <View key={y.k} accessible accessibilityLabel={`${name(y.k)}${y.q > 1 ? ` x${y.q}` : ''}, ${w.gold(n(y.c))}`} style={{ alignItems: 'center', gap: 2 }}><ItemArt k={y.k} w={40} name={name(y.k)} /><Tx size={13}>{`${n(y.c)}${y.q > 1 ? ` x${y.q}` : ''}`}</Tx></View>)}{p.recipe > 0 ? <Tx size={14}>{w.recipe(n(p.recipe))}</Tx> : null}</View></View> : items[x.k].of.length ? null : <Tx size={14} color={c.dim}>{w.whole}</Tx>}
      {match ? <Button tone="plain" label={w.have} onPress={() => got(x.k, true)} /> : null}
    </Card>
  );
}
/** What the player has, as they said it or as their own slots show it. */
function Got() {
  const { lang, notes } = useStore(), { match, got } = useMatch(), w = coachText[lang], l = (match?.got ?? []).filter((k) => items[k]); if (!l.length) return null;
  return <View testID="got" style={{ gap: 8 }}><Tx bold color={c.dim}>{w.got}</Tx><Row>{l.map((k) => { const name = nameOf(k, items, notes)?.[lang] ?? k; return <Pressable key={k} accessibilityRole="button" accessibilityLabel={w.drop(name)} onPress={() => got(k, false)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 8, borderRadius: 10, borderWidth: 1, borderColor: c.line, opacity: pressed ? 0.6 : 1 })}><ItemArt k={k} w={34} name={name} /><Tx size={14} color={c.dim}>✕</Tx></Pressable>; })}</Row></View>;
}
/** LastHit's suggestion failed twice or more in their own games with this hero in this position: another item of the same guide goes next to it. */
function Learned({ hero, role, g }: { hero: Hero; role: number; g: Goods }) {
  const { side } = useHero(hero), { lang, notes, snap } = useStore(), l = viewOf(snap, hero.id, side, role)?.items, x = useSlip(hero.id, role), told = [...g.early, ...g.kit, ...g.core, ...g.vs].map((y) => y.k), all = l?.n ?? 0;
  const other = x && x[0] >= 2 ? (l?.list ?? []).filter((y) => big(y[0], items) && y[1] >= MIN.item && y[1] / all >= 0.1 && !told.some((k) => k === y[0] || inside(k, y[0], items) || inside(y[0], k, items))).sort((p, q) => q[1] - p[1])[0] : undefined; if (!x || !other) return null;
  return <Card testID="learned" style={{ gap: 8, borderLeftWidth: 4, borderLeftColor: c.fresh }}><Tx>{meText[lang].slip(...x)}</Tx><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><ItemArt k={other[0]} w={48} name={nameOf(other[0], items, notes)?.[lang] ?? other[0]} /><Tx style={{ flex: 1 }} bold>{meText[lang].one.other(nameOf(other[0], items, notes)?.[lang] ?? other[0], pct(other[1] / all, lang, 0), side === 'pro' ? 'pro' : '7k+', num(other[1], lang))}</Tx></View></Card>;
}
function List({ plan }: { plan: Plan }) {
  const { t, lang, foes, notes, snap } = useStore(), { b, role, few, sample } = useHero(plan.hero), { match } = useMatch(), w = coachText[lang], dw = drafts[lang], { hero, side, g } = plan, t10 = useNow(match, (v) => 10 * Math.floor(v / 10)), at = match ? t10 : -60, got = match?.got ?? [], knows = got.length > 0, n = (v: number) => num(v, lang);
  const l = g ? nextBuys(g, items, got, at, knows, 3, plan.late) : [], more = g ? against(g, items, got).filter((x) => !l.some((y) => y.x.k === x.k)).slice(0, 4) : [], team = useMemo(() => foes.filter((id) => heroById.has(id)), [foes]), names = team.map(who).join(', ');
  const skills = useMemo(() => ({ x: learned(snap, hero, side, role, team), tal: talentsVs(snap, hero, side, role, team) }), [snap, hero, side, role, team]), tal = b.tal.flatMap((y) => { const z = y.sides.find((q) => q.share !== null && q.share >= 0.5); return z ? [{ level: y.level, n: y.n, x: z }] : []; });
  const tiers = tiersOf(notes), made = craftedBy(b, tiers), i = tiers.reduce((a, y, j) => (y.at <= Math.max(at, 0) ? j : a), -1), crafted = made?.t.find((y) => y.tier === i + 1), after = tiers[i + 1];
  return (
    <>
      <View style={{ gap: 10 }}><Me hero={hero} note={g ? t.sample(n(g.n)) : few(MIN.item)} /><Places hero={hero} role={role} /></View>
      {at < 60 && g?.start.length ? <Section title={w.start} note={w.startNote(n(g.gold))}><Card style={{ gap: 12 }}><Tx bold>{lang === 'es' ? 'Mejor opción' : 'Best option'}</Tx><View testID="buy-start" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{g.start.map((x) => <View key={x.k} style={{ alignItems: 'center', gap: 2, width: 62 }}><ItemArt k={x.k} w={54} name={nameOf(x.k, items, notes)?.[lang] ?? x.k} /><Tx size={14} bold>{x.q ? `x${x.q}` : ' '}</Tx></View>)}</View>{g.altStart ? <><Tx bold>{lang === 'es' ? `Opcional · ${n(g.altStart.gold)} de oro` : `Optional · ${n(g.altStart.gold)} gold`}</Tx><View testID="buy-start-alt" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{g.altStart.l.map((x) => <View key={x.k} style={{ alignItems: 'center', gap: 2, width: 62 }}><ItemArt k={x.k} w={54} name={nameOf(x.k, items, notes)?.[lang] ?? x.k} /><Tx size={14} bold>{x.q ? `x${x.q}` : ' '}</Tx></View>)}</View></> : <Tx size={14} color={c.dim}>{lang === 'es' ? 'Opcional: SIN DATO en este rol.' : 'Optional: NO DATA in this role.'}</Tx>}{plan.firstPoint ? <Tx testID="buy-start-spell" bold>{lang === 'es' ? `Nivel 1: sube ${plan.firstPoint.a.en} (${Math.round((100 * plan.firstPoint.n) / plan.firstPoint.tot)} %)` : `Level 1: take ${plan.firstPoint.a.en} (${Math.round((100 * plan.firstPoint.n) / plan.firstPoint.tot)}%)`}</Tx> : <Tx size={14} color={c.dim}>{lang === 'es' ? 'Nivel 1: SIN DATO en este rol.' : 'Level 1: NO DATA in this role.'}</Tx>}</Card></Section> : null}
      <Section title={w.next} note={team.length ? w.nextNote : w.nextPlain}>
        {!g ? <NoData title={t.noData} why={w.none(n(b.n), MIN.item)} /> : l.length ? l.map((x, j) => <One key={x.x.k} b={x} first={!j} />) : <Card><Tx>{knows ? w.done : w.past}</Tx></Card>}
        {match && g ? <Tx size={14} color={c.dim}>{host?.tips ? w.read : w.tap}</Tx> : null}<Got />
      </Section>
      {g ? <Learned hero={hero} role={role} g={g} /> : null}
      {team.length && g ? <Section title={w.vs} note={more.length ? w.vsNote : undefined}>{more.length ? more.map((x) => <One key={x.k} b={{ x, cost: items[x.k].c, vs: true }} />) : <Tx>{w.noVs}</Tx>}</Section> : null}
      <Section title={w.neutral}>
        <Card style={{ gap: 14 }}>{i < 0 ? null : crafted ? <Chosen x={crafted} most={3} /> : <Tx color={c.dim}>{w.neutralSoon}</Tx>}{after ? <Tx size={14}>{w.neutralNext(i + 2, mmss(after.at))}</Tx> : null}</Card>
      </Section>
      <Card style={{ gap: 22 }}>
        <Order hero={hero} x={skills.x} side={side} pos={role} names={names} all={b.n} />
        {tal.length || skills.tal.length ? <Block title={dw.talents}>
          {tal.map(({ level, n: of, x }) => <View key={level} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Head size={24} style={{ width: 28 }}>{String(level)}</Head><Talent hero={hero} t={x.t} size={30} /><Tx size={15} style={{ flex: 1 }}>{x.t[lang]}</Tx><Tx size={14} bold style={{ textAlign: 'right' }}>{t.cs.draft.tal(pct(x.share!, lang, 0), n(x.n), n(of))}</Tx></View>)}
          {skills.tal.map((x) => <TalentVs key={`${x.id}${x.foe}`} hero={hero} x={x} />)}
        </Block> : null}
        <Tx size={13} color={c.dim}>{sample(b.n)}</Tx>
      </Card>
    </>
  );
}
/** The tab with what to buy next in this match. */
export function Buys({ toDraft }: { toDraft: () => void }) {
  const { lang, t } = useStore(), w = coachText[lang], plan = usePlan();
  if (!plan) return <Card style={{ gap: 12 }}><Tx>{w.noMe}</Tx><Button label={t.pn.toMe} onPress={toDraft} /></Card>;
  return <SideOf.Provider value={plan.side}><RoleOf.Provider value={plan.pos}><View key={plan.pos} testID="buys" style={{ gap: 22 }}><List plan={plan} /></View></RoleOf.Provider></SideOf.Provider>;
}
