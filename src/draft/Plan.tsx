import { General } from '../General';
import { memo, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt, Portrait, Role, Talent } from '../art';
import { Button } from '../creators/parts';
import { drafts } from '../draftText';
import { useAims } from '../hero/Aims';
import { AghsNow } from '../hero/Teach';
import { useNav } from '../nav';
import { rolesIn } from '../pick';
import { gamePlan, heroPlan, seats, type GamePlan, type Seat, type Todo } from '../plan';
import { Block, GoodsList, Order, TalentVs } from './Build';
import { against, beyond } from '../stats';
import { heroById, items, purposes, useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, Chip, chosen, clock, gap, Head, num, pct, pts, s, Section, Tx } from '../ui';
import { useCount } from '../wide';

const nameOf = (id?: number) => heroById.get(id!)?.name ?? '';
/** Whose match it is: who is on each side and where each one plays. `mine`: the position somebody chose for their own hero. */
export function useSeats() {
  const { snap, foes, mates, me, pos } = useStore();
  return useMemo(() => ({ us: seats(snap, [...(me ? [me] : []), ...mates].filter((x) => heroById.has(x)), me && pos ? { [me]: pos } : {}), them: seats(snap, foes.filter((x) => heroById.has(x))) }), [snap, foes, mates, me, pos]);
}
/** What to play for, and why. */
export function Goal({ us, them }: { us: Seat[]; them: Seat[] }) {
  const { snap, lang, t } = useStore(), w = drafts[lang], { go } = useNav(), two = useCount() > 1, g = useMemo(() => gamePlan(snap, us, them, items), [snap, us, them]); if (!g) return null;
  const ex = t.ex.plan, r = g.reach, bar = (i: number) => `${pts(r!.by[i], lang)} ±${pts(r!.offs[i], lang).slice(1)}${beyond(r!.by[i], r!.offs[i]) ? '' : ex.luck}`, other = !g.only ? '' : ` ${{ mid: () => ex.not25(bar(0)), soon: () => ex.not35(bar(1)), last: () => ex.not45(bar(3)), lateMid: () => ex.not55(bar(4)), slow: () => ex.noEarly(bar(0), bar(1)), long: () => ex.noLate(bar(3), bar(4)) }[g.only]()}`;
  /** Time for their core is not the same as a long game: the bars have their own best stretch, and it is said when it is beyond its margin. */
  const top = r ? r.by.indexOf(Math.max(...r.by)) : -1, best = g.goal === 'time' && r && r.by[top] > 0 && beyond(r.by[top], r.offs[top]) ? ex.best(w.cuts[top], bar(top)) : '';
  const why = () => { const p = `${pts(Math.abs(r?.late ?? 0), lang).slice(1)} ±${pts(r?.off ?? 0, lang).slice(1)}`, f = g.goal === 'time' ? g.ours[0] : g.theirs[0]; return g.why === 'none' ? w.why.even : g.why === 'length' ? `${g.goal === 'early' ? w.why.longEarly(p) : w.why.longLate(p)}${other}` : `${(g.goal === 'time' ? w.why.farmTime : w.why.farmEarly)(nameOf(f.id), pct(f.camps, lang, 0), num(f.n, lang))}${other}${best}`; };
  return (
    <Section title={w.plan}>
      <Card testID="goal" style={two ? { flexDirection: 'row', gap: 40, padding: 22 } : { gap: 16 }}>
        <View style={[{ gap: 18 }, two && { flex: 1 }]}><View style={{ gap: 4 }}><Head h={3} size={36} color={c.hot}>{g.only ? ex[g.only] : w.goal[g.goal]}</Head><Tx>{why()}</Tx></View>{g.reach ? <Lengths g={g} /> : null}</View>
        <View style={[{ gap: 14 }, two && { flex: 1 }]}><View style={{ gap: 14 }}><Tx bold color={c.dim}>{w.steps}</Tx>{g.todo.map((x, i) => <Step key={x.k} n={i + 1} x={x} />)}</View>
        <Tx size={13} color={c.dim}>{`${w.reading} ${t.patch} ${snap.patch.latest}.`}</Tx>
        <View style={{ flexDirection: 'row' }}><Button tone="plain" label={w.map} onPress={() => go({ k: 'map', plan: g.goal === 'early' ? 2 : 0 })} /></View></View>
      </Card>
    </Section>
  );
}
function Step({ n, x }: { n: number; x: Todo }) {
  const { lang, t } = useStore(), w = drafts[lang].todo, me = nameOf(x.id), foe = nameOf(x.foe), games = num(x.n ?? 0, lang), item = x.item ? items[x.item][lang] : '', at = clock(x.at ?? 0), gold = t.ex.lane.pm(gap(x.v ?? 0, lang), num(x.off ?? 0, lang));
  const [title, why]: [string, string] = x.k === 'block' ? [w.block(foe), w.blockWhy(pct(x.v!, lang, 0))] : x.k === 'item' ? [w.item(at), w.itemWhy(foe, item, games)] : x.k === 'lane' ? [w.lane(me, foe), w.laneWhy(gold, games)] : x.k === 'worst' ? [w.worst(me, foe), w.worstWhy(gold, games)]
    : x.k === 'towers' ? [w.towers(me), w.towersWhy(num(x.v!, lang), games)] : x.k === 'spike' ? [w.spike(me, item), w.spikeWhy(at, games)] : x.k === 'rotate' ? [w.rotate, w.rotateWhy] : x.k === 'attack' ? [w.attack, w.attackWhy] : [w.defend, w.defendWhy];
  const face = heroById.get((x.k === 'lane' || x.k === 'worst' || x.k === 'towers' || x.k === 'spike' ? x.id : x.foe)!);
  return (
    <View testID="step" style={{ flexDirection: 'row', gap: 12 }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }}><Tx bold size={15}>{n}</Tx></View>
      <View style={{ flex: 1, gap: 2 }}><Tx bold size={17}>{title}</Tx><Tx size={14} color={c.dim}>{why}</Tx></View>
      {face ? <Portrait hero={face} w={52} r={7} /> : null}{x.item ? <ItemArt k={x.item} w={44} /> : null}
    </View>
  );
}
/** Five lengths of a match, and which side each one favors. */
function Lengths({ g }: { g: GamePlan }) {
  const { lang, t } = useStore(), w = drafts[lang], { by, offs } = g.reach!, sure = (i: number) => beyond(by[i], offs[i]), top = Math.max(0.05, ...by.map(Math.abs));
  return (
    <View testID="lengths" style={{ gap: 7 }}>
      <Tx size={14} bold>{w.chart}</Tx>
      {by.map((v, i) => (
        <View key={i} accessible testID="length" accessibilityLabel={`${w.cuts[i]}: ${pts(v, lang)} ±${pts(offs[i], lang).slice(1)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Tx size={13} color={c.dim} style={{ width: 98 }}>{w.cuts[i]}</Tx>
          <View style={{ flex: 1, flexDirection: 'row', height: 16 }}>
            <View style={{ flex: 1, alignItems: 'flex-end', borderRightWidth: 1, borderRightColor: c.line }}>{v < 0 ? <View style={{ width: `${(-100 * v) / top}%`, height: 16, borderTopLeftRadius: 4, borderBottomLeftRadius: 4, backgroundColor: sure(i) ? c.bad : c.dim }} /> : null}</View>
            <View style={{ flex: 1 }}>{v > 0 ? <View style={{ width: `${(100 * v) / top}%`, height: 16, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: sure(i) ? c.good : c.dim }} /> : null}</View>
          </View>
          <Tx size={14} bold style={{ width: 92, textAlign: 'right' }}>{pts(v, lang)}<Tx size={13} color={c.dim}>{` ±${pts(offs[i], lang).slice(1)}`}</Tx></Tx>
        </View>
      ))}
      {g.why === 'length' ? null : <Tx size={14} testID="unsure">{w.unsure}</Tx>}
      <Tx size={13} color={c.dim}>{`${t.ex.plan.bars} ${w.chartNote(g.reach!.heroes)}`}</Tx>
    </View>
  );
}
/** Every hero of the match, one at a time: what it skills and buys against the ones in front. */
export function Builds({ us, them }: { us: Seat[]; them: Seat[] }) {
  const { lang, me } = useStore(), w = drafts[lang], [who, setWho] = useState(0), all = [...us, ...them], seat = all.find((x) => x.id === who) ?? all.find((x) => x.id === me) ?? all[0], ours = us.includes(seat);
  const Line = ({ title, l }: { title: string; l: Seat[] }) => (
    <View style={{ gap: 6 }}>
      <Tx size={14} bold color={c.dim}>{title}</Tx>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[...l].sort((a, b) => (a.pos || 9) - (b.pos || 9)).map((x) => { const h = heroById.get(x.id)!, on = x === seat; return <Pressable key={x.id} testID={`plan-${h.key}`} accessibilityRole="button" accessibilityLabel={h.name} {...chosen(on)} onPress={() => setWho(x.id)} style={{ flex: 1, maxWidth: 70, borderRadius: 13, borderWidth: 3, borderColor: on ? c.hot : 'transparent', overflow: 'hidden', alignItems: 'center', opacity: on ? 1 : 0.7 }}><Portrait hero={h} w={62} square r={9} /></Pressable>; })}</View>
    </View>
  );
  return (
    <Section title={w.builds} note={w.buildsNote}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 28, rowGap: 12 }}><View style={{ flexGrow: 1, minWidth: 300 }}><Line title={w.teams.us} l={us} /></View><View style={{ flexGrow: 1, minWidth: 300 }}><Line title={w.teams.them} l={them} /></View></View>
      <One key={seat.id} seat={seat} foes={ours ? them : us} names={(ours ? them : us).map((x) => nameOf(x.id)).join(', ')} />
    </Section>
  );
}
const One = memo(function One({ seat, foes, names }: { seat: Seat; foes: Seat[]; /** Who is in front, by name. */ names: string }) {
  const { snap, t, lang, me, pos, setDraft } = useStore(), w = drafts[lang], ro = t.ro, { go } = useNav(), two = useCount() > 1, hero = heroById.get(seat.id)!, mine = seat.id === me, [asked, setAsked] = useState(0), at = (!mine && asked) || seat.pos, team = useMemo(() => foes.map((x) => heroById.get(x.id)!), [foes]);
  const p = useMemo(() => heroPlan(snap, hero, at, team, items, purposes), [snap, hero, at, team]), vs = against(snap, hero.id, team.map((h) => h.id)), place = t.posName[at], who = at ? ro.of(t.who[p.side], hero.name, place) : t.who[p.side], roles = rolesIn(snap, hero.id, p.side), row = roles.find((r) => r.pos === at);
  const goals = useAims(hero, p.side, at, foes), choose = (x: number) => (mine ? setDraft({ pos: x }) : setAsked(x));
  const good = p.duels.filter((x) => x.e.solid && x.e.lift > 0).slice(-2).reverse(), hard = p.duels.filter((x) => x.e.solid && x.e.lift < 0).slice(0, 2);
  const tal = p.real ? p.b.tal.flatMap((l) => { const x = l.sides.find((y) => y.share !== null && y.share >= 0.5); return x ? [{ level: l.level, n: l.n, x }] : []; }) : [];
  return (
    <Card testID="hero-plan" style={{ gap: 18 }}>
      <View style={{ gap: 12 }}>
        <View style={[s.line, { minHeight: 60 }]}><Portrait hero={hero} w={96} /><View style={{ flex: 1, gap: 2 }}><Head h={3} size={28}>{hero.name}</Head>
          <Tx testID="plays" size={14}>{!at ? w.noPos : (mine && pos) || asked ? ro.draft.mine(place) : ro.draft.seat(place, pct(seat.share, lang, 0))}</Tx>
          {row ? <Tx testID="role-won" size={13}>{ro.won(place, num(row.w, lang), num(row.n, lang), pct(row.w / row.n, lang))}</Tx> : null}<General id={hero.id} />{vs ? <Tx size={13} color={c.dim}>{t.pn.mine(pct(vs.wr, lang), num(vs.n, lang), vs.known, team.length)}</Tx> : null}</View></View>
        {roles.length > 1 || !p.real ? <View testID="plan-roles" style={{ gap: 7 }}><Tx size={14} bold color={c.dim}>{!p.real && at ? ro.draft.lost(hero.name, place) : ro.draft.only(hero.name)}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{roles.map((r) => <Chip key={r.pos} label={ro.chip(t.posName[r.pos], num(r.n, lang))} icon={<Role of={r.pos} size={17} color={r.pos === at ? c.onPick : c.dim} />} on={r.pos === at} onPress={() => choose(r.pos)} />)}</View></View> : null}
      </View>
      {!p.real ? <View testID="no-role-data" style={{ gap: 4 }}><Tx bold size={18}>{ro.none(hero.name, place)}</Tx><Tx>{ro.noneWhy(num(p.b.n, lang), num(p.b.all, lang), t.who[p.side])}</Tx></View> : (
      <View style={two ? { flexDirection: 'row', gap: 36 } : { gap: 22 }}>
        <View style={two ? { flex: 1, gap: 22 } : { gap: 22 }}>
          {goals.length ? <Block title={ro.aims(place)}>
            {goals.map((x, i) => <View key={x.what} testID="aim" style={{ flexDirection: 'row', gap: 10 }}><Head size={22} color={c.hot} style={{ width: 20 }}>{`${i + 1}`}</Head><View style={{ flex: 1, gap: 2 }}><Tx bold>{x.what}</Tx><Tx size={14} color={c.dim}>{x.why}</Tx></View></View>)}
            <Tx size={13} color={c.dim}>{`${ro.aimsVs} ${ro.aimsNote}`}</Tx>
          </Block> : at ? <Block title={ro.aims(place)}><Tx bold>{t.noData}</Tx><Tx size={14}>{t.au.aimsFew(num(p.b.n, lang), place)}</Tx></Block> : null}
          <GoodsList g={p.goods} hero={hero} side={p.side} who={who} names={names} pos={at} wards={at >= 4 ? p.b.sight : null} />
          <Block title={t.fx.foesNow}><AghsNow hero={hero} side={p.side} pos={at} foes={foes.map((x) => x.id)} b={p.b} /></Block>
        </View>
        <View style={two ? { flex: 1, gap: 22 } : { gap: 22 }}>
          <Order hero={hero} x={p.learned} side={p.side} pos={at} names={names} all={p.b.n} />
          {tal.length || p.tal.length ? <Block title={w.talents}>
            {tal.length ? <Tx size={13} color={c.dim}>{t.cs.draft.talNote}</Tx> : null}
            {tal.map(({ level, n, x }) => <View key={level} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Head size={24} style={{ width: 28 }}>{String(level)}</Head><Talent hero={hero} t={x.t} size={30} /><Tx size={15} style={{ flex: 1 }}>{x.t[lang]}</Tx><Tx testID="tal-of" size={14} bold style={{ textAlign: 'right' }}>{t.cs.draft.tal(pct(x.share!, lang, 0), num(x.n, lang), num(n, lang))}</Tx></View>)}
            {p.tal.map((x) => <TalentVs key={`${x.id}${x.foe}`} hero={hero} x={x} />)}
          </Block> : null}
          {hard.length || good.length ? <Block title={w.duels}>{([[w.hard, hard, c.bad], [w.good, good, c.good]] as const).map(([label, l, color]) => (l.length ? <View key={label} style={{ gap: 6 }}><Tx size={14} bold color={color}>{label}</Tx>{l.map((x) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Portrait hero={heroById.get(x.id)!} w={48} r={6} /><Tx size={15} style={{ flex: 1 }}>{w.duel(nameOf(x.id), pct(x.e.wr, lang), num(x.e.n, lang))}</Tx></View>)}</View> : null))}<Tx size={13} color={c.dim}>{ro.counters}</Tx></Block> : null}
        </View>
      </View>)}
      {p.real ? <View style={{ flexDirection: 'row' }}><Button tone="plain" label={ro.draft.full(hero.name, place)} onPress={() => go({ k: 'hero', id: hero.id, pos: at })} /></View> : null}
    </Card>
  );
});
