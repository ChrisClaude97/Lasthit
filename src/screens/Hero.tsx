import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import Combos from '../hero/Combos';
import Counters from '../hero/Counters';
import Farm from '../hero/Farm';
import Items from '../hero/Items';
import Lane from '../hero/Lane';
import MapTab from '../hero/MapTab';
import Overview from '../hero/Overview';
import Skills from '../hero/Skills';
import { OldNote, type TabProps } from '../hero/shared';
import { CONNECTED, site } from '../creators/api';
import HeroGuides from '../creators/HeroGuides';
import { canShare, copy, Icon, PATHS, share } from '../creators/parts';
import { Attribute, Banner, Portrait, Positions } from '../art';
import { GuideFeedback } from './Feedback';
import { blocks, oldTabs } from '../pick';
import { heroById, items, previous, useStore } from '../store';
import { c, day, Head, Tx } from '../ui';

/** The phone's own share sheet, or the link on the clipboard. */
function ShareHero({ name, url }: { name: string; url: string }) {
  const { t } = useStore(), [done, setDone] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={done ? t.cr.copied : t.cr.shareHero(name)} onPress={() => (canShare() ? share(t.cr.shareHeroText(name), url) : copy(url).then(() => { setDone(true); setTimeout(() => setDone(false), 2500); }).catch(() => {}))} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}>
      <Icon d={done ? 'm5 12.5 4.5 4.5L19 7.5' : PATHS.share} size={22} color={done ? c.good : c.dim} />
    </Pressable>
  );
}
/** Same order as `tabs` in i18n. */
const TABS = [Overview, Skills, Items, Combos, Lane, Farm, MapTab, Counters, ({ hero }: TabProps) => <HeroGuides hero={hero} inside />];
export default function HeroScreen({ id, back, open }: { id: number; back: () => void; open: (id: number) => void }) {
  const { snap, t, lang, fav, toggleFav, visit } = useStore(), [tab, setTab] = useState(0);
  const page = useRef<ScrollViewInstance>(null), bar = useRef<ScrollViewInstance>(null), left = useRef<number[]>([]);
  const hero = heroById.get(id)!, on = fav.includes(id), Body = TABS[tab];
  const b = useMemo(() => blocks(hero, snap, previous, items), [hero, snap]), old = oldTabs(b), pos = b.pos?.v;
  useEffect(() => { visit(id); setTab(0); bar.current?.scrollTo({ x: 0, animated: false }); }, [id]);
  useEffect(() => page.current?.scrollTo({ y: 0, animated: false }), [id, tab]);
  const go = (i: number) => { setTab(i); bar.current?.scrollTo({ x: Math.max(0, (left.current[i] ?? 0) - 90), animated: true }); };
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={back} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <Tx size={34} style={{ lineHeight: 38 }}>‹</Tx>
          </Pressable>
          <Portrait hero={hero} w={70} />
          <View style={{ flex: 1 }}>
            <Head size={28} numberOfLines={1}>{hero.name}</Head>
            <Tx size={13} color={c.dim} numberOfLines={1}>{`${t.patch} ${snap.patch.latest}, ${day(snap.generatedAt, lang)}`}</Tx>
          </View>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={on ? t.delFav : t.addFav} onPress={() => toggleFav(id)}
            style={{ width: 48, height: 52, alignItems: 'center', justifyContent: 'center' }}>
            <Tx size={28} color={on ? c.hot : c.dim} style={{ lineHeight: 32 }}>{on ? '\u2605' : '\u2606'}</Tx>
          </Pressable>
          {CONNECTED ? <ShareHero name={hero.name} url={`${site()}/h/${hero.key}`} /> : null}
        </View>
        <ScrollView ref={bar} horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: 6, borderBottomWidth: 1, borderBottomColor: c.line }} contentContainerStyle={{ paddingHorizontal: 8 }}>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row' }}>
            {t.tabs.map((label, i) => (
              <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: i === tab }} onPress={() => go(i)} onLayout={(e) => { left.current[i] = e.nativeEvent.layout.x; }}
                style={{ minHeight: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: i === tab ? c.hot : 'transparent' }}>
                <Tx size={16} bold color={i === tab ? c.ink : c.dim}>{label}</Tx>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        {old[tab] ? <View testID="old-bar" style={{ backgroundColor: c.old, paddingHorizontal: 16, paddingVertical: 4 }}><Tx size={14} bold color="#1B1238">{t.oldBar(previous.patch)}</Tx></View> : null}
      </View>
      <ScrollView ref={page} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 26, paddingBottom: 40 }}>
        {tab ? null : (
          <Banner hero={hero}>
            <View style={{ padding: 14, gap: 5, alignItems: 'flex-start' }}>
              <Head size={34} accessibilityRole="none" style={{ maxWidth: '62%', textShadowColor: 'rgba(0,0,0,0.7)', textShadowRadius: 8 }}>{hero.name}</Head>
              <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10, backgroundColor: 'rgba(8,34,38,0.82)', borderRadius: 9, paddingHorizontal: 9, paddingVertical: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Attribute attr={hero.attr} /><Tx size={14} bold>{t.attr[hero.attr]}</Tx></View>
                {pos && !b.pos!.old ? <Positions list={pos.map((p) => p.pos)} color={c.ink} /> : null}
              </View>
            </View>
          </Banner>
        )}
        {old[tab] ? <OldNote hero={hero} full={!tab} /> : null}<Body hero={hero} open={open} />
        <GuideFeedback hero={id} tab={tab} />
      </ScrollView>
    </View>
  );
}
