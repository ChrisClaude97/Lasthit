import { SofiaSans_400Regular } from '@expo-google-fonts/sofia-sans/400Regular';
import { SofiaSans_700Bold } from '@expo-google-fonts/sofia-sans/700Bold';
import { SofiaSansExtraCondensed_800ExtraBold } from '@expo-google-fonts/sofia-sans-extra-condensed/800ExtraBold';
import './src/press';
import { FontDisplay, useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Linking, Platform, Pressable, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { first, goBack, READS, useAddress, type Spot } from './src/address';
import Account, { Following, MyGuides, Reset, Verify } from './src/creators/Account';
import { OVER_OPEN } from './src/config';
import { ApiProvider, CONNECTED, useServer } from './src/creators/api';
import { Manage } from './src/creators/Profile';
import GuidePage from './src/creators/GuidePage';
import HeroGuides from './src/creators/HeroGuides';
import { AlertsProvider } from './src/alerts';
import { AskSheet } from './src/AlertsUI';
import { phone } from './src/phone';
import { Button, FrontContext, Page as CreatorPage } from './src/creators/parts';
import { OwnerPage } from './src/creators/Owner';
import { Notices, UserPage } from './src/creators/People';
import CreatorsTab from './src/creators/Tab';
import Write from './src/creators/Write';
import { here, Safe, watchErrors } from './src/crash';
import { atTheDoor, OPEN, PANEL_AT, litOf, NavContext, pageOf, tabOf, ShownContext, useNav, useShown, type Nav, type Page } from './src/nav';
import Data from './src/screens/Data';
import Draft from './src/screens/Draft';
import HeroScreen from './src/screens/Hero';
import Heroes from './src/screens/Heroes';
import Home from './src/screens/Home';
import MapScreen from './src/screens/MapScreen';
import PatchPage from './src/screens/Patch';
import Feedback from './src/screens/Feedback';
import Install from './src/screens/Install';
import Invite, { Invited } from './src/screens/Invite';
import Goods from './src/screens/Goods';
import Learn, { MapPage } from './src/screens/Learn';
import { midwayOn } from './src/midway';
import Midway from './src/screens/Midway';
import Legal from './src/screens/Legal';
import Lost from './src/screens/Lost';
import News from './src/screens/News';
import Tiers from './src/screens/Tiers';
import Panel from './src/screens/Panel';
import Settings from './src/screens/Settings';
import Summary from './src/screens/Summary';
import Picks from './src/screens/Picks';
import Menu from './src/Menu';
import { InstallButton, InstallSheet } from './src/screens/Install';
import { Whole } from './src/Whole';
import { useWide, useWidth } from './src/wide';
import { useRoom } from './src/keyboard';
import { followNew, keepOffline, useOnline } from './src/online';
import { OverProvider } from './src/overlay/Over';
import { ScanProvider } from './src/scan/scan';
import { TipsProvider } from './src/tips/door';
import { TimerBar, TimerProvider } from './src/timer';
import { allPictures } from './src/images';
import { saveOnWifi } from './src/pictures';
import { warmMap } from './src/map/RealMap';
import { heroById, heroes, items, StoreProvider, useStore } from './src/store';
import LateNote from './src/LateNote';
import { Toasts } from './src/toast';
import { AnswerFirst, c, day, Tx } from './src/ui';

const Screen = ({ p }: { p: Page }) => {
  const { go, back } = useNav(), { me } = useServer(), openHero = (id: number, pos?: number) => go({ k: 'hero', id, ...(pos ? { pos } : {}) });
  switch (p.k) {
    case 'hero': return <HeroScreen id={p.id} pos={p.pos} back={back} open={(id) => go({ k: 'hero', id })} />;
    case 'guides': { const h = heroById.get(p.hero)!; return <CreatorPage title={h.name}><HeroGuides hero={h} /></CreatorPage>; }
    case 'guide': return <GuidePage id={p.id} />;
    case 'user': return <UserPage name={p.name} />;
    case 'write': return <Write id={p.id} hero={p.hero} />;
    case 'account': return <Account join={p.join} act={p.act} hero={p.hero} />;
    case 'manage': return me ? <Manage me={me} /> : <Account act />;
    case 'picks': return <Picks />;
    case 'verify': return <Verify token={p.token} />;
    case 'reset': return <Reset token={p.token} />;
    case 'install': return <Install />;
    case 'mine': return <MyGuides />;
    case 'notices': return <Notices />;
    case 'owner': return <OwnerPage />;
    case 'following': return <Following />;
    case 'patch': return <PatchPage hero={p.hero} />;
    case 'settings': return <Settings />;
    case 'summary': return <Summary />;
    case 'draft': return <Draft open={openHero} compare={p} />;
    case 'learn': return <Learn card={p.card} />;
    case 'midway': return midwayOn() ? <Midway /> : <Home open={openHero} seeAll={() => go({ k: 'tiers' })} />;
    case 'items': return <Goods of={p.of} />;
    case 'panel': return <Panel tab={p.tab} />;
    case 'news': return <News />;
    case 'tiers': return <Tiers pos={p.pos} />;
    case 'map': return <MapPage tab={p.tab} plan={p.plan} kind={p.kind} />;
    case 'feedback': return <Feedback kind={p.kind} about={p.about} />;
    case 'legal': return <Legal doc={p.doc} />;
    case 'invite': return <Invite />;
    case 'invited': return <Invited name={p.name} />;
    case 'lost': return <Lost at={p.at} hero={p.hero} />;
  }
};
/** These read matchups, items or the patch before. On the website that part arrives a moment after opening. */
/** Pages of numbers: a long text never goes before them. */
const NUMBERS: Page['k'][] = ['hero', 'draft', 'patch', 'items', 'map', 'summary', 'tiers'];
const DEEP: Page['k'][] = ['hero', 'guides', 'draft', 'patch', 'learn', 'items', 'map', 'summary'];
/** The part of the screen the phone's keyboard leaves free. It is apart from the pages so that the keyboard coming up or going away never draws them again: a button drawn again in the middle of a tap loses it. */
function Above({ children }: { children: ReactNode }) {
  const room = useRoom();
  // The three parts of `flex` are always written, never `flex` itself: taking away one part of it afterwards also took away the rest, and once the keyboard closed the page went back to the top and was taller than the screen.
  return <SafeAreaView style={{ backgroundColor: c.bg, flexGrow: room ? 0 : 1, flexShrink: room ? 0 : 1, flexBasis: room ? 'auto' : '0%', height: room ?? 'auto' }}>{children}</SafeAreaView>;
}
const FADE = { height: 26, marginTop: -26, pointerEvents: 'none', zIndex: 1, backgroundImage: 'linear-gradient(transparent,var(--bg))' };
/** The hero of a page, to write its name while its numbers arrive. */
const nameOf = (p: Page) => heroById.get((p.k === 'hero' ? p.id : p.k === 'guides' ? p.hero : 0) as number)?.name;
const NoKeyboard = ({ children }: { children: ReactNode }) => (useRoom() ? null : children);
function Shell() {
  const { t, lang, late, status, snap, fav, loaded, door } = useStore(), { me, state, guides } = useServer(), online = useOnline(), [start] = useState(first), [tab, setTab] = useState(start.tab), [fresh, setFresh] = useState(0), [stack, setStack] = useState<Page[]>(start.stack), same = (a: Page | undefined, b: Page) => JSON.stringify(a) === JSON.stringify(b);
  const nav: Nav = useMemo(() => ({
    go: (p: Page) => setStack((s) => (same(s[s.length - 1], p) ? s : [...s, p])), back: () => { if (!goBack()) setStack((s) => s.slice(0, -1)); }, replace: (p: Page) => setStack((s) => [...s.slice(0, -1), p]),
    settle: (p: Page) => { if (same(held.current[held.current.length - 2], p)) nav.back(); else nav.replace(p); },
    section: (i: number) => { setStack([]); setTab(i); },
  }), []), held = useRef(stack); held.current = stack;
  const put = useCallback((x: Spot) => { setStack(x.stack); setTab(x.tab); }, []); useAddress({ stack, tab }, put);
  const open = (id: number, pos?: number) => nav.go({ k: 'hero', id, ...(pos ? { pos } : {}) });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => (stack.length ? (nav.back(), true) : tab ? (setTab(0), true) : false));
    return () => sub.remove();
  }, [stack, tab, nav]);
  // A shared link opens its guide or its creator.
  useEffect(() => {
    const follow = (url: string | null | undefined) => { const p = pageOf(url, heroes); if (p && (CONNECTED || ['hero', 'draft', 'patch', 'panel', 'learn', 'midway', 'items', 'news', 'legal', 'settings'].includes(p.k))) nav.go(p); else if (!p && url) { const i = tabOf(new URL(url, 'https://lasthit.invalid').pathname); if (i) { setStack([]); setTab(i); } } };
    if (!READS) Linking.getInitialURL().then(follow).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => follow(e.url));
    // A notification opens exactly what it talks about.
    const off = phone?.onTap(follow);
    return () => { sub.remove(); off?.(); };
  }, [nav]);
  // Official pictures are saved on the phone, a while after opening so the guide goes first.
  useEffect(() => { const x = setTimeout(() => saveOnWifi(allPictures({ heroes, items }, fav)), 6000); return () => clearTimeout(x); }, [snap, fav]);
  // The small map comes ahead of time, so the Map section never opens on an empty box.
  useEffect(() => { const x = setTimeout(warmMap, 3000); return () => clearTimeout(x); }, []);
  useEffect(keepOffline, []); useEffect(followNew, []);
  // The page with the menu that waits under the app goes once there is something to see.
  useEffect(() => { if (loaded) here(); }, [loaded]);
  const wide = useWide(), panel = stack[stack.length - 1]?.k === 'panel';
  const deep = stack.length > 0, lit = litOf(stack, tab), small = useWidth((w) => (w < 345 ? 11 : w < 375 ? 12 : 13));
  const pages = [<Home key="h" open={open} seeAll={() => { setFresh(fresh + 1); setTab(1); }} />, /* The button of the front page opens the whole list, without the filters of the last time. */ <Heroes key={`l${fresh}`} open={open} />, <CreatorsTab key="c" />, /* It chooses with the light part of the data and the pairs. Its plan waits for the rest on its own. */ <Draft key="r" open={open} />, <Whole key="m"><MapScreen /></Whole>, <Data key="d" />];
  // Nobody signed in: the first thing is the way in, also with a link to a page. Once in, that page opens.
  const way = useMemo(() => ({ linked: deep || tab > 0, install: <View style={{ flexDirection: 'row' }}><InstallButton label /></View> }), [deep, tab]);
  const gate = CONNECTED && !OVER_OPEN && loaded && atTheDoor({ inside: !!me, door, server: state }), front = gate && !(deep && OPEN.includes(stack[stack.length - 1].k));
  // Each tab is drawn the first time somebody opens it, and stays as they left it.
  const [seen, setSeen] = useState<number[]>([]); useEffect(() => { if (!deep && !gate && loaded) setSeen((s) => (s.includes(tab) ? s : [...s, tab])); }, [deep, gate, loaded, tab]);
  return (
    <NavContext.Provider value={nav}>
      <Above>
        <View style={{ flex: 1, flexDirection: 'row' }}>
        {wide && !gate ? <Menu lit={lit} top={stack[stack.length - 1]} tab={(i) => { setStack([]); setTab(i); }} open={(p) => setStack([p])} /> : null}
        <View style={{ flex: 1, minWidth: 0, ...(wide || front ? {} : { maxWidth: 640, marginHorizontal: 'auto' as const }) }}>
          {online ? null : <View testID="offline-bar" style={{ backgroundColor: c.raised, paddingHorizontal: 16, paddingVertical: 6 }}><Tx size={14} bold>{t.me.offline(day(snap.sources.ranked.to, lang))}</Tx></View>}
          {panel ? null : <TimerBar />}
          {late && !gate && stack[stack.length - 1]?.k !== 'patch' ? (
            <Pressable testID="late-bar" accessibilityRole="button" onPress={() => nav.go({ k: 'patch' })} style={{ backgroundColor: c.old, minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 6 }}>
              <Tx size={14} bold color={c.onOld}>{`${t.lateBar(status.live.latest, snap.patch.latest)} ${t.seeChanges}.`}</Tx>
            </Pressable>
          ) : null}
          {/* It stays as it was while they read the terms, so nothing they wrote is lost. */}
          {gate ? <View style={{ flex: 1, display: front ? 'flex' : 'none' }}><Safe page="front"><FrontContext.Provider value={way}><Account /></FrontContext.Provider></Safe></View> : null}
          {!gate && loaded && pages.map((p, i) => (seen.includes(i) || (!deep && tab === i) ? <ShownContext.Provider key={i} value={!deep && tab === i}><View style={{ flex: 1, display: deep || tab !== i ? 'none' : 'flex' }}><Safe page={`tab ${i}`}><AnswerFirst.Provider value={i !== 2}>{p}</AnswerFirst.Provider></Safe></View></ShownContext.Provider> : null))}
          {/* Pages underneath stay as they were, so going back finds the same place. */}
          {stack.map((p, i) => gate && !OPEN.includes(p.k) ? null : <ShownContext.Provider key={`${i}${JSON.stringify(p)}`} value={i === stack.length - 1}><View style={{ flex: 1, display: i === stack.length - 1 ? 'flex' : 'none' }}><Safe page={p.k} back={nav.back} drafts={p.k === 'write'}><AnswerFirst.Provider value={NUMBERS.includes(p.k)}>{DEEP.includes(p.k) && p.k !== 'hero' ? <Whole title={nameOf(p)}><Screen p={p} /></Whole> : <Screen p={p} />}</AnswerFirst.Provider></Safe></View></ShownContext.Provider>)}
          {/* The page fades right above the bar, so it is clear that it goes on below. */}
          {gate || wide ? null : <NoKeyboard><View style={FADE as object} /><View testID="bar" accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.card, paddingHorizontal: 2, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
            {([[t.home, 0], [t.heroes, 1], [t.cr.tab, 2], [t.draft, 3], [t.map, 4], ['Panel', PANEL_AT]] as const).filter(([, i]) => i !== 2 || guides).map(([label, i]) => (
              <Pressable key={label} accessibilityRole="tab" aria-selected={lit === i} onPress={() => { if (i === PANEL_AT) { if (stack[stack.length - 1]?.k !== 'panel') setStack([{ k: 'panel' }]); } else { setStack([]); setTab(i); } }} style={{ flexGrow: 1, minWidth: small === 11 ? 0 : 40, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <View style={{ width: 24, height: 4, borderRadius: 2, backgroundColor: lit === i ? c.hot : 'transparent' }} />
                <Tx bold fixed size={small} numberOfLines={1} color={lit === i ? c.ink : c.dim}>{label}</Tx>
              </Pressable>
            ))}
          </View></NoKeyboard>}
        </View>
        </View>
        <LateNote /><InstallSheet /><AskSheet /><Toasts />
      </Above>
    </NavContext.Provider>
  );
}
watchErrors();
/** On a slow connection the website answers first with the letters the device has and puts ours when they arrive. After the first visit they are always here. */
const PATIENCE = 250, web = (x: number) => (Platform.OS === 'web' ? { uri: x as unknown as string, display: FontDisplay.SWAP } : x);
const LETTERS = { SofiaSans_400Regular: web(SofiaSans_400Regular), SofiaSans_700Bold: web(SofiaSans_700Bold), SofiaSansExtraCondensed_800ExtraBold: web(SofiaSansExtraCondensed_800ExtraBold) };
export default function App() {
  const [ready, failed] = useFonts(LETTERS), [late, setLate] = useState(false);
  useEffect(() => { if (Platform.OS !== 'web') return; const id = setTimeout(() => setLate(true), PATIENCE); return () => clearTimeout(id); }, []);
  return ready || failed || late ? <Safe page="app" drafts><SafeAreaProvider><StoreProvider><ApiProvider><AlertsProvider><TimerProvider><ScanProvider><OverProvider><TipsProvider><StatusBar style="light" /><Shell /></TipsProvider></OverProvider></ScanProvider></TimerProvider></AlertsProvider></ApiProvider></StoreProvider></SafeAreaProvider></Safe> : <View style={{ flex: 1, backgroundColor: c.bg }} />;
}
