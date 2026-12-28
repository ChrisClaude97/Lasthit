/** Neutral items on a hero's page: what they are, from which minute each tier comes, what this position crafts most and what every one does. */
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt } from '../art';
import { MIN } from '../config';
import { mmss } from '../goodFacts';
import { useNav } from '../nav';
import { craftedBy, flat, neutralOf, tiersOf, type Crafted, type Tier } from '../neutral';
import { neutralText } from '../neutralText';
import { scopeText } from '../scopeText';
import { deepText } from '../deepText';
import { items, useStore } from '../store';
import type { Hero } from '../types';
import { Bar, c, Card, Chip, NoData, num, pct, s, Section, Tx } from '../ui';
import { blocks } from '../pick';
import { useHero } from './shared';

/** Tier, minute and price of each one, from the game's files. */
export function TierTable() {
  const { lang, notes } = useStore(), w = neutralText[lang], tiers = tiersOf(notes), cell = (x: string, i: number, head?: boolean) => <Tx key={i} size={head ? 13 : 15} bold={!head && !i} color={head ? c.dim : c.ink} style={{ flex: 1, textAlign: i ? 'right' : 'left' }}>{x}</Tx>;
  return <View testID="neutral-tiers">{[w.head, ...tiers.map((t, i) => [w.tier(i + 1), mmss(t.at), num(t.cost, lang)])].map((r, i) => <View key={i} accessible style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 34, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>{r.map((x, j) => cell(x, j, !i))}</View>)}</View>;
}
/** One neutral item: its picture, its name, what it does in Valve's words and whatever goes under. */
export function NeutralLine({ k, says, children }: { k: string; /** Only its name when false. */ says?: boolean; children?: ReactNode }) {
  const { lang, notes, both } = useStore(), x = neutralOf(tiersOf(notes), k); if (!x) return null;
  return (
    <View testID={`neutral-${k}`} style={{ flexDirection: 'row', gap: 12 }}>
      <ItemArt k={k} w={52} name={x.n[lang]} />
      <View style={{ flex: 1, gap: 3 }}><Tx bold>{x.n[lang]}</Tx>{lang === 'es' && both && x.n.en !== x.n.es ? <Tx size={13} color={c.dim}>{x.n.en}</Tx> : null}{children}{says !== false && x.d ? <Tx size={14}>{flat(x.d[lang])}</Tx> : null}</View>
    </View>
  );
}
/** What the games of this position chose in one tier, or how many are missing to say it. `most`: how many of them. */
export function Chosen({ x, most = 5, pro }: { x: Crafted; most?: number; /** What the other side says of this tier, with its name. */ pro?: string }) {
  const { lang, notes } = useStore(), w = neutralText[lang], n = (v: number) => num(v, lang), tier = tiersOf(notes)[x.tier - 1]; if (!x.l) return <Tx testID={`neutral-none-${x.tier}`} color={c.dim}>{`${scopeText[lang].noTier(x.tier, n(x.n), MIN.neutral)}${pro ? ` ${pro}` : ''}`}</Tx>;
  return (
    <>
      {x.l.slice(0, most).map((g) => <NeutralLine key={g.k} k={g.k}><Bar v={g.n / x.n} /><Tx size={14} bold>{w.share(pct(g.n / x.n, lang, 0), n(g.n), n(x.n))}</Tx>{g.n >= MIN.item ? <Tx size={13} color={c.dim}>{w.won(pct(g.w / g.n, lang, 0), n(g.w), n(g.n))}</Tx> : null}</NeutralLine>)}
      {x.kept ? <Tx size={14} color={c.dim}>{w.kept(n(x.kept), n(x.n))}</Tx> : null}
      {x.e.length ? <View testID={`enchants-${x.tier}`} style={{ gap: 8 }}><Tx size={14} bold>{w.extra}</Tx>{x.e.map((g) => { const e = tier.extra.find((y) => y.k === g.k)!; return <View key={g.k} style={{ gap: 3 }}><View style={s.between}><Tx size={14} bold style={{ flex: 1 }}>{e.n[lang]}</Tx><Tx size={14}>{deepText[lang].enchOf(pct(g.n / x.n, lang, 0), n(g.n), n(x.n))}</Tx></View><Bar v={g.n / x.n} /><Tx size={13} color={c.dim}>{flat(e.d[lang]).trim()}</Tx></View>; })}</View> : null}
    </>
  );
}
/** What the other games of the same position choose in one tier, with whose they are. The two are never added. */
function useOther(hero: Hero) {
  const { side, role, t, lang, notes, snap } = useHero(hero), w = neutralText[lang], tiers = tiersOf(notes), to = side === 'ranked' ? 'pro' : 'ranked', y = role ? craftedBy(blocks(hero, snap, items, to, role), tiers) : null;
  return (i: number) => { const z = y?.t[i], g = z?.l?.[0]; return g && z ? w.other(t.ro.of(t.who[to], hero.name, t.posName[role]), neutralOf(tiers, g.k)!.n[lang], w.share(pct(g.n / z.n, lang, 0), num(g.n, lang), num(z.n, lang))) : undefined; };
}
function TierCard({ t, i, x, all, pro }: { t: Tier; i: number; pro?: string; x?: Crafted; /** Games that say what was crafted. */ all: number }) {
  const { lang } = useStore(), w = neutralText[lang], [open, setOpen] = useState(!x?.l && !i), n = (v: number) => num(v, lang), top = new Set(x?.l?.map((g) => g.k)), rest = t.items.filter((g) => !top.has(g.k));
  return (
    <Card testID={`neutral-tier-${i + 1}`} style={{ gap: 14 }}>
      <View style={[s.between, { gap: 10 }]}><Tx bold size={18}>{w.tier(i + 1)}</Tx><Tx size={14} color={c.dim} style={{ flex: 1, textAlign: 'right' }}>{`${w.since(mmss(t.at))} · ${w.cost(t.cost)}`}</Tx></View>
      {x ? <>{x.l ? <Tx size={14}>{w.made(n(x.n), n(all))}</Tx> : null}<Chosen x={x} pro={pro} /></> : pro ? <Tx size={14}>{pro}</Tx> : null}
      {open || x?.l ? null : <View aria-hidden style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{t.items.map((g) => <ItemArt key={g.k} k={g.k} w={42} name={g.n[lang]} />)}</View>}
      <Pressable testID={`neutral-all-${i + 1}`} accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold size={14} color={c.hot}>{open ? w.shut : w.all(t.items.length)}</Tx></Pressable>
      {open ? <View style={{ gap: 14 }}>{x?.l ? <Tx size={14} color={c.dim}>{w.every}</Tx> : null}{[...t.items.filter((g) => top.has(g.k)), ...rest].map((g) => <NeutralLine key={g.k} k={g.k} />)}</View> : null}
    </Card>
  );
}
/** The whole block, on the tab of items. */
export function Neutrals({ hero }: { hero: Hero }) {
  const { b, role, who, few, t, lang, notes, snap } = useHero(hero), { go } = useNav(), w = neutralText[lang], tiers = tiersOf(notes), x = craftedBy(b, tiers), n = (v: number) => num(v, lang), other = useOther(hero), none = b.n < MIN.neutral ? `${w.no} ${few(MIN.neutral)}` : w.soon(who);
  if (!tiers.length) return <Section title={w.title}><NoData title={t.noData} /></Section>;
  return (
    <View testID="hero-neutral">
      <Section title={role ? w.of(hero.name, t.posName[role]) : w.title} note={w.what(tiers.length)}>
        <Card style={{ gap: 10 }}><TierTable /><Tx size={14}>{`${w.order} ${w.offer(tiers[0].pick[0], tiers[0].items.length)}${x?.t.some((y) => y.l) ? ` ${w.take}` : ''}`}</Tx></Card>
        {x ? null : <Tx testID="neutral-soon" bold>{none}</Tx>}
        {tiers.map((y, i) => <TierCard key={`${i}.${role}.${!!x}`} t={y} i={i} x={x?.t[i]} all={x?.n ?? 0} pro={x?.t[i].l ? undefined : other(i)} />)}
        <Tx size={13} color={c.dim}>{`${x && x.n < b.n ? `${w.sample(n(x.n), who, n(b.n))} ` : ''}${w.from(notes.teach?.v ?? snap.patch.latest)}`}</Tx>
        <View style={{ flexDirection: 'row' }}><Chip label={w.see} onPress={() => go({ k: 'items', of: 'neutral' })} /></View>
      </Section>
    </View>
  );
}
/** On the summary: the one this position crafts most in each tier with what it does under its picture, to read it in the middle of a match without leaving the page. */
export function NeutralBrief({ hero }: { hero: Hero }) {
  const { b, role, who, few, t, lang, notes } = useHero(hero), w = neutralText[lang], tiers = tiersOf(notes), x = craftedBy(b, tiers), n = (v: number) => num(v, lang); if (!tiers.length) return null;
  return (
    <View testID="neutral-brief">
      <Section title={role ? w.of(hero.name, t.posName[role]) : w.title} note={w.what(tiers.length)}>
        <Card style={{ gap: 18 }}>
          {x ? null : <><TierTable /><Tx size={14} color={c.dim}>{b.n < MIN.neutral ? `${w.no} ${few(MIN.neutral)}` : w.soon(who)}</Tx></>}
          {!x ? null : tiers.map((y, i) => { const z = x.t[i], top = z?.l?.[0], g = top && neutralOf(tiers, top.k); return (
            <View key={i} testID={`brief-${i + 1}`} style={{ flexDirection: 'row', gap: 12, alignItems: top ? 'flex-start' : 'center' }}>
              {top ? <ItemArt k={top.k} w={56} name={g!.n[lang]} /> : <View style={{ width: 56 }} />}
              <View style={{ flex: 1, gap: 2 }}><Tx size={13} bold color={c.dim}>{`${w.tier(i + 1)}, ${w.since(mmss(y.at))}`}</Tx>{top ? <><Tx bold size={17}>{g!.n[lang]}</Tx>{g!.d ? <Tx testID="brief-does" size={15}>{flat(g!.d[lang])}</Tx> : null}<Tx size={13} color={c.dim}>{w.share(pct(top.n / z!.n, lang, 0), n(top.n), n(z!.n))}</Tx></> : <Tx size={14} color={c.dim}>{scopeText[lang].noTier(i + 1, n(z.n), MIN.neutral)}</Tx>}</View>
            </View>); })}
        </Card>
      </Section>
    </View>
  );
}
/** For the map, the farm pages and the objectives: what a camp leaves, when each tier opens and the way to the list. */
export function NeutralWay({ hero }: { /** On a hero's page the note about hero guides isn't needed. */ hero?: boolean }) {
  const { lang, notes } = useStore(), { go } = useNav(), w = neutralText[lang], tiers = tiersOf(notes); if (!tiers.length) return null;
  return (
    <Card testID="neutral-way" style={{ gap: 12 }}>
      <Tx bold size={18}>{w.map}</Tx><Tx size={15}>{`${w.mapNote} ${w.order}`}</Tx><TierTable />{hero ? null : <Tx size={14} color={c.dim}>{w.hero}</Tx>}
      <View style={{ flexDirection: 'row' }}><Chip label={w.see} onPress={() => go({ k: 'items', of: 'neutral' })} /></View>
    </Card>
  );
}
