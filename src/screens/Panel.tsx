import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useTitle, useView, viewAt } from '../address';
import { APP_NAME } from '../config';
import { Toggle } from '../AlertsUI';
import { Button } from '../creators/parts';
import LangSwitch from '../LangSwitch';
import { useMore, Who } from '../Menu';
import { useNav } from '../nav';
import { Bosses, Enemies, Fresh, How, NOBODY, OldTimes, Soon, Start, Undo } from '../panel/Game';
import { PanelHero } from '../panel/Lane';
import { PanelDraft } from '../panel/Pick';
import { KEYS, kindsOn, turned } from '../panel/live';
import { Buys } from '../coach/Buys';
import { First, Now } from '../coach/Now';
import { Auto } from '../scan/Auto';
import { OverPage } from '../overlay/OverPage';
import { useOver } from '../overlay/Over';
import { Newer, Ready } from '../overlay/Ready';
import { useScan } from '../scan/scan';
import { useStore } from '../store';
import { say } from '../toast';
import { doorText } from '../doorText';
import { plain } from '../lines';
import { PANEL, panelTab, type PanelTab } from '../routes';
import { ANSWER, bring, type Heard } from '../voice';
import { fresh, LEADS, mmss, nameOf, useAsks, useMatch, useNow } from '../timer';
import { coming, leadOf, ODD, THINGS } from '../timings';
import { c, Card, Chip, chosen, Head, num, Row, s, Section, Tx, Unseen } from '../ui';
import { Whole } from '../Whole';
import { Cols, useWide } from '../wide';

type Tab = 'game' | 'over' | 'alerts';
/** Three tabs, signed in or not. Hero selection, the lane, what to buy and the farm are parts of the match, not tabs of their own. */
const TABS: Tab[] = ['game', 'over', 'alerts'], PARTS = ['draft', 'lane', 'buy', 'farm'] as const;
type PartKey = (typeof PARTS)[number];
const isPart = (x?: PanelTab): x is PartKey => PARTS.includes(x as PartKey), tabFor = (x?: PanelTab): Tab => (x === 'over' || x === 'keys' ? 'over' : x === 'alerts' ? 'alerts' : 'game');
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
function Tabs({ tab, set }: { tab: Tab; set: (x: Tab) => void }) {
  const { t } = useStore();
  return <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: c.line, paddingHorizontal: 4 }}>{TABS.map((x) => <Pressable key={x} testID={`tab-${x}`} accessibilityRole="tab" aria-selected={tab === x} onPress={() => set(x)} style={{ flexGrow: 1, minHeight: 50, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: tab === x ? c.hot : 'transparent', paddingHorizontal: 4 }}><Tx bold={tab === x} size={16} color={tab === x ? c.ink : c.dim}>{t.pn.tabs[x]}</Tx></Pressable>)}</View>;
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
const Line = ({ label, note, on, set }: { label: string; note?: string; on: boolean; set: (v: boolean) => void }) => <View style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{label}</Tx>{note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}</View><Toggle label={label} on={on} onChange={set} /></View>;
/** Tries the alert and says on the screen what happened: what sounded, or that nothing did. With the voice off there is nothing to hear, so it says that and offers to turn it on. */
function Test() {
  const { t, lang } = useStore(), g = t.gr, w = doorText[lang].test, { setup, change, warn } = useMatch(), [heard, setHeard] = useState<Heard | 'wait' | null>(null), turn = useRef(0);
  const run = (on?: boolean) => { const mine = ++turn.current; setHeard('wait'); const end = setTimeout(() => { if (mine === turn.current) setHeard('none'); }, ANSWER); warn(g.testSay, [plain('test')], on).then((x) => { clearTimeout(end); if (mine === turn.current) setHeard(x); }); };
  // Its recording comes before the tap.
  useEffect(() => bring(lang, ['base']), [lang]);
  useEffect(() => { if (!setup.voice) { turn.current++; setHeard(null); } }, [setup.voice]);
  if (!setup.voice) return <View testID="test-off" style={{ gap: 10 }}><Button tone="plain" disabled label={g.test} onPress={() => {}} /><Tx size={14} bold color={c.all}>{w.off}</Tx><Button tone="plain" label={w.turn} onPress={() => { change({ voice: true }); run(true); }} /></View>;
  const fine = heard === 'own' || heard === 'device';
  return (
    <View style={{ gap: 10 }}>
      <Button tone="plain" label={g.test} busy={heard === 'wait'} onPress={() => run()} />
      {heard ? <View testID="test-said" role="status" accessibilityLiveRegion="polite" style={{ gap: 8, borderRadius: 12, borderWidth: 1, borderColor: fine ? c.good : heard === 'wait' ? c.line : c.all, padding: 12 }}>
        <Tx bold color={fine ? c.good : heard === 'wait' ? c.dim : c.all}>{heard === 'wait' ? w.wait : heard === 'tone' ? w.tone : fine ? w[heard as 'own' | 'device'](g.testSay) : w[heard === 'shut' ? 'shut' : 'none']}</Tx>
        {heard === 'wait' || heard === 'none' || heard === 'shut' ? null : <Tx size={14}>{w.loud}</Tx>}<Tx size={14} color={c.dim}>{w.shown}</Tx><View testID="test-shown" style={{ backgroundColor: c.fresh, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 }}><Tx bold color={c.onFresh}>{g.testSay}</Tx></View>
      </View> : null}
    </View>
  );
}
function Alerts() {
  const { t, lang, snap } = useStore(), g = t.gr, { setup, change } = useMatch(), r = snap.game?.rules;
  return (
    <Cols whole>
      <Section title={g.alerts} note={g.keepOpen}>
        <Card style={{ gap: 16 }}>
          <View style={{ gap: 8 }}><Tx bold>{g.lead}</Tx><Row>{LEADS.map((n) => <Chip key={n} label={g.secs(n)} on={setup.lead === n} onPress={() => change({ lead: n })} />)}</Row></View>
          <Line label={g.voice} on={setup.voice} set={(voice) => change({ voice })} />{Platform.OS === 'web' ? null : <Line label={g.buzz} on={setup.buzz} set={(v) => change({ buzz: v })} />}
          <Tx size={13} color={c.dim}>{g.voiceNote}</Tx>
          <Test />
        </Card>
      </Section>
      <Section title={t.pn.foesHead} note={t.pn.foesOnNote}>
        <Card testID="alerts-foes" style={{ gap: 14 }}>{KEYS.map((k) => <Line key={k} label={t.pn.foesOn[k]} on={kindsOn(setup).includes(k)} set={(v) => change(turned(setup, k, v))} />)}</Card>
      </Section>
      <Section title={t.pn.mapHead}>
        <Card testID="alerts-map" style={{ gap: 14 }}>{THINGS.map((k) => <Line key={k} label={g.things[k]} note={k === 'stack' ? g.stackNote(leadOf('stack', setup.lead)) : undefined} on={setup.on.includes(k)} set={(v) => change({ on: THINGS.filter((x) => (x === k ? v : setup.on.includes(x))) })} />)}</Card>
      </Section>
      <Tx size={14} color={c.dim}>{r && r.odd >= ODD ? g.proofOff(snap.patch.latest) : `${g.proof(num(snap.sources.pro.matches, lang), snap.patch.latest)}${r ? ` ${g.proofSaw(num(r.roshan, lang), num(r.tormentor, lang), r.odd)}` : ''}`}</Tx>
    </Cols>
  );
}
/** For a second screen or a phone next to the game. Everything on it was tapped by the person, or comes from the guide's own numbers. */
export default function Panel({ tab: ask }: { tab?: PanelTab }) {
  // The clock is read from the device a moment after opening, so nothing is decided before the person taps.
  const { what } = useOver(), { foes, me, t } = useStore(), { match } = useMatch(), { state } = useScan(), wide = useWide(), [came] = useState(() => ask ?? panelTab(viewAt('/panel').slice(1)));
  const [tab, setTab] = useState<Tab>(tabFor(came)), [own, setOwn] = useState<PartKey | 'none' | null>(isPart(came) ? came : null), late = useNow(match, (now) => !!match && now >= LANE_ENDS);
  // Until a part is chosen, the one of this moment is open: who to pick, then the lane, then what to buy.
  const part = own ?? (!me || !foes.length ? 'draft' : late ? 'buy' : 'lane'), box = useRef<any>(null), [jump, setJump] = useState(came && isPart(came) && !wide ? 1 : 0), open = (k: PartKey) => { setTab('game'); setOwn(k); setJump((n) => n + 1); };
  useEffect(() => { if (jump) box.current?.scrollIntoView?.({ block: 'start', behavior: jump > 1 ? 'smooth' : 'auto' }); }, [jump]);
  const tall = wide ? 96 : 74, toDraft = () => open('draft'), pad = { padding: 16, gap: 18, paddingBottom: 36 };
  const Match = <><OldTimes />{what === 'account' ? null : <Ready wrong />}<Newer /><Auto />{match || state !== 'off' ? null : <Start />}<View style={{ gap: 8 }}><Enemies tall={tall} toDraft={toDraft} /><Undo /></View><Now toDraft={toDraft} toBuys={() => open('buy')} /><Bosses tall={wide ? 96 : 84} /><Soon n={wide ? 5 : 3} /><How /><Fresh /></>;
  const Parts = <>{PARTS.map((k) => <View key={k} ref={part === k ? box : undefined}><Part k={k} on={part === k} set={() => setOwn(part === k ? 'none' : k)}>{k === 'draft' ? <PanelDraft toLane={() => open('lane')} /> : k === 'buy' ? <Buys toDraft={toDraft} /> : <PanelHero show={k} toDraft={toDraft} />}</Part></View>)}</>;
  useTitle(t.pn.title); useView('/panel', tab !== 'game' ? `/${PANEL[tab]}` : own && own !== 'none' ? `/${PANEL[own]}` : '');
  return (
    <View testID="panel" style={{ flex: 1 }}>
      {wide ? null : <Way />}<Clock wide={wide} />
      <Tabs tab={tab} set={setTab} />
      {/* Without an account the row can't show: said on every tab of the program, not only on the one about it. */}
      {what === 'account' ? <View style={{ paddingHorizontal: 12, paddingTop: 12 }}><Ready /></View> : null}
      {tab !== 'game' ? <ScrollView key={tab} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={pad}>{tab === 'over' ? <OverPage /> : <Alerts />}</ScrollView>
        : wide ? (
          <View testID="whole-game" style={{ flex: 1, flexDirection: 'row' }}>
            <ScrollView style={{ flex: 1.1, borderRightWidth: 1, borderRightColor: c.line }} contentContainerStyle={pad}>{Match}</ScrollView>
            <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={pad}>{Parts}</ScrollView>
          </View>
        ) : <ScrollView key="game" keyboardShouldPersistTaps="handled" contentContainerStyle={pad}><First />{Match}{Parts}</ScrollView>}
    </View>
  );
}
