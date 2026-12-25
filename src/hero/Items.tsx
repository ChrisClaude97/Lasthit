import { useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { BIG, coreShare, situational } from '../stats';
import { names } from '../notify';
import { items, purposes, useStore } from '../store';
import { GoodFacts, priceOf, useGoods } from '../goodFacts';
import { goodText } from '../goodText';
import { neutralText } from '../neutralText';
import type { Strings } from '../i18n';
import type { Hero } from '../types';
import { ItemArt } from '../art';
import { Bar, c, Card, Chip, clock, NoData, num, pct, s, Section, Tx } from '../ui';
import { Pending, useHero, type TabProps } from './shared';
import { SITUATIONAL } from './Situational';
import { Shortcuts } from './Jump';
import { Kit } from './Kit';
import { Neutrals } from './Neutrals';
import { Bags, BuildLine, Lift, Openings } from './Lift';
import { deepText } from '../deepText';

/** What is bought before the horn has no minute. */
const when = (at: number, t: Strings) => (at < 30 ? t.au.atStart : `${t.min} ${clock(at)}`);
interface Bought { k: string; share: number; n: number; wr: number | null; at: number }
/** An item of a list. Tapping it opens, right there, what it does, what it costs and what it is made of. */
function Opens({ k, children }: { k: string; children: ReactNode }) {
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
function List({ hero, rows, all, time = true }: { hero: Hero; rows: Bought[]; all: number; time?: boolean }) {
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
          </View>
        </Opens>
      ))}
      <Tx size={13} color={c.dim}>{sample(all)}</Tx>
    </Card>
  );
}
export default function Items({ hero, to }: TabProps) {
  const { b, role, who, t, lang, few, iname, sample } = useHero(hero), plan = b.plan, core = useRef<any>(null), neutral = useRef<any>(null), lift = useRef<any>(null), bags = useRef<any>(null), situ = useRef<any>(null), late = useRef<any>(null);
  // What neutral items do and when they come doesn't need any game.
  if (!plan) return <><NoData title={t.noData} why={few(MIN.proGames)} /><Neutrals hero={hero} /></>;
  const groups = situational(b.now, items, purposes) ?? [], all = num(plan.n, lang);
  return (
    <>
      <BuildLine hero={hero} />
      <Shortcuts list={[[t.itemsCore, core], [deepText[lang].lift, lift], [deepText[lang].bag, bags], [neutralText[lang].title, neutral], [t.situ, situ], [t.itemsLate, late]]} />
      <Section title={t.itemsStart} note={t.itemStartNote}><List hero={hero} all={plan.n} rows={plan.start} time={false} /></Section>
      <Openings hero={hero} />
      <Section title={t.itemsEarly} note={`${t.itemNote} ${t.ls.items.early}`}><List hero={hero} all={plan.n} rows={plan.early} />{plan.skipped.length ? <Tx testID="skipped" size={14} color={c.dim}>{t.ls.items.skipped(names(plan.skipped.map((e) => `${iname(e.k)}, ${pct(e.share, lang, 0)} (${e.spent ? t.ls.items.spent : t.ls.items.piece})`), lang, 9))}</Tx> : null}</Section>
      <Kit hero={hero} />
      <View ref={core}><Section title={t.itemsCore} note={role ? t.ls.items.main(t.posName[role], pct(coreShare(role), lang, 0), role > 3, pct(coreShare(role > 3 ? 1 : 5), lang, 0), num(BIG, lang)) : undefined}><List hero={hero} all={plan.n} rows={plan.main} /></Section></View>
      <View ref={lift}><Lift hero={hero} /></View>
      <View ref={bags}><Bags hero={hero} /></View>
      <View ref={neutral}><Neutrals hero={hero} /></View>
      <View ref={situ}><Section title={t.situ} note={t.situNote(who)}>
        {to ? <View style={{ flexDirection: 'row' }}><Chip label={t.va.see} onPress={() => to(SITUATIONAL)} /></View> : null}
        {groups.length ? groups.map((g) => (
          <Card key={g.purpose} style={{ gap: 8 }}>
            <View><Tx bold size={17}>{t.purpose[g.purpose]}</Tx><Tx size={13} color={c.dim}>{t.does[g.purpose]}</Tx></View>
            {g.rows.map((r) => (
              <Opens key={r.k} k={r.k}>
                <View style={s.between}>
                  <ItemArt k={r.k} /><Tx style={{ flex: 1 }}>{iname(r.k)}</Tx>
                  <View style={{ alignItems: 'flex-end' }}><Tx size={14}>{when(r.at, t)}</Tx><Tx size={13} color={c.dim}>{t.of(num(r.n, lang), all)}</Tx></View>
                </View>
              </Opens>
            ))}
            <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
          </Card>
        )) : <NoData title={t.noData} />}
      </Section></View>
      <Section title={t.itemsFlex}><List hero={hero} all={plan.n} rows={plan.flex} /></Section>
      <View ref={late}><Section title={t.itemsLate} note={t.lateNote}><List hero={hero} all={plan.n} rows={plan.late} /></Section></View>
      <Pending title={t.avoid} />
    </>
  );
}
