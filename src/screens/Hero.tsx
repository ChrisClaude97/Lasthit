import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View, type ScrollViewInstance } from 'react-native';
import Combos from '../hero/Combos';
import Counters from '../hero/Counters';
import Farm from '../hero/Farm';
import Items from '../hero/Items';
import Lane from '../hero/Lane';
import MapTab from '../hero/MapTab';
import Matches from '../hero/Matches';
import Overview from '../hero/Overview';
import Situational from '../hero/Situational';
import { Always } from '../hero/Teach';
import Skills from '../hero/Skills';
import { From, Small } from '../hero/Source';
import { MIN, SMALL } from '../config';
import { Moved, NoRole, OneSide, RoleOf, Roles, SideNotes, SideOf, Sides, ThinPro, type TabProps } from '../hero/shared';
import Quick from '../hero/Quick';
import { fastText } from '../fastText';
import { CONNECTED, site, useServer } from '../creators/api';
import HeroGuides from '../creators/HeroGuides';
import { Copied, Icon, PATHS, useLink } from '../creators/parts';
import { Bones, Portrait } from '../art';
import { GuideFeedback } from './Feedback';
import { mainRole, opens, rolesIn, type Side } from '../pick';
import { useTitle, useView, viewAt } from '../address';
import { ageOf, newest, STALE } from '../age';
import { scopeText } from '../scopeText';
import { asQuery, fromQuery, slugOf, SLUGS, TAB_ORDER } from '../nav';
import { heroById, useStore } from '../store';
import { say } from '../toast';
import { c, Chip, chosen, Head, moment, Tx } from '../ui';
import { Cols, Full, useWide, useWidth } from '../wide';

/** Same order as `tabs` in i18n. */
const TABS = [Overview, Skills, Items, Situational, Combos, Lane, Farm, MapTab, Counters, ({ hero, to }: TabProps) => <HeroGuides hero={hero} inside={() => to?.(0)} />, Matches];
/** Counters come from every ranked match of 7,000 MMR or more, and guides from their authors: the switch changes nothing there. */
const BOTH = 8;
/** The latest games choose between 7k+, pro and both there. */
const MATCHES = 10;
/** Control, times and allies are the hero's in any position. */
const COMBOS = 4;
/** On every tab, above it: the numbers are older than they should be, or the last update failed. Nothing when they are fresh. */
function Age({ side }: { side: Side }) {
  const { snap, status, lang } = useStore(), now = Date.now() / 1000, /** Days without a professional match do not make the data old: the 7k+ ones say when it is. */ x = ageOf(newest(snap, 'ranked'), snap.generatedAt, status, now), w = scopeText[lang]; if (!x) return null; const last = newest(snap, side), at = moment(last, lang), h = String(Math.max(0, Math.floor((now - last) / 3600)));
  return <View testID="data-age" style={{ marginHorizontal: 16, marginTop: 6, borderLeftWidth: 4, borderLeftColor: c.warn, paddingLeft: 10 }}><Tx size={14} bold>{x.failed ? w.failed(at, h) : w.old(at, h, STALE)}</Tx></View>;
}
export default function HeroScreen({ id, pos: asked, back, open }: { id: number; /** The position it was opened with. */ pos?: number; back: () => void; open: (id: number) => void }) {
  const hero = heroById.get(id)!, base = `/h/${slugOf(hero)}`, { snap, t, lang, fav, toggleFav, visit, full, stuck, needAll } = useStore(), [start] = useState(() => viewAt(base)), [tab, setTab] = useState(() => Math.max(0, SLUGS.indexOf(start.split('?')[0].replace(/^\//, '')))), usual = opens(snap, id), [side, setSide] = useState<Side>(() => { const x = fromQuery(start)('side'); return x === 'pro' ? 'pro' : x === '7k' ? 'ranked' : usual; }), [picked, setPicked] = useState(() => { const x = asked || Number(fromQuery(start)('pos')); return [1, 2, 3, 4, 5].includes(x) ? x : 0; });
  /** The position on screen: the one they chose, or the one the hero is played in most. */
  const role = picked || mainRole(snap, id, side), real = rolesIn(snap, id, side), empty = !!role && !real.some((r) => r.pos === role);
  /** When the other side hardly plays that position: where it was, and where it went. */
  const [moved, setMoved] = useState<{ from: number; to: number; side: Side } | null>(null), [mine, setMine] = useState(() => !!picked), choose = (p: number) => { setMoved(null); setPicked(p); setMine(true); };
  /**
   * The other side keeps the position on screen. One they chose themselves never changes on its own, also when that side has no guide for it: the page says so and offers the others.
   * One that nobody chose, only the usual one of the hero, goes to the position that side does play, and says so: an empty page is no answer to a tap.
   */
  const turn = (s: Side) => {
    if (s === side) return; const there = rolesIn(snap, id, s).filter((r) => s !== 'pro' || r.n >= MIN.proGames), back = moved && there.some((r) => r.pos === moved.from) ? moved.from : 0, to = back || (role && !mine && there.length && !there.some((r) => r.pos === role) ? there[0].pos : role);
    setMoved(!back && role && to !== role ? { from: role, to, side: s } : null); if (to) setPicked(to); setSide(s);
  };
  const { me } = useServer(), page = useRef<ScrollViewInstance>(null), bar = useRef<ScrollViewInstance>(null), left = useRef<number[]>([]);
  const on = fav.includes(id), Body = TABS[tab], link = useLink(), view = `${tab ? `/${SLUGS[tab]}` : ''}${asQuery({ pos: picked || '', side: side !== usual && (side === 'pro' ? 'pro' : '7k') })}`, url = `${site()}${base}${view}`;
  useView(base, view); useTitle(`${hero.name}${picked ? ` ${t.posName[picked]}` : ''}${tab ? `: ${t.tabs[tab]}` : ''}`);
  // Each hero is a page of its own: what the address says of the tab is only read when it opens.
  useEffect(() => visit(id), [id]);
  useEffect(() => page.current?.scrollTo({ y: 0, animated: false }), [id, tab]);
  // The first screen is made with the light part of the data. The rest comes meanwhile.
  useEffect(() => { if (!full) needAll(); }, [full, needAll]);
  const wide = useWide(), notes = tab < BOTH || tab === MATCHES ? <SideNotes hero={hero} side={side} role={role} note={tab === COMBOS ? t.ro.combos : t.ro.note} sides={tab !== MATCHES} /> : null, source = tab === MATCHES || (empty && tab < BOTH && tab !== COMBOS) ? null : <From hero={hero} tab={tab} />, few = tab < BOTH && !empty && real.find((r) => r.pos === role), /** A couple of pro games are no guide: one card says so, instead of a page made with them. */ thin = side === 'pro' && !!few && few.n < MIN.proGames && tab !== COMBOS;
  /** Only what is chosen and what changes how to read the page. Where the numbers come from goes under them. */
  const sides = tab > BOTH - 1 && tab !== MATCHES && side === 'ranked' ? null : <Full style={{ gap: 12 }}>{tab === MATCHES ? <Roles hero={hero} side={side} role={role} set={choose} /> : tab < BOTH ? <><Roles hero={hero} side={side} role={role} set={choose} /><Sides hero={hero} side={side} set={turn} role={role} told={thin}>{moved && moved.side === side && moved.to === role ? <Moved hero={hero} {...moved} back={() => turn(side === 'pro' ? 'ranked' : 'pro')} /> : null}</Sides></> : side === 'pro' ? <OneSide guides={tab === BOTH + 1} back={() => turn('ranked')} /> : null}{few && few.n >= MIN.proGames && few.n < SMALL ? <Small n={few.n} /> : null}</Full>;
  /** What the back arrow, the portrait, the star and the share button leave for the name: the whole name always fits. */
  const room = useWidth((w) => (wide ? 900 : w - (CONNECTED ? 226 : 178)));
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
            <Head h={1} size={Math.min(28, Math.max(16, Math.floor(room / (0.39 * hero.name.length))))} numberOfLines={1}>{hero.name}</Head>
            <Tx fixed size={14} color={c.dim} numberOfLines={3}>{scopeText[lang].upTo(snap.patch.latest, moment(newest(snap, side), lang))}</Tx>
          </View>
          <Pressable accessibilityRole="button" {...chosen(on)} accessibilityLabel={on ? t.delFav : t.addFav} onPress={() => { toggleFav(id); say(on ? t.cl.favOff(hero.name) : me ? t.cl.favIn(hero.name) : t.cl.favOn(hero.name)); }}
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
        <Age side={side} />
        <ScrollView ref={bar} horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: 6, borderBottomWidth: 1, borderBottomColor: c.line }} contentContainerStyle={{ paddingHorizontal: 8 }}>
          <View accessibilityRole="tablist" style={{ flexDirection: 'row' }}>
            {TAB_ORDER.map((i) => [t.tabs[i], i] as const).map(([label, i]) => (
              <Pressable key={label} accessibilityRole="tab" aria-selected={i === tab} onPress={() => go(i)} onLayout={(e) => { left.current[i] = e.nativeEvent.layout.x; if (i === tab && i > 2) bar.current?.scrollTo({ x: Math.max(0, e.nativeEvent.layout.x - 90), animated: false }); }}
                style={{ minHeight: 48, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: i === tab ? c.hot : 'transparent' }}>
                <Tx size={16} bold color={i === tab ? c.ink : c.dim}>{label}</Tx>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
      <ScrollView ref={page} keyboardShouldPersistTaps="handled" contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 40 }}><SideOf.Provider value={side}><RoleOf.Provider value={role}><Cols gap={26}>
        {tab ? null : <Full><Quick hero={hero} side={side} role={role} open={open} wide={wide} /></Full>}
        {full ? sides : null}
        {!full ? <Full testID="loading-all" style={{ gap: 14 }}><Tx color={c.dim}>{stuck ? t.say.loadFail : fastText[lang].rest}</Tx>{stuck ? <View style={{ flexDirection: 'row' }}><Chip label={t.say.reload} onPress={needAll} /></View> : <Bones n={tab ? 5 : 2} />}</Full> : empty && tab < BOTH && tab !== COMBOS ? <><NoRole hero={hero} side={side} role={role} set={choose} setSide={turn} /><Always hero={hero} tab={tab} open={open} /></> : thin ? <><ThinPro hero={hero} role={role} n={few ? few.n : 0} back={() => turn('ranked')} /><Always hero={hero} tab={tab} open={open} /></> : <Body key={`${side}${role}`} hero={hero} open={open} to={go} />}
        {full ? <Full testID="sources" style={{ gap: 10 }}><Head h={2} size={22}>{fastText[lang].sources}</Head>{source}{notes}</Full> : null}
        <GuideFeedback hero={id} tab={tab} />
      </Cols></RoleOf.Provider></SideOf.Provider></ScrollView>
    </View>
  );
}
