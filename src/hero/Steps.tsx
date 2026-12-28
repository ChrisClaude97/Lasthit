/** The build as it is really played: the big items that go together in one game, with the piece each one starts with, and what changed this week. */
import { View } from 'react-native';
import { ItemArt } from '../art';
import { BIG, MIN } from '../config';
import { apart, routeAndPlan } from '../stats';
import { scopeText } from '../scopeText';
import { names } from '../notify';
import { stepText } from '../stepText';
import { items } from '../store';
import type { Hero } from '../types';
import { c, Card, Chip, clock, day, Head, NoData, num, pct, Section, Tx } from '../ui';
import { useHero } from './shared';

/** `brief`: only the most used one, for the summary, with a button to the rest. */
export function Routes({ hero, onSee }: { hero: Hero; onSee?: () => void }) {
  const { b, lang, iname } = useHero(hero), w = stepText[lang], q = scopeText[lang], src = b.now?.items, sets = src?.sets, n = (v: number) => num(v, lang);
  // The data of before this block existed has neither.
  if (!src || !b.plan || (!sets && !src.week)) return null;
  const list = sets?.l ?? [], top = list[0], best = list.slice(1).filter((x) => apart([x.n, x.w], [top.n, top.w]) > 0).sort((x, y) => y.w / y.n - x.w / x.n)[0], shown = onSee ? [...list.slice(0, 1), ...(best ? [best] : [])] : list;
  return (
    <Section title={onSee && !best ? w.one : w.title} note={sets ? `${w.size(sets.size)}.` : undefined}>
      {sets && top ? (
        <Card testID="routes" style={{ gap: 18 }}>
          {shown.map((x) => { const wr = pct(x.w / x.n, lang, 0), tag = x === top ? w.most : x === best ? w.best : null; return (
            <View key={x.k.map((y) => y[0]).join()} testID="route" style={{ gap: 8 }}>
              {x.n / sets.of < 0.5 ? <Tx testID="route-minor" size={14} bold>{q.minor(pct(x.n / sets.of, lang, 0).replace(/\s?%/, ''))}</Tx> : null}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 8 }}><Head size={22}>{w.wins(wr)}</Head><Tx size={14} color={c.dim}>{w.used(n(x.n), n(sets.of), pct(x.n / sets.of, lang, 0))}</Tx>{tag ? <Tx size={14} bold color={x === best ? c.good : c.hot}>{tag}</Tx> : null}</View>
              <Tx testID="route-base" size={14} bold color={c.warn}>{sets.w === undefined ? w.baseNo : w.base(pct(sets.w / sets.of, lang, 0))}</Tx>
              <View style={{ flexDirection: 'row', gap: 8 }}>{x.k.map(([k, at, p, pAt]) => (
                <View key={k} style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}><ItemArt k={k} w={58} />{p && items[p] ? <ItemArt k={p} w={34} /> : null}</View>
                  <Tx bold size={14}>{iname(k)}</Tx><Tx size={14}>{w.min(clock(at))}</Tx>
                  {p && items[p] && pAt !== undefined ? <Tx size={13} color={c.dim}>{w.first(iname(p), clock(pAt))}</Tx> : null}
                </View>))}
              </View>
            </View>); })}
          {sets.w === undefined ? null : <Tx testID="route-bias" size={14}>{w.baseNo}</Tx>}
          <Apart hero={hero} />
          <Tx size={13} color={c.dim}>{w.note(n(sets.of), n(src.n), sets.size, n(BIG))}</Tx>
          {onSee ? <View style={{ flexDirection: 'row' }}><Chip label={w.all} onPress={onSee} /></View> : null}
        </Card>
      ) : <View testID="routes-none"><NoData title={w.none} why={w.noneWhy(n(src.n), MIN.item)} /></View>}
    </Section>
  );
}
/** The route and the plan by the minute don't list the same things: what each one has and the other doesn't, with the reason and its number. */
function Apart({ hero }: { hero: Hero }) {
  const { b, lang, iname } = useHero(hero), q = scopeText[lang], x = routeAndPlan(b.now, items); if (!x) return null; const p = (v: number) => pct(v, lang, 0), list = (l: string[]) => names(l, lang, 9);
  return (
    <View testID="route-plan" style={{ gap: 5, borderLeftWidth: 3, borderLeftColor: c.line, paddingLeft: 12 }}>
      <Tx bold size={15}>{q.why}</Tx><Tx size={14}>{q.whyText(num(x.same, lang), num(x.of, lang))}</Tx>
      {x.plan.length ? <Tx testID="plan-only" size={14}>{`${q.notHere}: ${list(x.plan.map((e) => `${iname(e.k)}, min ${clock(e.at)} (${e.into ? `${q.becomes(iname(e.into))}, ` : e.cheap ? `${q.cheap}, ` : ''}${q.share(p(e.share))})`))}.`}</Tx> : null}
      {x.route.length ? <Tx testID="route-only" size={14}>{`${q.notThere}: ${list(x.route.map((e) => `${iname(e.k)} (${q.under(p(e.share), p(x.min))})`))}.`}</Tx> : null}
    </View>
  );
}
/** `brief`: in the summary, how new the games are and only what clearly changed. */
export function Week({ hero, brief }: { hero: Hero; brief?: boolean }) {
  const { b, lang, iname } = useHero(hero), w = stepText[lang], src = b.now?.items, x = src?.week, n = (v: number) => num(v, lang), p = (a: number, of: number) => pct(a / of, lang, 0); if (!src || !x || !b.plan) return null;
  const list = (x.l ?? []).filter((e) => items[e[0]]), fresh = w.fresh(n(x.b), n(src.n), day(x.from, lang));
  return (
    <Section title={w.week}>
      <Card testID="week" style={{ gap: 12 }}>
        {list.map(([k, a, now, won, at]) => { const up = now / x.b > a / x.a; return (
          <View key={k} testID="week-item" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <ItemArt k={k} w={52} />
            <View style={{ flex: 1 }}><Tx bold>{iname(k)}</Tx><Tx size={13} color={c.dim}>{`${w.min(clock(at))}. ${w.rowNote(n(now), n(x.b), n(a), n(x.a))}${!brief && now >= MIN.item ? ` ${w.won(p(won, now))}` : ''}`}</Tx></View>
            <View style={{ alignItems: 'flex-end' }}><Tx bold>{w.move(p(a, x.a), p(now, x.b))}</Tx><Tx size={13} color={c.dim}>{up ? w.up : w.down}</Tx></View>
          </View>); })}
        {x.l ? list.length ? <Tx size={13} color={c.dim}>{w.weekNote}</Tx> : <Tx>{w.same}</Tx> : <Tx testID="week-few">{w.few(n(x.b), n(x.a), MIN.week)}</Tx>}
        <Tx testID="week-fresh" size={13} color={c.dim}>{fresh}</Tx>
      </Card>
    </Section>
  );
}
