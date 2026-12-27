import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { doing } from '../addText';
import { ItemArt, letterOf, Portrait, Role, Skill } from '../art';
import { changes, clearest, moved, type Goods, type Learned, type Pick, type Piece, type Proof } from '../build';
import { MIN, START_GOLD } from '../config';
import { nameOf } from '../goods';
import { useSameItems, useSameOrder } from '../hero/same';
import { Ladder } from '../Ladder';
import type { Side } from '../pick';
import { stepText } from '../stepText';
import { heroById, items, useStore } from '../store';
import type { Hero, When } from '../types';
import { c, clock, dec, num, pct, Tx } from '../ui';

export const Block = ({ title, children }: { title: string; children: ReactNode }) => <View style={{ gap: 11 }}><Tx bold size={18}>{title}</Tx>{children}</View>;
/** One enemy, or what the whole enemy team is. */
const Face = ({ foe, w = 40 }: { foe: When[0]; w?: number }) => (typeof foe === 'number' ? <Portrait hero={heroById.get(foe)!} w={w} r={5} /> : <View style={{ width: w, alignItems: 'center' }}><Role of={foe === 'magic' ? 'Nuker' : 'Carry'} size={22} color={c.ink} /></View>);
function useFoe() { const { t } = useStore(); return (f: When[0]) => (typeof f === 'number' ? heroById.get(f)?.name ?? '' : f === 'magic' ? t.ro.build.magic : t.ro.build.phys); }

/** The items of the position with what these enemies change already inside: what goes in, what is bought more or less, what leaves, and why. */
export function GoodsList({ g, hero, side, who, names, pos, wards }: { g: Goods | null; hero: Hero; side: Side; who: string; names: string; pos: number; wards: { obs: number; sen: number } | null }) {
  const { t, lang, notes } = useStore(), w = t.ro.build, foe = useFoe(), [how, setHow] = useState(false), same = useSameItems(hero, side, pos, g?.n ?? 0); if (!g) return null;
  const p = (x: number) => pct(x, lang, 0), name = (k: string) => nameOf(k, items, notes)?.[lang] ?? k, place = t.posName[pos];
  const said = (x: Proof) => `${w.now(foe(x.foe), p(x.took / x.n), p(x.was), num(x.n, lang))}${x.by === 'role' ? w.by.role(place) : w.by[x.by]}`;
  const tag = (x: Piece) => (x.move ? w.tag[x.move] : !moved(x) ? '' : x.now > x.share ? w.tag.up : w.tag.down), tone = (x: Piece) => (x.move === 'out' || (!x.move && x.now < x.share) ? c.bad : c.good);
  const group = (key: string, title: string, l: Piece[], when = true) => (l.length ? (
    <View key={key} testID={`goods-${key}`} style={{ gap: 8 }}>
      <Tx size={14} bold color={c.dim}>{title}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{l.map((x) => { const m = tag(x); return (
        <View key={x.k} testID={`good-${x.k}`} accessible accessibilityLabel={[`${name(x.k)}${x.q ? ` x${x.q}` : ''}`, when ? (x.at < 30 ? t.au.atStart : `${t.pn.minute} ${clock(x.at)}`) : '', p(x.now), m].filter(Boolean).join(', ')} style={{ alignItems: 'center', gap: 2, minWidth: 54, opacity: x.move === 'out' ? 0.6 : 1 }}>
          <View style={m ? { borderRadius: 8, borderWidth: 2, borderColor: tone(x), padding: 1 } : { padding: 3 }}><ItemArt k={x.k} w={50} name={name(x.k)} /></View>{x.q ? <Tx size={14} bold color={c.dim}>{`x${x.q}`}</Tx> : null}
          <Tx size={14} bold>{p(x.now)}</Tx>{when ? <Tx size={13} color={c.dim}>{x.at < 30 ? t.au.start : `${clock(x.at)}'`}</Tx> : null}{m ? <Tx size={13} bold color={tone(x)}>{m}</Tx> : null}
        </View>); })}</View>
      {l.filter((x) => moved(x) || (x.move !== 'out' && x.use && key === 'vs')).map((x) => (
        <View key={x.k} testID="why" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {x.proofs[0] ? <Face foe={x.proofs[0].foe} /> : x.use ? <Face foe={x.use.why[0].h.id} /> : null}
          <View style={{ flex: 1, gap: 1 }}><Tx size={14} bold>{moved(x) && !(x.now === x.share) ? w.line(name(x.k), p(x.share), p(x.now)) : `${name(x.k)}, ${p(x.share)}`}</Tx>
            {x.proofs[0] ? <Tx size={13} color={c.dim}>{`${said(x.proofs[0])}${x.proofs.length > 1 ? w.more(x.proofs.length - 1) : ''}`}</Tx> : null}
            {x.use && x.move !== 'out' ? <Tx size={13} color={c.dim}>{`${doing(t, x.use.purpose, x.k)}. ${w.answers(x.use.why[0].a[lang], x.use.why[0].h.name)}${x.use.why.length > 1 ? w.more(x.use.why.length - 1) : ''}`}</Tx> : null}</View>
        </View>))}
    </View>) : null);
  return (
    <Block title={names ? w.title(place) : w.usual(place)}>
      <Tx testID="goods-of" size={14} color={c.dim}>{`${t.cs.draft.goods(num(g.n, lang), who)}${names && changes(g) ? ` ${t.cs.draft.goodsVs}` : ''}`}</Tx>
      {same && !(names && changes(g)) ? <Tx testID="same-items" size={13} color={c.dim}>{same}</Tx> : null}
      <View testID="goods" style={{ gap: 18 }}>
        {group('start', `${w.start}, ${stepText[lang].gold(num(g.gold, lang), num(START_GOLD, lang))}`, g.start, false)}
        {group('kit', wards ? `${w.kit}. ${t.ro.kitNote(dec(wards.obs, lang), dec(wards.sen, lang))}` : w.kit, g.kit)}
        {group('early', w.early, g.early)}
        {group('core', w.core, g.core)}
        {group('vs', w.vs, g.vs)}
        {group('out', w.out, g.out)}
      </View>
      {names && !changes(g) ? <Tx testID="no-change" size={14}>{w.noChange(names)}</Tx> : null}
      {names ? <View><Pressable accessibilityRole="button" aria-expanded={how} onPress={() => setHow(!how)} style={{ minHeight: 40, justifyContent: 'center' }}><Tx size={14} bold color={c.hot}>{w.how}</Tx></Pressable>{how ? <Tx testID="how" size={14}>{w.howText(MIN.against, MIN.swap)}</Tx> : null}</View> : null}
    </Block>
  );
}
/** The order that goes against these enemies, how often it is used against them, and what each one changes in the points. */
export function Order({ hero, x, side, pos, names, all }: { hero: Hero; x: Learned | null; side: Side; pos: number; names: string; /** Every game of the position: the order is known in a few less. */ all?: number }) {
  const { t, lang } = useStore(), w = t.ro.skills, same = useSameOrder(hero, side, pos), place = t.posName[pos], n = (v: number) => num(v, lang), p = (v: number) => pct(v, lang, 0), title = names ? w.title(place) : t.ro.skills.plain(place); if (!x) return <Block title={title}><Tx color={c.dim}>{t.noData}</Tx></Block>;
  const b = x.builds[x.pick], usual = p(b.n / b.tot), main = hero.ab.filter((a) => !a.own).slice(0, 3), l = clearest(x.shifts).slice(0, 4), level = (o: Learned['builds'][number]) => main.map((a) => o.order.filter((q) => q[0] <= 9 && q[1] === a.id).length).join('-');
  return (
    <Block title={title}>
      <View testID="order" style={{ gap: 10 }}>
        <Ladder hero={hero} by="data" size={36} order={b.order.map((o) => letterOf(hero, o[1])).join('')} />
        <Tx testID="order-why" size={14}>{!names || (!x.met && x.why === 'usual') ? `${w.usual(n(b.n), n(b.tot), usual)}${names ? ` ${w.noMet(MIN.faced)}` : ''}` : x.why === 'usual' ? w.keep(n(x.took[x.pick]), n(x.met), p(x.took[x.pick] / x.met), usual) : x.why === 'games' ? w.games(n(x.took[x.pick]), n(x.met), p(x.took[x.pick] / x.met), usual) : w.shift(n(b.n), n(b.tot))}</Tx>
        {all && all > b.tot ? <Tx testID="order-of" size={13} color={c.dim}>{t.cs.draft.order(n(b.tot), n(all), n(all - b.tot))}</Tx> : null}
        {x.pick ? <Tx testID="order-was" size={14} color={c.dim}>{w.was(level(x.builds[0]), n(x.builds[0].n), n(x.builds[0].tot), level(b))}</Tx> : null}
        {same && !x.pick ? <Tx testID="same-order" size={14}>{same}</Tx> : null}
        {!names || side !== 'ranked' ? null : l.length ? l.map((q) => <View key={`${q.foe}${q.skill}`} testID="shift" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Face foe={q.foe} /><Skill a={main[q.skill]} size={34} /><Tx size={14} style={{ flex: 1 }}>{w.line(heroById.get(q.foe)!.name, main[q.skill][lang], q.now > q.was, dec(q.now, lang), q.level, dec(q.was, lang), n(q.n))}</Tx></View>) : <Tx testID="no-shift" size={14} color={c.dim}>{w.none}</Tx>}
      </View>
    </Block>
  );
}
/** A talent chosen more against one enemy. */
export function TalentVs({ hero, x }: { hero: Hero; x: Pick }) {
  const { t, lang } = useStore(), foe = useFoe(), p = (v: number) => pct(v, lang, 0), tal = hero.tal.flat().find((y) => y.id === x.id); if (!tal) return null;
  return <View testID="talent-vs" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Face foe={x.foe} /><View style={{ flex: 1, gap: 1 }}><Tx size={14} bold>{`${t.level} ${x.level}: ${tal[lang]}`}</Tx><Tx size={13} color={c.dim}>{`${t.ro.talent(foe(x.foe), p(x.took / x.n), p(x.was), num(x.n, lang))}${t.ro.build.by[x.by === 'hero' ? 'hero' : 'own']}`}</Tx></View></View>;
}
