import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTitle, useView, viewAt } from '../address';
import { APP_NAME } from '../config';
import { Button } from '../creators/parts';
import LangSwitch from '../LangSwitch';
import { useMore, Who } from '../Menu';
import { useNav } from '../nav';
import { Bosses, Enemies, Fresh, How, NOBODY, OldTimes, Soon, Start, Undo } from '../panel/Game';
import { PanelHero, SeatReminder } from '../panel/Lane';
import { PanelDraft } from '../panel/Pick';
import { Buys } from '../coach/Buys';
import { First, Now } from '../coach/Now';
import { Auto } from '../scan/Auto';
import { OverPage } from '../overlay/OverPage';
import { useOver } from '../overlay/Over';
import { Ready } from '../overlay/Ready';
import { useScan } from '../scan/scan';
import { useStore } from '../store';
import { say } from '../toast';
import { PANEL, panelTab, type PanelTab } from '../routes';
import { fresh, mmss, nameOf, useAsks, useMatch, useNow } from '../timer';
import { coming } from '../timings';
import { c, Chip, Head, Tx, Unseen } from '../ui';
import { Whole } from '../Whole';
import { useWide } from '../wide';
import { AlertsPage, Said, TipsPage } from '../zone/Cards';
import { ZoneHome } from '../zone/Home';
import { zoneText } from '../zone/text';

const PARTS = ['draft', 'lane', 'buy', 'farm'] as const;
type PartKey = (typeof PARTS)[number];
/** The first page with the three cards, one of them, or whether the app works. Old addresses for the six cards land in the card that holds them now. */
type View1 = 'home' | 'game' | 'over' | 'tips' | 'alerts';
const isPart = (x?: PanelTab): x is PartKey => PARTS.includes(x as PartKey), viewFor = (x?: PanelTab): View1 | null => (!x ? null : isPart(x) || x === 'game' ? 'game' : x === 'alerts' ? 'alerts' : x === 'over' ? 'over' : 'tips');
/** From this minute on, what to buy matters more than the lane. */
const LANE_ENDS = 600;
/** The way out of the match, or of looking for one: on every tab, in the same corner. */
const Out = ({ label, open, size, tone, onPress }: { label: string; open?: boolean; size: number; tone: string; onPress: () => void }) => <Pressable testID="quit" accessibilityRole="button" accessibilityLabel={label} aria-expanded={open} onPress={onPress} style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderColor: tone, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold size={20} color={tone} style={{ lineHeight: 24 }}>✕</Tx></Pressable>;
/** Always in sight: the clock the person started, what comes next or what just sounded, and pause. A tap on the clock opens its small steps. */
function Clock({ wide }: { wide: boolean }) {
  const { t, foes, me, setDraft } = useStore(), ready = !!me || foes.length > 0, { match, setup, last, shift, hold, begin, end, stillOn, blind } = useMatch(), { stop, state } = useScan(), asks = useAsks(), k = t.ky, { back } = useNav(), g = t.gr, q = t.pn.quit, [steps, setSteps] = useState(false), [leaving, setLeaving] = useState(false), size = wide ? 54 : 46;
  useEffect(() => { if (!match) setLeaving(false); }, [match]);
  const time = useNow(match, mmss), sound = useNow(match, () => (match ? fresh(last) : null)), next = useNow(match, (now) => { const x = match ? coming(match, now, setup.on)[0] : null; return x ? `${nameOf(t, x)}: ${mmss(Math.ceil(x.at - now))}` : ''; }), held = !!match && match.held !== null;
  return (
    <View style={{ backgroundColor: sound ? c.fresh : c.card, borderBottomWidth: 1, borderBottomColor: c.line }}>
      {/* It wraps when there is no room: the program's window can be as narrow as a receipt on a 4K screen. */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', gap: wide ? 12 : 8, paddingHorizontal: wide ? 14 : 12, paddingVertical: 4, minHeight: wide ? 92 : 68 }}>
        {wide ? <Pressable testID="panel-back" accessibilityRole="button" accessibilityLabel={t.back} onPress={back} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}><Tx size={34} color={sound ? c.onFresh : c.ink} style={{ lineHeight: 38 }}>‹</Tx></Pressable> : null}
        {match ? (
          <>
            <Unseen>{t.pn.title}</Unseen>
            <Pressable testID="clock" accessibilityRole="button" accessibilityLabel={`${time}. ${t.pn.adjust}`} aria-expanded={steps} onPress={() => setSteps(!steps)} style={{ minWidth: wide ? 170 : 104 }}><Head size={wide ? 72 : 44} color={sound ? c.onFresh : c.ink} style={{ fontVariant: ['tabular-nums'] }}>{time}</Head></Pressable>
            <Tx testID="sound" bold fixed size={wide ? 22 : 16} numberOfLines={2} color={sound ? c.onFresh : held ? c.hot : c.ink} style={{ flexGrow: 1, flexShrink: 1, flexBasis: 60, minWidth: 60 }}>{sound ?? (held ? g.paused : asks ? k.ask.t : blind ? k.hush : next)}</Tx>
            <Pressable testID="hold" accessibilityRole="button" accessibilityLabel={held ? g.resume : g.pause} onPress={hold} style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: held ? c.hot : c.raised, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, opacity: pressed ? 0.6 : 1 })}>{held ? <View style={{ width: 0, height: 0, borderLeftWidth: 17, borderTopWidth: 11, borderBottomWidth: 11, borderLeftColor: c.onHot, borderTopColor: 'transparent', borderBottomColor: 'transparent', marginLeft: 5 }} /> : [0, 1].map((i) => <View key={i} style={{ width: 6, height: 20, borderRadius: 2, backgroundColor: c.ink }} />)}</Pressable>
            <Out label={q.a11y} open={leaving} size={size} tone={sound ? c.onFresh : c.hot} onPress={() => setLeaving(!leaving)} />
          </>
        ) : <><View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 120, minWidth: 120, gap: 1, paddingVertical: 6 }}><Head h={1} size={26} numberOfLines={1}>{t.pn.title}</Head>{ready ? null : <Tx testID="order" size={13} color={c.dim}>{t.au.order}</Tx>}</View><Pressable testID="start-now" accessibilityRole="button" onPress={() => begin(0)} style={({ pressed }) => ({ minHeight: 50, borderRadius: 25, paddingHorizontal: 18, justifyContent: 'center', borderWidth: 1.5, borderColor: ready ? c.hot : c.line, backgroundColor: ready ? c.hot : 'transparent', opacity: pressed ? 0.7 : 1 })}><Tx bold color={ready ? c.onHot : c.ink}>{g.start}</Tx></Pressable>{state === 'off' ? null : <Out label={t.ky.cancel} size={size} tone={c.hot} onPress={() => { stop(); say(t.ky.offDone); }} />}</>}
      </View>
      {match && asks && !leaving ? (
        <View testID="still-on" accessibilityRole="alert" style={{ gap: 10, paddingHorizontal: 16, paddingBottom: 12, maxWidth: 640 }}>
          <Tx size={15}>{k.ask.note}</Tx>
          <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Button label={k.ask.yes} onPress={stillOn} /></View><View style={{ flex: 1 }}><Button tone="plain" label={k.ask.no} onPress={() => { stop(); end(); setDraft(NOBODY); say(q.done); }} /></View></View>
        </View>
      ) : null}
      {match && leaving ? (
        <View testID="quit-ask" style={{ gap: 10, paddingHorizontal: 16, paddingVertical: 12, maxWidth: 640, backgroundColor: c.card }}>
          <Tx bold>{q.ask}</Tx>
          <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Button tone="bad" label={q.yes} onPress={() => { stop(); end(); setDraft(NOBODY); setLeaving(false); say(q.done); }} /></View><View style={{ flex: 1 }}><Button tone="plain" label={q.no} onPress={() => setLeaving(false)} /></View></View>
        </View>
      ) : null}
      {match && steps ? <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingBottom: 12, maxWidth: 640 }}>{[-10, -1, 1, 10].map((d) => <Pressable key={d} testID={`step${d}`} accessibilityRole="button" accessibilityLabel={(d < 0 ? g.back : g.forward)(`${Math.abs(d)} s`)} onPress={() => shift(d)} style={({ pressed }) => ({ flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: sound ? c.onFresh : c.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold color={sound ? c.onFresh : c.ink}>{`${d < 0 ? '\u2212' : '+'}${Math.abs(d)} s`}</Tx></Pressable>)}</View> : null}
    </View>
  );
}
/** On a phone the panel has the bar of every page below, and on top what the rest of the app has on Home: back, the menu, the account and the language. The match keeps running while they look at something else. On a computer all of that is in the menu on the left. */
function Way() {
  const { t } = useStore(), { back, go } = useNav(), [open, setOpen] = useState(false), more = useMore().filter(([k]) => k !== 'panel');
  return (
    <View testID="panel-nav" accessibilityRole={'navigation' as 'none'} accessibilityLabel={APP_NAME} style={{ backgroundColor: c.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 8, paddingVertical: 3 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={back} style={{ width: 40, height: 46, alignItems: 'center', justifyContent: 'center' }}><Tx size={34} style={{ lineHeight: 38 }}>‹</Tx></Pressable>
        <Pressable testID="panel-more" accessibilityRole="button" aria-expanded={open} onPress={() => setOpen(!open)} style={({ pressed }) => ({ flex: 1, minHeight: 46, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold size={15} numberOfLines={1} color={c.hot}>{`${t.pv.menu} ${open ? '\u25B4' : '\u25BE'}`}</Tx></Pressable>
        <Who small /><LangSwitch />
      </View>
      {open ? <View testID="panel-menu" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 12, paddingBottom: 10 }}>{more.map(([k, label, p]) => <Chip key={k} label={label} onPress={() => go(p)} />)}</View> : null}
    </View>
  );
}
/** One part of the match: its title is always there, and a tap opens it. */
function Part({ k, on, set, children }: { k: PartKey; on: boolean; set: () => void; children: ReactNode }) {
  const { t } = useStore();
  return (
    <View testID={`part-${k}`} style={{ gap: 14 }}>
      <Pressable testID={`open-${k}`} accessibilityRole="button" aria-expanded={on} onPress={set} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, borderRadius: 14, borderWidth: 1, borderColor: on ? c.hot : c.line, backgroundColor: c.card, paddingHorizontal: 16, opacity: pressed ? 0.7 : 1 })}><Head h={2} size={22}>{t.pn.tabs[k]}</Head><Tx aria-hidden bold color={c.hot}>{on ? '\u25B4' : '\u25BE'}</Tx></Pressable>
      {on ? <Whole>{children}</Whole> : null}
    </View>
  );
}
/** The way back to the cards, with the name of this one. */
function Top({ title, back }: { title: string; back: () => void }) {
  const { lang } = useStore();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderBottomWidth: 1, borderBottomColor: c.line, paddingHorizontal: 8, minHeight: 54 }}><Pressable testID="zone-back" accessibilityRole="button" accessibilityLabel={zoneText[lang].back} onPress={back} style={{ width: 44, height: 50, alignItems: 'center', justifyContent: 'center' }}><Tx size={30} color={c.hot} style={{ lineHeight: 34 }}>‹</Tx></Pressable><Head h={2} size={24} style={{ flex: 1 }}>{title}</Head></View>;
}
/** The live panel: three cards, Partida, Overlay y tips and Avisos, for a second screen or a phone next to the game. Everything on it was tapped by the person, seen on their screen, or comes from the guide's own numbers. */
export default function Panel({ tab: ask }: { tab?: PanelTab }) {
  const { what } = useOver(), { foes, me, t, lang } = useStore(), z = zoneText[lang], { match } = useMatch(), { state } = useScan(), wide = useWide(), [came] = useState(() => ask ?? panelTab(viewAt('/panel').slice(1)));
  const [picked, setPicked] = useState<View1 | null>(viewFor(came)), [own, setOwn] = useState<PartKey | 'none' | null>(isPart(came) ? came : null), late = useNow(match, (now) => !!match && now >= LANE_ENDS), running = !!match;
  // Until they choose, a match that is running is what they see. One that begins while they look at the cards opens too; while they are setting something up it doesn't.
  const view = picked ?? (running ? 'game' : 'home'), was = useRef(running); useEffect(() => { if (running && !was.current) setPicked((v) => (v === 'home' ? null : v)); was.current = running; }, [running]);
  // Until a part is chosen, the one of this moment is open: who to pick, then the lane, then what to buy.
  const part = own ?? (!me || !foes.length ? 'draft' : late ? 'buy' : 'lane'), box = useRef<any>(null), [jump, setJump] = useState(came && isPart(came) && !wide ? 1 : 0), open = (k: PartKey) => { setPicked('game'); setOwn(k); setJump((n) => n + 1); };
  useEffect(() => { if (jump) box.current?.scrollIntoView?.({ block: 'start', behavior: jump > 1 ? 'smooth' : 'auto' }); }, [jump]);
  const tall = wide ? 96 : 74, toDraft = () => open('draft'), pad = { padding: 16, gap: 18, paddingBottom: 36 };
  const Match = <><SeatReminder /><OldTimes />{what === 'account' ? null : <Ready wrong />}<Auto />{match || state !== 'off' ? null : <Start />}<View style={{ gap: 8 }}><Enemies tall={tall} toDraft={toDraft} /><Undo /></View><Now toDraft={toDraft} toBuys={() => open('buy')} /><Bosses tall={wide ? 96 : 84} /><Soon n={wide ? 5 : 3} /><How /><Fresh /></>;
  const Parts = <>{PARTS.map((k) => <View key={k} ref={part === k ? box : undefined}><Part k={k} on={part === k} set={() => setOwn(part === k ? 'none' : k)}>{k === 'draft' ? <PanelDraft toLane={() => open('lane')} /> : k === 'buy' ? <Buys toDraft={toDraft} /> : <PanelHero show={k} toDraft={toDraft} />}</Part></View>)}<Said /></>;
  useTitle(t.pn.title); useView('/panel', view === 'game' ? (own && own !== 'none' ? `/${PANEL[own]}` : picked ? `/${PANEL.game}` : '') : view === 'home' ? '' : `/${PANEL[view]}`);
  return (
    <View testID="panel" style={{ flex: 1 }}>
      {wide ? null : <Way />}<Clock wide={wide} />
      {view === 'home' ? null : <Top title={view === 'over' ? z.links.app[0] : z.cards[view][0]} back={() => setPicked('home')} />}
      {/* Without an account the row can't show: said on every page of the program, not only on the one about it. */}
      {what === 'account' ? <View style={{ paddingHorizontal: 12, paddingTop: 12 }}><Ready /></View> : null}
      {view !== 'game' ? <ScrollView key={view} testID={`view-${view}`} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={pad}>{view === 'home' ? <ZoneHome open={(k) => { setPicked(k); if (k === 'game') setOwn(null); }} /> : view === 'over' ? <OverPage /> : view === 'alerts' ? <AlertsPage /> : <TipsPage open={open} keys={came === 'keys'} />}</ScrollView>
        : wide ? (
          <View testID="whole-game" style={{ flex: 1, flexDirection: 'row' }}>
            <ScrollView style={{ flex: 1.1, borderRightWidth: 1, borderRightColor: c.line }} contentContainerStyle={pad}>{Match}</ScrollView>
            <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={pad}>{Parts}</ScrollView>
          </View>
        ) : <ScrollView key="game" keyboardShouldPersistTaps="handled" contentContainerStyle={pad}><First />{Match}{Parts}</ScrollView>}
    </View>
  );
}
