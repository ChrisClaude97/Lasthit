import { useRef } from 'react';
import { View } from 'react-native';
import { MIN } from '../config';
import { scopeText } from '../scopeText';
import { BIG, coreShare, LATE, situational } from '../stats';
import { names } from '../notify';
import { items, purposes } from '../store';
import { neutralText } from '../neutralText';
import { ItemArt } from '../art';
import { c, Card, Chip, clock, NoData, num, pct, s, Section, Tx } from '../ui';
import { LateGame, List, Opens, when } from './Bought';
import { useSameItems } from './same';
import { useHero, type TabProps } from './shared';
import Start from './Start';
import { Routes, Week } from './Steps';
import { SITUATIONAL } from './Situational';
import { Shortcuts } from './Jump';
import { Kit } from './Kit';
import { Neutrals } from './Neutrals';
import { Bags, BuildLine, Lift, Openings } from './Lift';
import { deepText } from '../deepText';

export default function Items({ hero, to }: TabProps) {
  const { b, role, side, who, t, lang, few, iname, sample } = useHero(hero), plan = b.plan, core = useRef<any>(null), neutral = useRef<any>(null), lift = useRef<any>(null), bags = useRef<any>(null), situ = useRef<any>(null), late = useRef<any>(null), same = useSameItems(hero, side, role, b.n);
  // What neutral items do and when they come doesn't need any game.
  if (!plan) return <><NoData title={t.noData} why={few(MIN.proGames)} /><LateGame hero={hero} /><Neutrals hero={hero} /></>;
  const groups = situational(b.now, items, purposes) ?? [], all = num(plan.n, lang);
  return (
    <>
      {same ? <Tx testID="same-items" size={14} color={c.dim}>{same}</Tx> : null}
      <Routes hero={hero} />
      <Week hero={hero} />
      <BuildLine hero={hero} />
      <Shortcuts list={[[t.itemsCore, core], [t.itemsLate, late], [deepText[lang].lift, lift], [deepText[lang].bag, bags], [neutralText[lang].title, neutral], [t.situ, situ]]} />
      <Start hero={hero} plan={plan} />
      <Openings hero={hero} />
      <Section title={t.itemsEarly} note={`${t.itemNote} ${t.ls.items.early}`}><List hero={hero} all={plan.n} rows={plan.early} />{plan.skipped.length ? <Tx testID="skipped" size={14} color={c.dim}>{t.ls.items.skipped(names(plan.skipped.map((e) => `${iname(e.k)}, ${pct(e.share, lang, 0)} (${e.spent ? t.ls.items.spent : t.ls.items.piece})`), lang, 9))}</Tx> : null}</Section>
      <Kit hero={hero} />
      <View ref={core}><Section title={t.itemsCore} note={role ? t.ls.items.main(t.posName[role], pct(coreShare(role), lang, 0), role > 3, pct(coreShare(role > 3 ? 1 : 5), lang, 0), num(BIG, lang), clock(LATE)) : undefined}><List hero={hero} all={plan.n} rows={plan.mid} /></Section></View>
      <View ref={late}><LateGame hero={hero} /></View>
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
                  <ItemArt k={r.k} /><View style={{ flex: 1 }}><Tx>{iname(r.k)}</Tx>{r.also.length ? <Tx testID="also" size={13} color={c.dim}>{scopeText[lang].also(r.also.map((p) => t.purpose[p].charAt(0).toLowerCase() + t.purpose[p].slice(1)).join(', '))}</Tx> : null}</View>
                  <View style={{ alignItems: 'flex-end' }}><Tx size={14}>{when(r.at, t)}</Tx><Tx size={13} color={c.dim}>{t.of(num(r.n, lang), all)}</Tx></View>
                </View>
              </Opens>
            ))}
            <Tx size={13} color={c.dim}>{sample(plan.n)}</Tx>
          </Card>
        )) : <NoData title={t.noData} />}
      </Section></View>
      <Section title={t.itemsFlex}><List hero={hero} all={plan.n} rows={plan.flex} /></Section>
    </>
  );
}
