import { useContext, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { DEEP, MIN, SMALL } from '../config';
import { blocks, variantsOf } from '../pick';
import { total } from '../stats';
import { heroes, items, useStore } from '../store';
import type { Hero } from '../types';
import { c, day, num, Tx } from '../ui';
import { SideOf } from './shared';

/** The tabs whose numbers make the build we recommend: the summary, the skills and the items. */
const DECIDES = [0, 1, 2];
/** Tabs with the same numbers under 7k+ and under Pro: matchups come from every 7k+ match, and guides from their authors. */
export const VERSUS = 8, GUIDES = 9;
/** On top of every tab, in two lines: how many games it counts, of which patch, where they come from and whether they decide the build. The whole explanation opens with a tap, so the numbers of the tab come right after. */
export function From({ hero, tab }: { hero: Hero; tab: number }) {
  const { t, lang, snap } = useStore(), [open, setOpen] = useState(false), side = useContext(SideOf), b = useMemo(() => blocks(hero, snap, items, side), [hero, snap, side]), p = snap.patch.latest, all = total(snap.heroes[hero.id]?.br)[0], ranked = side === 'ranked' || tab === VERSUS;
  if (tab === GUIDES) return <Tx testID="from" size={14} color={c.dim}>{t.cl.tab[GUIDES]('', '', '', '')}</Tx>;
  const spread = (l: [string, { n: number }][] | null) => (l ? { n: l.reduce((a, [, x]) => a + x.n, 0), say: l.map(([k, x]) => `${t.posName[Number(k)]} ${num(x.n, lang)}`).join(', '), has: l.map(([k]) => Number(k)) } : null), pos = tab === 5 ? spread(b.lane) : tab === 6 ? spread(b.farm) : null, v = tab === 3 ? variantsOf(snap, hero.id, side) : null;
  const n = [b.n, b.builds?.[0].tot, b.plan?.n, v?.n, b.dmg?.n, pos?.n, pos?.n, b.obj?.n ?? b.sight?.n, all][tab] ?? 0, who = tab === VERSUS ? t.who.ranked : t.who[side];
  const x = tab === VERSUS ? snap.sources.ranked : side === 'ranked' ? snap.sources.parsed : snap.sources.pro, days = x?.matches ? t.stampDays(day(x.from, lang), day(x.to, lang)) : '';
  const from = tab === VERSUS ? t.cl.srcAll(days) : (ranked ? t.cl.srcRanked : t.cl.srcPro)(days), rules = DECIDES.includes(tab), enough = n >= (tab === VERSUS ? 1 : Math.min(MIN.proGames, tab === 1 ? MIN.build : MIN.lane)), low = b.n < MIN.proGames && tab !== VERSUS;
  /** Games of the hero this tab leaves out: the positions with too few, and the ones that lack what the tab counts. Together they are the whole difference. */
  const left = pos ? b.n - pos.n : 0, few = pos ? Math.min(left, (b.now?.pos ?? []).filter((r) => !pos.has.includes(r[0])).reduce((a, r) => a + r[1], 0)) : 0;
  // Said without a tap: two different numbers of games on the same page need their reason in sight.
  const why = !enough ? '' : left > 0 ? t.cl.left(num(left, lang), ([[few, t.cl.leftPos(few === 1, MIN.lane)], [left - few, (tab === 5 ? t.cl.leftLane : t.cl.leftFarm)(left - few === 1)]] as const).filter(([k]) => k > 0).map(([k, x]) => [num(k, lang), x])) : tab === 1 && n < b.n ? t.va.noNine(num(b.n - n, lang)) : '';
  const more = !enough || low ? [] : [
    `${t.cl.tab[tab](pos?.say ?? num(n, lang), num(b.n, lang), side === 'ranked' || tab === 4 ? num(all, lang) : '', who)}${tab === 3 && n > b.n ? ` ${t.va.earlier(num(n - b.n, lang))}` : ''}`,
    ...(v ? [t.va.itemsNote, `${t.va.method(MIN.against, num(v.met[1], lang), num(heroes.length - 1, lang))} ${t.va.meaning}`, side === 'ranked' && v.n < DEEP ? t.va.growing(num(v.n, lang), num(DEEP, lang)) : ''] : []),
  ].filter(Boolean);
  return (
    <View testID="from" style={{ gap: 2, borderLeftWidth: 4, borderLeftColor: rules ? c.hot : c.line, paddingLeft: 12 }}>
      <Tx bold>{enough ? t.cl.srcTitle(num(n, lang), who, p, why ? num(b.n, lang) : undefined) : t.cl.srcNone(who, p)}</Tx>
      {enough && !low && side === 'ranked' && tab !== 4 && all > b.n ? <Tx testID="bases" size={14}>{(tab === VERSUS ? t.ct.basesVs : t.ct.bases)(num(b.n, lang), num(all, lang))}</Tx> : null}
      <Tx size={14} color={c.dim}>{`${from}${tab === 4 ? ` ${t.cl.srcValve(p)}` : ''}`}</Tx>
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
export function Small({ n }: { n: number }) {
  const { t, lang } = useStore();
  return <View testID="small" style={{ borderRadius: 12, backgroundColor: c.raised, paddingHorizontal: 12, paddingVertical: 8 }}><Tx size={14} bold color={c.all}>{`${t.cl.small(num(n, lang))}. `}<Tx size={14}>{t.cl.smallWhy}</Tx></Tx></View>;
}
