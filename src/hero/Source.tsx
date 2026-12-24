import { useContext, useMemo } from 'react';
import { View } from 'react-native';
import { MIN, SMALL } from '../config';
import { blocks, variantsOf } from '../pick';
import { total } from '../stats';
import { items, useStore } from '../store';
import type { Hero } from '../types';
import { c, day, num, Tx } from '../ui';
import { SideOf } from './shared';

/** The tabs whose numbers make the build we recommend: the summary, the skills and the items. */
const DECIDES = [0, 1, 2];
/** Tabs with the same numbers under 7k+ and under Pro: matchups come from every 7k+ match, and guides from their authors. */
export const VERSUS = 8, GUIDES = 9;
/** On top of every tab: where its numbers come from, of which patch, how many games they count, and whether they decide the build. Tabs count different things, and here it says why. */
export function From({ hero, tab }: { hero: Hero; tab: number }) {
  const { t, lang, snap } = useStore(), side = useContext(SideOf), b = useMemo(() => blocks(hero, snap, items, side), [hero, snap, side]), p = snap.patch.latest, all = total(snap.heroes[hero.id]?.br)[0], ranked = side === 'ranked' || tab === VERSUS;
  if (tab === GUIDES) return <Tx testID="from" size={14} color={c.dim}>{t.cl.tab[GUIDES]('', '', '', '')}</Tx>;
  const spread = (l: [string, { n: number }][] | null) => (l ? { n: l.reduce((a, [, x]) => a + x.n, 0), say: l.map(([k, x]) => `${t.posName[Number(k)]} ${num(x.n, lang)}`).join(', ') } : null), pos = tab === 5 ? spread(b.lane) : tab === 6 ? spread(b.farm) : null;
  const n = [b.n, b.builds?.[0].tot, b.plan?.n, variantsOf(snap, hero.id, side)?.n, b.dmg?.n, pos?.n, pos?.n, b.obj?.n ?? b.sight?.n, all][tab] ?? 0, who = tab === VERSUS ? t.who.ranked : t.who[side];
  const x = tab === VERSUS ? snap.sources.ranked : side === 'ranked' ? snap.sources.parsed : snap.sources.pro, days = x?.matches ? t.stampDays(day(x.from, lang), day(x.to, lang)) : '';
  const from = tab === VERSUS ? t.cl.srcAll(days) : (ranked ? t.cl.srcRanked : t.cl.srcPro)(days), rules = DECIDES.includes(tab), enough = n >= (tab === VERSUS ? 1 : Math.min(MIN.proGames, tab === 1 ? MIN.build : MIN.lane)), low = b.n < MIN.proGames && tab !== VERSUS;
  return (
    <View testID="from" style={{ gap: 8, borderLeftWidth: 4, borderLeftColor: rules ? c.hot : c.line, paddingLeft: 12 }}>
      <View style={{ gap: 2 }}>
        <Tx bold>{enough ? t.cl.srcTitle(num(n, lang), who, p) : t.cl.srcNone(who, p)}</Tx>
        <Tx size={14} color={c.dim}>{`${from}${tab === 4 ? ` ${t.cl.srcValve(p)}` : ''}`}</Tx>
      </View>
      {enough && !low ? <Tx testID="rules" size={14}><Tx size={14} bold color={rules ? c.hot : c.ink}>{`${rules ? t.cl.rules : t.cl.no}. `}</Tx>{`${t.cl.tab[tab](pos?.say ?? num(n, lang), num(b.n, lang), side === 'ranked' || tab === 4 ? num(all, lang) : '', who)}${tab === 3 && n > b.n ? ` ${t.va.earlier(num(n - b.n, lang))}` : ''}`}</Tx> : null}
      {enough && !low && n < SMALL ? <Small n={n} /> : null}
    </View>
  );
}
/** Few games: it is said before the numbers, not after them. */
export function Small({ n }: { n: number }) {
  const { t, lang } = useStore();
  return <View testID="small" style={{ borderRadius: 12, backgroundColor: c.raised, padding: 12, gap: 2 }}><Tx bold color={c.all}>{t.cl.small(num(n, lang))}</Tx><Tx size={14}>{t.cl.smallWhy}</Tx></View>;
}
