/** The lists of what is bought in the games of a hero, each item with its minute, how often, in how many games and how many of those were won. */
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt } from '../art';
import { MIN } from '../config';
import { GoodFacts, priceOf, useGoods } from '../goodFacts';
import { goodText } from '../goodText';
import type { Strings } from '../i18n';
import { names } from '../notify';
import { rolesIn } from '../pick';
import { BIG, LATE } from '../stats';
import { stepText } from '../stepText';
import { items, useStore } from '../store';
import type { Hero } from '../types';
import { Bar, c, Card, clock, NoData, num, pct, s, Section, Tx } from '../ui';
import { useHero } from './shared';

/** What is bought before the horn has no minute. */
export const when = (at: number, t: Strings) => (at < 30 ? t.au.atStart : `${t.min} ${clock(at)}`);
interface Bought { k: string; share: number; n: number; wr: number | null; at: number; /** What it mostly ends inside of, and in how many of its games. */ into?: string; done?: number }
/** An item of a list. Tapping it opens, right there, what it does, what it costs and what it is made of. */
export function Opens({ k, children }: { k: string; children: ReactNode }) {
  const { lang } = useStore(), { by } = useGoods(), [open, setOpen] = useState(false), x = by.get(k), w = goodText[lang]; if (!x) return <>{children}</>;
  return (
    <View style={{ gap: 8 }}>
      <Pressable testID="item-open" accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={({ pressed }) => ({ gap: 4, opacity: pressed ? 0.6 : 1 })}>
        {children}
        <View style={[s.between, { minHeight: 24 }]}><Tx bold size={13} color={c.hot}>{open ? w.shut : w.open}</Tx><Tx bold size={13} color={c.dim}>{priceOf(x, lang)}</Tx></View>
      </Pressable>
      {open ? <View style={{ backgroundColor: c.raised, borderRadius: 14, padding: 14 }}><GoodFacts x={x} see /></View> : null}
    </View>
  );
}
export function List({ hero, rows, all, time = true }: { hero: Hero; rows: Bought[]; all: number; time?: boolean }) {
  const { t, lang, both, iname, sample } = useHero(hero); if (!rows.length) return <NoData title={t.noData} />;
  return (
    <Card style={{ gap: 14 }}>
      {rows.map((e) => (
        <Opens key={e.k} k={e.k}>
          <View style={{ gap: 5 }}>
            <View style={s.between}>
              <ItemArt k={e.k} w={52} />
              <View style={{ flex: 1 }}><Tx bold>{iname(e.k)}</Tx>{both && items[e.k].en !== items[e.k].es ? <Tx size={13} color={c.dim}>{items[e.k].en}</Tx> : null}</View>
              <Tx bold>{time ? when(e.at, t) : pct(e.share, lang, 0)}</Tx>
            </View>
            <Bar v={e.share} />
            <Tx size={13} color={c.dim}>{time ? `${t.of(num(e.n, lang), num(all, lang))} (${pct(e.share, lang, 0)}). ${t.wr}: ${e.wr === null ? t.noData : pct(e.wr, lang, 0)}` : t.of(num(Math.round(e.share * all), lang), num(all, lang))}</Tx>
            {e.into && e.done && items[e.into] ? <View testID="piece" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ItemArt k={e.into} w={30} /><Tx size={13} style={{ flex: 1 }}>{stepText[lang].piece(iname(e.into), num(e.done, lang), num(e.n, lang))}</Tx></View> : null}
          </View>
        </Opens>
      ))}
      <Tx size={13} color={c.dim}>{sample(all)}</Tx>
    </Card>
  );
}
/** What is bought late, right after the middle of the game. It is on the page of every hero and every position: with its items, or saying why there are none. */
export function LateGame({ hero }: { hero: Hero }) {
  const { b, t, lang, few, iname, sample, snap, side, role } = useHero(hero), here = rolesIn(snap, hero.id, side).some((r) => r.pos === role), w = t.ls.items, plan = b.plan, min = clock(LATE);
  return (
    <Section title={t.itemsLate} note={plan ? `${w.late(min, num(BIG, lang), MIN.item, pct(MIN.itemShare, lang, 0))} ${t.lateNote}` : undefined}>
      {!plan ? <View testID="late-none"><NoData title={t.noData} why={here || !role ? few(MIN.proGames) : t.ro.noneWhy(num(b.n, lang), num(b.all, lang), t.who[side])} /></View>
        : plan.tail.length ? <View testID="late-game"><List hero={hero} all={plan.n} rows={plan.tail} /></View>
          : <View testID="late-none"><NoData title={t.noData} why={`${w.noLate(min, MIN.item)} ${sample(plan.n)}`} /></View>}
      {plan?.thin.length ? <Tx testID="late-thin" size={14} color={c.dim}>{w.thin(min, MIN.item, names(plan.thin.map((e) => `${iname(e.k)} (${num(e.n, lang)})`), lang, 9))}</Tx> : null}
    </Section>
  );
}
