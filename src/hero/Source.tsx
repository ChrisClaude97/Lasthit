import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { DEEP, MIN, SMALL } from '../config';
import { variantsOf } from '../pick';
import { total } from '../stats';
import { heroes, useStore } from '../store';
import type { Hero } from '../types';
import { c, day, num, Tx, when } from '../ui';
import { useHero } from './shared';

const joined = (l: string[], lang: 'es' | 'en') => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${lang === 'es' ? 'y' : 'and'} ${l[l.length - 1]}` : l[0] ?? '');
/** The tabs whose numbers make the build we recommend: the summary, the skills and the items. */
const DECIDES = [0, 1, 2];
/** Tabs with the same numbers under 7k+ and under Pro: matchups come from every 7k+ match, and guides from their authors. */
export const VERSUS = 8, GUIDES = 9;
/** On top of every tab, in two lines: how many games it counts, of which patch, where they come from and whether they decide the build. The whole explanation opens with a tap, so the numbers of the tab come right after. */
export function From({ hero, tab }: { hero: Hero; tab: number }) {
  const { t, lang, snap, b, side, role, who: own } = useHero(hero), [open, setOpen] = useState(false), p = snap.patch.latest, all = total(snap.heroes[hero.id]?.br)[0], ranked = side === 'ranked' || tab === VERSUS;
  if (tab === GUIDES) return <Tx testID="from" size={14} color={c.dim}>{t.cl.tab[GUIDES]('', '', '', '')}</Tx>;
  const v = tab === 3 ? variantsOf(snap, hero.id, side, role) : null, n = [b.n, b.builds?.[0].tot, b.plan?.n, v?.n, b.dmg?.n, b.lane?.n, b.farm?.n, b.obj?.n ?? b.sight?.n, all][tab] ?? 0, who = tab === VERSUS ? t.who.ranked : own;
  const x = tab === VERSUS ? snap.sources.ranked : side === 'ranked' ? snap.sources.parsed : snap.sources.pro, days = x?.matches ? t.stampDays(day(x.from, lang), day(x.to, lang)) : '';
  const from = tab === VERSUS ? t.cl.srcAll(days) : (ranked ? t.cl.srcRanked : t.cl.srcPro)(days), read = snap.sources.parsed, ahead = tab === VERSUS && read && x && day(read.to, lang) !== day(x.to, lang) ? ` ${t.cs.ahead(day(read.to, lang))}` : '', behind = ahead || (ranked && tab !== VERSUS && x && x.to < snap.sources.ranked.to ? ` ${t.ex.lastShort(when(snap.sources.ranked.to, lang))}` : ''), rules = DECIDES.includes(tab), enough = n >= (tab === VERSUS ? 1 : Math.min(MIN.proGames, tab === 1 ? MIN.build : MIN.lane)), low = b.n < MIN.proGames && tab !== VERSUS;
  /** Its games read whole, one position after another: their sum is that number, and those are part of all its games. */
  const rk = snap.heroes[hero.id]?.rk, whole = rk?.n ?? 0, by = [...(rk?.pos ?? [])].filter((r) => r[1]).sort((x, y) => y[1] - x[1]), lost = whole - by.reduce((a, r) => a + r[1], 0), split = joined([...by.map((r) => `${t.posName[r[0]]} ${num(r[1], lang)}`), ...(lost > 0 ? [t.pl.count.unseen(num(lost, lang))] : [])], lang);
  /** Games of this position the tab leaves out: the ones that lack what it counts. */
  const left = tab === 5 || tab === 6 ? b.n - n : 0;
  // Said without a tap: two different numbers of games on the same page need their reason in sight.
  const why = !enough ? '' : left > 0 ? t.cl.left(num(left, lang), (tab === 5 ? t.cl.leftLane : t.cl.leftFarm)(left === 1)) : tab === 1 && n < b.n ? t.va.noNine(num(b.n - n, lang)) : '';
  const more = !enough || low ? [] : [
    `${t.cl.tab[tab](num(n, lang), num(b.n, lang), side === 'ranked' || tab === 4 ? num(all, lang) : '', who)}${tab === 3 && n > b.n ? ` ${t.va.earlier(num(n - b.n, lang))}` : ''}`,
    ...(v ? [t.va.itemsNote, `${t.va.method(MIN.against, num(v.met[1], lang), num(heroes.length - 1, lang))} ${t.va.meaning}`, side === 'ranked' && v.n < DEEP ? t.va.growing(num(v.n, lang), num(DEEP, lang)) : ''] : []),
  ].filter(Boolean);
  return (
    <View testID="from" style={{ gap: 2, borderLeftWidth: 4, borderLeftColor: rules ? c.hot : c.line, paddingLeft: 12 }}>
      <Tx bold>{enough ? t.cl.srcTitle(num(n, lang), who, p, why ? num(b.n, lang) : undefined) : t.cl.srcNone(who, p)}</Tx>
      {enough && !low && side === 'ranked' && tab !== 4 && all > b.n ? <Tx testID="bases" size={14}>{tab === VERSUS ? t.pl.count.versus(num(all, lang), num(whole, lang), split) : t.pl.count.line(num(all, lang), num(whole, lang), split, num(b.n, lang), t.posName[role])}</Tx> : null}
      <Tx size={14} color={c.dim}>{`${from}${behind}${tab === 4 ? ` ${t.cl.srcValve(p)}` : ''}`}</Tx>
      {why ? <Tx testID="why-fewer" size={14}>{why}</Tx> : null}
      {more.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14 }}>
          <Tx testID="rules" size={14} bold color={rules ? c.hot : c.ink}>{`${rules ? t.cl.rules : t.cl.no}.`}</Tx>
          <Pressable testID="how-counted" accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx size={14} bold color={c.hot}>{`${t.cl.howCounted} ${open ? '\u25B4' : '\u25BE'}`}</Tx></Pressable>
        </View>
      ) : null}
      {open ? <View testID="counted" style={{ gap: 8, paddingBottom: 4 }}>{more.map((l, i) => <Tx key={i} size={14}>{l}</Tx>)}</View> : null}
      {enough && !low && n < SMALL ? <Small n={n} /> : null}
    </View>
  );
}
/** Few games: it is said before the numbers, not after them, and in one line. */
export function Small({ n, of }: { n: number; /** Whose games, when the page shows two heroes. */ of?: string }) {
  const { t, lang } = useStore();
  return <View testID="small" style={{ borderRadius: 12, backgroundColor: c.raised, paddingHorizontal: 12, paddingVertical: 8 }}><Tx size={14} bold color={c.all}>{`${of ? `${of}, ${t.cl.small(num(n, lang)).toLowerCase()}` : t.cl.small(num(n, lang))}. `}<Tx size={14}>{t.cl.smallWhy}</Tx></Tx></View>;
}
