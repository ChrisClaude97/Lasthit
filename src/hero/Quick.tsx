/** The first screen of a hero: main role, win rate, first big item, worst rivals and best allies, each with its games, without scrolling on a phone. */
import { Pressable, View } from 'react-native';
import { ItemArt, Portrait, Role } from '../art';
import { MIN } from '../config';
import { fastText } from '../fastText';
import { scopeText } from '../scopeText';
import { gamesOf, mainRole, type Side } from '../pick';
import { bigOf, quick, SHOWN, solidTie, type LaneTie, type Tie } from '../quick';
import { laneIs, positions, rate, total, trend } from '../stats';
import { stepText } from '../stepText';
import { heroById, items, useStore } from '../store';
import type { Hero } from '../types';
import { WrKey } from '../WrKey';
import { c, clock, day, gap, Head, num, pct, pts, Tx, wrColor } from '../ui';

function Ties({ id, title, list, most, open }: { id: string; title: string; list: Tie[]; most: number; open: (id: number) => void }) {
  const { lang } = useStore(), w = fastText[lang];
  return (
    <View testID={id} style={{ flex: 1, gap: 4 }}>
      <View><Tx bold size={15}>{title}</Tx><Tx testID="tie-scope" size={13} color={c.dim}>{scopeText[lang].every}</Tx></View>
      {list.length ? list.map((x) => { const h = heroById.get(x[0])!, solid = solidTie(x); return (
        <Pressable key={x[0]} testID="tie" accessibilityRole="button" accessibilityLabel={`${h.name}, ${pts(x[3], lang)}, ${w.games(num(x[1], lang))}`} onPress={() => open(x[0])} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, opacity: pressed ? 0.6 : 1 })}>
          <Portrait hero={h} w={48} r={6} />
          <View style={{ flex: 1 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 }}><Head size={20} color={!solid ? c.ink : x[3] > 0 ? c.good : c.bad}>{pts(x[3], lang)}</Head><Tx size={13} color={c.dim}>{w.games(num(x[1], lang))}</Tx></View><Tx size={13} numberOfLines={2}>{h.name}</Tx></View>
        </Pressable>); }) : <><Tx bold color={c.dim}>{w.none}</Tx><Tx size={13} color={c.dim}>{w.few(num(most, lang), MIN.matchup)}</Tx></>}
      {list.length && list.length < SHOWN ? <Tx size={13} color={c.dim}>{w.only(list.length)}</Tx> : null}
    </View>
  );
}
/** In place of an empty list: the lanes that go worst or best in this position, with the gold at minute 10. The rivals of the whole game still say that there is no data. */
function Lanes({ id, title, list, pos, most, ally, open }: { ally?: boolean; id: string; title: string; list: LaneTie[]; pos: number; most: number; open: (id: number) => void }) {
  const { t, lang } = useStore(), w = fastText[lang];
  return (
    <View testID={id} style={{ flex: 1, gap: 4 }}>
      <View><Tx bold size={15}>{title}</Tx><Tx testID="tie-scope" size={13} color={c.dim}>{scopeText[lang].inRole(t.posName[pos])}</Tx></View>
      {list.map(([x, n, gold]) => { const h = heroById.get(x)!, is = laneIs(gold, n, pos); return (
        <Pressable key={x} testID="lane-tie" accessibilityRole="button" accessibilityLabel={`${h.name}, ${gap(gold, lang)}, ${w.games(num(n, lang))}`} onPress={() => open(x)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, opacity: pressed ? 0.6 : 1 })}>
          <Portrait hero={h} w={48} r={6} />
          <View style={{ flex: 1 }}><View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 6 }}><Head size={20} color={is === 'good' ? c.good : is === 'bad' ? c.bad : c.ink}>{gap(gold, lang)}</Head><Tx size={13} color={c.dim}>{w.games(num(n, lang))}</Tx></View><Tx size={13} numberOfLines={2}>{h.name}</Tx></View>
        </Pressable>); })}
      <Tx size={13} color={c.dim}>{stepText[lang].pair(num(most, lang), MIN.matchup, most >= MIN.matchup, !!ally)}</Tx>
    </View>
  );
}
export default function Quick({ hero, side, role, open, wide }: { hero: Hero; side: Side; role: number; open: (id: number) => void; wide?: boolean }) {
  const { snap, t, lang } = useStore(), w = fastText[lang], q = quick(snap, hero.id, items), h = snap.heroes[hero.id], from = side === 'ranked' ? h?.rk : h, row = from?.pos?.find((r) => r[0] === role), here = positions(from)?.find((p) => p.pos === role), [n, won] = row ? [row[1], row[2]] : [0, 0], n0 = (v: number) => num(v, lang);
  const wr = here ? here.wr : rate([n, won], MIN.position), all = total(h?.br), every = rate(all, MIN.bracket), big = bigOf(q, side, role), games = gamesOf(snap, hero.id, side), main = role === mainRole(snap, hero.id, side), lane = q.lane?.[role], st = stepText[lang], sc = scopeText[lang], tr = trend(snap, hero.id), src = side === 'pro' ? snap.sources.pro : snap.sources.parsed ?? snap.sources.ranked;
  return (
    <View testID="quick" style={[{ backgroundColor: c.card, borderRadius: 18, padding: 14, gap: 12 }, wide && { maxWidth: 760, width: '100%', alignSelf: 'flex-start' }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}>
        <View testID="quick-role" style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>{role ? <Role of={role} size={24} color={c.ink} /> : null}<Head size={26} style={{ flexShrink: 1 }}>{role ? t.posName[role] : w.none}</Head></View>
          <Tx size={13} color={c.dim}>{main ? w.main : w.other}</Tx>
          <Tx size={13} color={c.dim}>{w.of(n0(n), n0(games))}</Tx>
        </View>
        <View testID="quick-wr" style={{ alignItems: 'flex-end' }}>
          {wr === null ? <Head size={26} color={c.dim}>{w.none}</Head> : <Head size={40} color={wrColor(wr)}>{pct(wr, lang)}</Head>}
          <Tx testID="quick-scope" size={13} color={c.dim} style={{ textAlign: 'right', maxWidth: 124 }}>{wr === null ? w.noWr(n0(n), MIN.position) : role ? sc.winsAs(n0(n)) : w.wins(n0(n))}</Tx>
        </View>
      </View>
      {tr?.solid ? <Tx testID="quick-trend" size={14}>{`${tr.delta > 0 ? sc.trend.up : sc.trend.down}: ${sc.trend.line(pct(tr.a[1] / tr.a[0], lang), pct(tr.b[1] / tr.b[0], lang), n0(tr.b[0]))}.`}</Tx> : null}
      <View testID="quick-big" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {big ? <><ItemArt k={big.k} w={74} /><View style={{ flex: 1 }}><Tx size={13} color={c.dim}>{w.big}</Tx><Head size={24}>{`${items[big.k][lang]}, ${w.at(clock(big.at))}`}</Head><Tx size={13} color={c.dim}>{`${w.bigIn(n0(big.n), n0(Math.max(n, big.of)))}${big.also ? `. ${st.also(items[big.also[0]][lang], n0(big.also[1]))}` : ''}`}</Tx></View></>
          : <View style={{ flex: 1 }}><Tx size={13} color={c.dim}>{w.big}</Tx><Tx bold color={c.dim}>{w.none}</Tx><Tx size={13} color={c.dim}>{w.noBig(n0(n), MIN.proGames)}</Tx></View>}
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>{!q.vs.length && lane?.bad.length ? <Lanes id="quick-vs" title={side === 'pro' ? w.of7k(st.hard) : st.hard} list={lane.bad} pos={role} most={q.most[0]} open={open} /> : <Ties id="quick-vs" title={side === 'pro' ? w.of7k(w.worst) : w.worst} list={q.vs} most={q.most[0]} open={open} />}{!q.al.length && lane?.good.length ? <Lanes id="quick-al" title={side === 'pro' ? w.of7k(st.easy) : st.easy} list={lane.good} ally pos={role} most={q.most[1]} open={open} /> : <Ties id="quick-al" title={side === 'pro' ? w.of7k(w.best) : w.best} list={q.al} most={q.most[1]} open={open} />}</View>
      {(!q.vs.length && lane?.bad.length) || (!q.al.length && lane?.good.length) ? <Tx size={13} color={c.dim}>{st.ahead}</Tx> : null}
      <Tx size={13} color={c.dim}>{`${every === null ? '' : `${w.every(pct(every, lang), n0(all[0]))}. `}${side === 'pro' ? w.footPro(snap.patch.latest) : w.foot(snap.patch.latest)} ${sc.trend.dates(sc.period(day(src.from, lang), day(src.to, lang)))}`}</Tx>
      {wr === null ? null : <WrKey />}
    </View>
  );
}
