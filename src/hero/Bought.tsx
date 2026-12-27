/** The lists of what is bought in the games of a hero, each item with its minute, how often, in how many games and how many of those were won. */
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt } from '../art';
import { MIN } from '../config';
import { GoodFacts, priceOf, useGoods } from '../goodFacts';
import { goodText } from '../goodText';
import type { Strings } from '../i18n';
import { names } from '../notify';
import { doing } from '../addText';
import { brief, lateText } from '../lateText';
import { power, rolesIn, variantsOf } from '../pick';
import { BIG, coreShare, LATE, type Plan } from '../stats';
import { UPS } from '../teach';
import { useWhen } from './Versus';
import { stepText } from '../stepText';
import { items, purposes, useStore } from '../store';
import type { Hero, Purpose } from '../types';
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
export function List({ hero, rows, all, time = true, tell, title, note }: { hero: Hero; rows: Bought[]; all: number; time?: boolean; /** One line more under each item. */ tell?: (k: string) => ReactNode; title?: string; note?: string }) {
  const { t, lang, both, iname, sample } = useHero(hero); if (!rows.length) return <NoData title={t.noData} />;
  return (
    <Card style={{ gap: 14 }}>
      {title ? <View style={{ gap: 1 }}><Tx bold size={18}>{title}</Tx>{note ? <Tx size={13} color={c.dim}>{note}</Tx> : null}</View> : null}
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
            {tell?.(e.k)}
          </View>
        </Opens>
      ))}
      <Tx size={13} color={c.dim}>{sample(all)}</Tx>
    </Card>
  );
}
/** When each late item is for: a rival that clearly makes it more common, what it makes better, what Valve says it answers or, with nothing of that, what it does. Nothing here is a guess. */
function useTell(hero: Hero, plan: Plan | null) {
  const { t, lang, iname, snap, side, role, notes } = useHero(hero), w = lateText[lang], who = useWhen(), v = variantsOf(snap, hero.id, side, role), by = new Map(plan?.tail.map((e) => [e.k, e]) ?? []), n = (x: number) => num(x, lang), p = (x: number) => pct(x, lang, 0);
  return (k: string) => {
    const e = by.get(k); if (!e) return null; const up = UPS.find((x) => x[1] === k)?.[0], text = (up ? notes.teach?.h[hero.id]?.up[up].map((x) => x.d[lang]).join(' ') : '') || notes.about?.[k]?.[lang], does = text ? w.does(brief(text)) : '';
    const foes = (v?.items.l.find((x) => x.id === k)?.vs ?? []).filter((x) => power(x) > 0).sort((a, b) => power(b) - power(a)), purpose = (Object.keys(purposes) as Purpose[]).filter((x) => purposes[x].includes(k)).slice(0, 2), low = (x: string) => x[0].toLowerCase() + x.slice(1);
    const parts: string[] = []; let what = '';
    if (foes.length) { const [f, ...rest] = foes, l = rest.filter((x) => typeof x[0] === 'number').slice(0, 3); parts.push((typeof f[0] === 'number' ? w.foe(who(f[0]), n(f[2]), n(f[1]), p(f[2] / f[1]), p(f[3])) : w.line(low(who(f[0])), n(f[2]), n(f[1]), p(f[2] / f[1]), p(f[3])))); if (l.length) parts.push(w.also(names(l.map((x) => who(x[0])), lang, 9))); }
    else if (e.up) parts.push((e.plan ? w.better : w.betterSome)(iname(e.up)));
    else if (purpose.length) { parts.push(`${purpose.map((x) => low(t.purpose[x])).join('; ')}.`); what = w.does(`${purpose.map((x) => doing(t, x, k)).join('. ')}.`); }
    else if (!e.plan) parts.push(w.open);
    // One of the fixed ones says first that it is, and only then against whom it is bought even more.
    if (e.plan && foes.length) parts[0] = w.still(parts[0]);
    if (e.plan && (!e.up || foes.length)) parts.unshift(e.up ? w.better(iname(e.up)) : w.soon(p(e.share)));
    return <View testID="late-when" style={{ borderLeftWidth: 3, borderLeftColor: e.plan ? c.good : c.all, paddingLeft: 10, gap: 2 }}><Tx size={14}>{`${w.when} ${parts.map((x, i) => (i && !/^(También|Also|SIN|NO)/.test(x) ? x[0].toUpperCase() + x.slice(1) : x)).join(' ')}`}</Tx>{foes.length || e.up && !e.plan ? null : what || does ? <Tx size={13} color={c.dim}>{what || does}</Tx> : null}</View>;
  };
}
/** What is bought late, right after the middle of the game. It is on the page of every hero and every position: with its items, or saying why there are none. */
export function LateGame({ hero }: { hero: Hero }) {
  const { b, t, lang, few, iname, sample, snap, side, role } = useHero(hero), here = rolesIn(snap, hero.id, side).some((r) => r.pos === role), w = t.ls.items, q = lateText[lang], plan = b.plan, min = clock(LATE), tell = useTell(hero, plan), sure = plan?.tail.filter((e) => e.plan) ?? [], some = plan?.tail.filter((e) => !e.plan) ?? [], share = pct(coreShare(role), lang, 0);
  const total = plan && b.now?.items ? b.now.items.w / b.now.items.n : null, best = [...plan?.tail ?? []].filter((e) => e.wr !== null).sort((a, b) => b.wr! - a.wr!)[0];
  return (
    <Section title={t.itemsLate} note={plan ? `${w.late(min, num(BIG, lang), MIN.item, pct(MIN.itemShare, lang, 0))}` : undefined}>
      {!plan ? <View testID="late-none"><NoData title={t.noData} why={here || !role ? few(MIN.proGames) : t.ro.noneWhy(num(b.n, lang), num(b.all, lang), t.who[side])} /></View>
        : plan.tail.length ? <View testID="late-game" style={{ gap: 12 }}>
          <View testID="late-bias" style={{ borderRadius: 12, borderWidth: 1, borderColor: c.all, backgroundColor: c.card, padding: 12, gap: 3 }}><Tx bold color={c.all}>{q.bias}</Tx><Tx size={14}>{best && total !== null && best.wr! > total ? q.biasText(hero.name, pct(total, lang, 0), iname(best.k), pct(best.wr!, lang, 0)) : q.biasOnly}</Tx></View>
          <View testID="late-plan">{sure.length ? <List hero={hero} all={plan.n} rows={sure} tell={tell} title={q.plan} note={q.planNote(share)} /> : <Tx size={14} color={c.dim}>{q.noPlan(share)}</Tx>}</View>
          <View testID="late-some">{some.length ? <List hero={hero} all={plan.n} rows={some} tell={tell} title={q.some} note={q.someNote(share)} /> : <Tx size={14} color={c.dim}>{q.noSome}</Tx>}</View>
        </View>
          : <View testID="late-none"><NoData title={t.noData} why={`${w.noLate(min, MIN.item)} ${sample(plan.n)}`} /></View>}
      {plan?.thin.length ? <Tx testID="late-thin" size={14} color={c.dim}>{w.thin(min, MIN.item, names(plan.thin.map((e) => `${iname(e.k)} (${num(e.n, lang)})`), lang, 9))}</Tx> : null}
    </Section>
  );
}
