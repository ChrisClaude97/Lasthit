import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import Combos from '../hero/Combos';
import Counters from '../hero/Counters';
import Farm from '../hero/Farm';
import Items from '../hero/Items';
import Lane from '../hero/Lane';
import MapTab from '../hero/MapTab';
import Overview from '../hero/Overview';
import Situational from '../hero/Situational';
import Skills from '../hero/Skills';
import { SideOf, Sides, type TabProps } from '../hero/shared';
import { CONNECTED, site } from '../creators/api';
import HeroGuides from '../creators/HeroGuides';
import { Copied, Icon, PATHS, useLink } from '../creators/parts';
import { Attribute, Banner, Portrait, Positions } from '../art';
import { GuideFeedback } from './Feedback';
import { opens, pickPos, type Side } from '../pick';
import { heroById, useStore } from '../store';
import { c, chosen, day, Head, Tx } from '../ui';
import { Cols, Full, useWide } from '../wide';

/** Same order as `tabs` in i18n. */
const TABS = [Overview, Skills, Items, Situational, Combos, Lane, Farm, MapTab, Counters, ({ hero }: TabProps) => <HeroGuides hero={hero} inside />];
/** Counters come from every ranked match of 7,000 MMR or more, and guides from their authors: the switch changes nothing there. */
const BOTH = TABS.length - 2;
export default function HeroScreen({ id, back, open }: { id: number; back: () => void; open: (id: number) => void }) {
  const { snap, t, lang, fav, toggleFav, visit } = useStore(), [tab, setTab] = useState(0), [side, setSide] = useState<Side>(() => opens(snap, id));
  const page = useRef<ScrollViewInstance>(null), bar = useRef<ScrollViewInstance>(null), left = useRef<number[]>([]);
  const hero = heroById.get(id)!, on = fav.includes(id), Body = TABS[tab], link = useLink(), url = `${site()}/h/${hero.key}`;
  const pos = pickPos(snap, id)?.v;
  useEffect(() => { visit(id); setTab(0); setSide(opens(snap, id)); bar.current?.scrollTo({ x: 0, animated: false }); }, [id]);
  useEffect(() => page.current?.scrollTo({ y: 0, animated: false }), [id, tab]);
  const wide = useWide(), sides = tab < BOTH ? <Full><Sides hero={hero} side={side} set={setSide} /></Full> : null;
  /** What the back arrow, the portrait, the star and the share button leave for the name: the whole name always fits. */
  const { width } = useWindowDimensions(), room = wide ? 900 : width - (CONNECTED ? 226 : 178);
  const go = (i: number) => { setTab(i); bar.current?.scrollTo({ x: Math.max(0, (left.current[i] ?? 0) - 90), animated: true }); };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: wide ? 10 : 4, paddingHorizontal: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={back} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <Tx size={34} style={{ lineHeight: 38 }}>‹</Tx>
          </Pressable>
          <Portrait hero={hero} w={wide ? 70 : 56} />
          <View style={{ flex: 1 }}>
            <Head size={Math.min(28, Math.max(16, Math.floor(room / (0.39 * hero.name.length))))} numberOfLines={1}>{hero.name}</Head>
            <Tx size={13} color={c.dim} numberOfLines={room < 160 ? 2 : 1}>{`${t.patch} ${snap.patch.latest}, ${day(snap.generatedAt, lang)}`}</Tx>
          </View>
          <Pressable accessibilityRole="button" {...chosen(on)} accessibilityLabel={on ? t.delFav : t.addFav} onPress={() => toggleFav(id)}
            style={{ width: 48, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <Tx size={28} color={on ? c.hot : c.dim} style={{ lineHeight: 32 }}>{on ? '\u2605' : '\u2606'}</Tx>
          </Pressable>
          {CONNECTED ? (
            <Pressable testID="share-hero" accessibilityRole="button" accessibilityLabel={link.done ? t.say.copied : t.cr.shareHero(hero.name)} onPress={() => link.give(t.cr.shareHeroText(hero.name), url)} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={link.done ? 'm5 12.5 4.5 4.5L19 7.5' : PATHS.share} size={22} color={link.done ? c.good : c.dim} />
            </Pressable>
          ) : null}
        </View>
        {link.done ? <View style={{ paddingHorizontal: 16, paddingTop: 6 }}><Copied url={url} /></View> : null}
        <ScrollView ref={bar} horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: 6, borderBottomWidth: 1, borderBottomColor: c.line }} contentContainerStyle={{ paddingHorizontal: 8 }}>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row' }}>
            {t.tabs.map((label, i) => (
              <Pressable key={label} accessibilityRole="tab" aria-selected={i === tab} onPress={() => go(i)} onLayout={(e) => { left.current[i] = e.nativeEvent.layout.x; }}
                style={{ minHeight: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: i === tab ? c.hot : 'transparent' }}>
                <Tx size={16} bold color={i === tab ? c.ink : c.dim}>{label}</Tx>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
      <ScrollView ref={page} keyboardShouldPersistTaps="handled" contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 40 }}><SideOf.Provider value={side}><Cols gap={26}>
        {wide ? sides : null}
        {tab ? null : (
          <Banner hero={hero}>
            <View style={{ paddingHorizontal: 16, paddingBottom: 14, gap: 4 }}>
              <Head size={34} accessibilityRole="none" numberOfLines={2}>{hero.name}</Head>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Attribute attr={hero.attr} /><Tx size={14} bold>{t.attr[hero.attr]}</Tx></View>
                {pos ? <Positions list={pos.map((p) => p.pos)} color={c.ink} /> : null}
              </View>
            </View>
          </Banner>
        )}
        {wide ? null : sides}
        <Body hero={hero} open={open} to={go} />
        <GuideFeedback hero={id} tab={tab} />
      </Cols></SideOf.Provider></ScrollView>
    </View>
  );
}
