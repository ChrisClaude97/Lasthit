import { General } from '../General';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt, letterOf, Point, Portrait, Skill, Talent } from '../art';
import { MIN } from '../config';
import { Button } from '../creators/parts';
import { drafts } from '../draftText';
import { useNav } from '../nav';
import { gamePlan, heroPlan, seats, type GamePlan, type Seat, type Todo } from '../plan';
import { against } from '../stats';
import { heroById, items, purposes, useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, chosen, clock, gap, Head, num, pct, pts, s, Section, Tx } from '../ui';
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
  const why = () => { const p = pts(Math.abs(g.reach?.late ?? 0), lang).slice(1), f = g.goal === 'time' ? g.ours[0] : g.theirs[0]; return g.why === 'none' ? w.why.even : g.why === 'length' ? (g.goal === 'early' ? w.why.longEarly(p) : w.why.longLate(p)) : (g.goal === 'time' ? w.why.farmTime : w.why.farmEarly)(nameOf(f.id), pct(f.camps, lang, 0), num(f.n, lang)); };
  return (
    <Section title={w.plan}>
      <Card testID="goal" style={two ? { flexDirection: 'row', gap: 40, padding: 22 } : { gap: 16 }}>
        <View style={[{ gap: 18 }, two && { flex: 1 }]}><View style={{ gap: 4 }}><Head size={36} color={c.hot}>{w.goal[g.goal]}</Head><Tx>{why()}</Tx></View>{g.reach ? <Lengths g={g} /> : null}</View>
        <View style={[{ gap: 14 }, two && { flex: 1 }]}><View style={{ gap: 14 }}><Tx bold color={c.dim}>{w.steps}</Tx>{g.todo.map((x, i) => <Step key={x.k} n={i + 1} x={x} />)}</View>
        <Tx size={13} color={c.dim}>{`${w.reading} ${t.patch} ${snap.patch.latest}.`}</Tx>
        <View style={{ flexDirection: 'row' }}><Button tone="plain" label={w.map} onPress={() => go({ k: 'map', plan: g.goal === 'early' ? 2 : 0 })} /></View></View>
      </Card>
    </Section>
  );
}
function Step({ n, x }: { n: number; x: Todo }) {
  const { lang } = useStore(), w = drafts[lang].todo, me = nameOf(x.id), foe = nameOf(x.foe), games = num(x.n ?? 0, lang), item = x.item ? items[x.item][lang] : '', at = clock(x.at ?? 0), gold = gap(x.v ?? 0, lang);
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
  const { lang } = useStore(), w = drafts[lang], by = g.reach!.by, top = Math.max(0.05, ...by.map(Math.abs));
  return (
    <View testID="lengths" style={{ gap: 7 }}>
      <Tx size={14} bold>{w.chart}</Tx>
      {by.map((v, i) => (
        <View key={i} accessible accessibilityLabel={`${w.cuts[i]}: ${pts(v, lang)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Tx size={13} color={c.dim} style={{ width: 98 }}>{w.cuts[i]}</Tx>
          <View style={{ flex: 1, flexDirection: 'row', height: 16 }}>
            <View style={{ flex: 1, alignItems: 'flex-end', borderRightWidth: 1, borderRightColor: c.line }}>{v < 0 ? <View style={{ width: `${(-100 * v) / top}%`, height: 16, borderTopLeftRadius: 4, borderBottomLeftRadius: 4, backgroundColor: c.bad }} /> : null}</View>
            <View style={{ flex: 1 }}>{v > 0 ? <View style={{ width: `${(100 * v) / top}%`, height: 16, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: c.good }} /> : null}</View>
          </View>
          <Tx size={14} bold style={{ width: 52, textAlign: 'right' }}>{pts(v, lang)}</Tx>
        </View>
      ))}
      {g.why === 'length' ? null : <Tx size={14} testID="unsure">{w.unsure}</Tx>}
      <Tx size={13} color={c.dim}>{w.chartNote(g.reach!.heroes)}</Tx>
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
      <One key={seat.id} seat={seat} foes={ours ? them : us} />
    </Section>
  );
}
const One = memo(function One({ seat, foes }: { seat: Seat; foes: Seat[] }) {
  const { snap, t, lang, me, pos } = useStore(), w = drafts[lang], { go } = useNav(), two = useCount() > 1, hero = heroById.get(seat.id)!, team = useMemo(() => foes.map((x) => heroById.get(x.id)!), [foes]);
  const p = useMemo(() => heroPlan(snap, hero, seat.pos, team, items, purposes), [snap, hero, seat.pos, team]), vs = against(snap, hero.id, team.map((h) => h.id)), who = t.who[p.side], main = p.b.builds?.[0], plan = p.b.plan;
  const where = seat.id === me && pos ? w.playsMine(t.posName[seat.pos]) : seat.pos ? w.plays(t.posName[seat.pos], pct(seat.share, lang, 0)) : w.noPos;
  const good = p.duels.filter((x) => x.e.solid && x.e.lift > 0).slice(-2).reverse(), hard = p.duels.filter((x) => x.e.solid && x.e.lift < 0).slice(0, 2);
  const tal = p.b.tal.flatMap((l) => { const x = l.sides.find((y) => y.share !== null && y.share >= 0.5); return x ? [{ level: l.level, x }] : []; });
  return (
    <Card testID="hero-plan" style={{ gap: 18 }}>
      <View style={[s.line, { minHeight: 60 }]}><Portrait hero={hero} w={96} /><View style={{ flex: 1, gap: 2 }}><Head size={28}>{hero.name}</Head><Tx size={14}>{where}</Tx><General id={hero.id} />{vs ? <Tx size={13} color={c.dim}>{t.pn.mine(pct(vs.wr, lang), num(vs.n, lang), vs.known, team.length)}</Tx> : null}</View></View>
      <View style={two ? { flexDirection: 'row', gap: 36 } : { gap: 18 }}>
        <View style={two ? { flex: 1, gap: 18 } : { gap: 18 }}>
          <Block title={w.skills}>
            {main ? <><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{main.order.map(([lvl, id], i) => <View key={i} testID="plan-level" style={{ width: 36, alignItems: 'center' }}><Tx size={12} color={c.dim}>{lvl}</Tx><Point hero={hero} k={letterOf(hero, id)} size={36} /></View>)}</View><Tx size={13} color={c.dim}>{w.order(num(main.n, lang), num(main.tot, lang), who)}</Tx></> : <Tx color={c.dim}>{t.noData}</Tx>}
            {p.skills.map((x, i) => { const a = hero.ab.find((y) => y.id === x.id); return (
              <Change key={i} foe={x.w[0] as number} title={x.at ? w.nine : t.va.start(a?.[lang] ?? t.stats)} now={x.w[2] / x.w[1]} was={x.w[3]} n={x.w[1]}>
                {x.at ? <View style={{ flexDirection: 'row', gap: 6 }}>{hero.ab.slice(0, 3).map((y, j) => <View key={y.key} style={{ alignItems: 'center' }}><Skill a={y} size={28} /><Tx bold size={14}>{x.at[j]}</Tx></View>)}</View> : a ? <Skill a={a} size={44} /> : null}
              </Change>); })}
          </Block>
          {tal.length ? <Block title={w.talents}>
            {tal.map(({ level, x }) => <View key={level} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Head size={24} accessibilityRole="none" style={{ width: 28 }}>{String(level)}</Head><Talent hero={hero} t={x.t} size={30} /><Tx size={15} style={{ flex: 1 }}>{x.t[lang]}</Tx><Tx size={14} bold>{pct(x.share!, lang, 0)}</Tx></View>)}
            {p.tal.map((x) => <Change key={x.id} foe={x.w[0] as number} title={`${w.level(x.level)}: ${hero.tal.flat().find((y) => y.id === x.id)?.[lang] ?? ''}`} now={x.w[2] / x.w[1]} was={x.w[3]} n={x.w[1]} />)}
          </Block> : null}
          {hard.length || good.length ? <Block title={w.duels}>{([[w.hard, hard, c.bad], [w.good, good, c.good]] as const).map(([label, l, color]) => (l.length ? <View key={label} style={{ gap: 6 }}><Tx size={14} bold color={color}>{label}</Tx>{l.map((x) => <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Portrait hero={heroById.get(x.id)!} w={48} r={6} /><Tx size={15} style={{ flex: 1 }}>{w.duel(nameOf(x.id), pct(x.e.wr, lang), num(x.e.n, lang))}</Tx></View>)}</View> : null))}</Block> : null}
        </View>
        <View style={two ? { flex: 1, gap: 18 } : { gap: 18 }}>
          <Block title={w.items}>
            {plan ? ([[w.start, plan.start.slice(0, 6), false], [w.early, plan.early, true], [w.core, plan.core, true]] as const).map(([label, l, when]) => (l.length ? <View key={label} style={{ gap: 7 }}><Tx size={14} bold color={c.dim}>{label}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{l.map((x) => <View key={x.k} accessible accessibilityLabel={`${items[x.k]?.[lang] ?? x.k}${when ? `, ${t.pn.minute} ${clock(x.at)}` : ''}`} style={{ alignItems: 'center', gap: 2 }}><ItemArt k={x.k} w={50} /><Tx size={13} color={c.dim}>{when ? `${clock(x.at)}'` : pct(x.share, lang, 0)}</Tx></View>)}</View></View> : null)) : <Tx color={c.dim}>{t.noData}</Tx>}
            {plan ? <Tx size={13} color={c.dim}>{`${t.patch} ${snap.patch.latest}, ${num(plan.n, lang)} ${who}.`}</Tx> : null}
          </Block>
          <Block title={w.vs}>{p.more.length ? p.more.map((x) => <Change key={x.k} foe={x.w[0] as number} title={`${items[x.k][lang]}, ${clock(x.at)}'`} now={x.w[2] / x.w[1]} was={x.w[3]} n={x.w[1]}><ItemArt k={x.k} w={50} /></Change>) : <Tx size={14} color={c.dim}>{w.noVs(MIN.against)}</Tx>}</Block>
          {p.use.length ? <Block title={w.use}>{p.use.slice(0, 4).map((g) => <View key={g.purpose} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={{ flexDirection: 'row', gap: 5 }}>{g.rows.map((x) => <ItemArt key={x.k} k={x.k} w={44} />)}</View><View style={{ flex: 1, gap: 3 }}><Tx size={15} bold>{g.rows.map((x) => items[x.k][lang]).join(lang === 'es' ? ' o ' : ' or ')}</Tx><Tx size={13} color={c.dim}>{t.does[g.purpose]}</Tx></View><View style={{ flexDirection: 'row', gap: 4 }}>{g.why.slice(0, 3).map((x) => <View key={`${x.h.id}${x.a.id}`} accessible accessibilityLabel={`${x.a[lang]} (${x.h.name})`}><Skill a={x.a} size={28} bare /></View>)}</View></View>)}</Block> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row' }}><Button tone="plain" label={w.page(hero.name)} onPress={() => go({ k: 'hero', id: hero.id })} /></View>
    </Card>
  );
});
const Block = ({ title, children }: { title: string; children: ReactNode }) => <View style={{ gap: 11 }}><Tx bold size={18}>{title}</Tx>{children}</View>;
/** Something players do more against one enemy: how often now, and how often it is normal. */
function Change({ foe, title, now, was, n, children }: { foe: number; title: string; now: number; was: number; n: number; children?: ReactNode }) {
  const { t, lang } = useStore(), h = heroById.get(foe); if (!h) return null;
  return <View testID="change" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{children}<View style={{ flex: 1, gap: 2 }}><Tx bold size={15}>{title}</Tx><Tx size={13} color={c.dim}>{`${t.pn.against(h.name)}, ${num(n, lang)} ${t.games}. ${t.va.usual(pct(was, lang, 0))}`}</Tx></View><Portrait hero={h} w={40} r={5} /><Head size={24} accessibilityRole="none">{pct(now, lang, 0)}</Head></View>;
}
