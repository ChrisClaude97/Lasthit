/** The six cards of the overlay, one by one: only its own switches, each of them here and nowhere else, and where it comes out. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { PosPick, Portrait } from '../art';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { doorText } from '../doorText';
import { bansNow } from '../draft/now';
import { plain } from '../lines';
import { useOwn } from '../me/use';
import { useNav } from '../nav';
import { MAPS, SHOWS, TILL, usual, type Overlay, type Show } from '../overlay/cells';
import { useOver } from '../overlay/Over';
import { ProgramCard } from '../overlay/Program';
import { host, KEYBOARD } from '../scan/eye';
import { KeysCard } from '../scan/KeysPage';
import { useScan } from '../scan/scan';
import { heroById, useStore } from '../store';
import { LEADS, useMatch } from '../timer';
import { leadOf, ODD, type Thing } from '../timings';
import { TipsDoor } from '../tips/door';
import { CARDS, TIPS, turnTip, type Switch } from '../tips/set';
import { c, Card, Chip, Head, num, pct, Row, s, Tx } from '../ui';
import { ANSWER, bring, type Heard } from '../voice';
import { Cols, Full } from '../wide';
import { Spot } from './Spot';
import { zoneText, type CardKey } from './text';

export const Line = ({ label, note, on, set, id, children }: { label: string; note?: string; on: boolean; set: (v: boolean) => void; id?: string; children?: ReactNode }) => <View testID={id} style={{ gap: 8 }}><View style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{label}</Tx>{note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}</View><Toggle label={label} on={on} onChange={set} /></View>{children}</View>;
/** The switches of the tips of one card. */
export function Switches({ list }: { list: Switch[] }) {
  const { lang } = useStore(), w = zoneText[lang].sw, { keys, setKeys } = useScan(), set = keys.tips ?? TIPS;
  return <>{list.map((k) => <Line key={k} id={`sw-${k}`} label={w[k][0]} note={w[k][1]} on={!set.off.includes(k)} set={(v) => setKeys({ ...keys, tips: turnTip(set, k, v) })} />)}</>;
}
type Open = (k: 'draft' | 'buy') => void;
/** Who to ban for the heroes they play, here too: the picking screen gives little time to look. */
function Bans() {
  const { lang, snap, pos, fav, full, needAll } = useStore(), own = useOwn(), z = zoneText[lang]; useEffect(() => { if (!full) needAll(); }, [full, needAll]); const l = useMemo(() => (full ? bansNow(snap, { pos, own, fav }) : []), [full, snap, pos, own, fav]); if (!l.length) return null;
  return <Card testID="bans" style={{ gap: 12 }}><View style={{ gap: 2 }}><Head h={2} size={22}>{z.bans}</Head><Tx size={14} color={c.dim}>{z.bansNote}</Tx></View>{l.map((x) => { const h = heroById.get(x.id)!, me = x.beats ? heroById.get(x.beats) : null; return <View key={x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Portrait hero={h} w={64} /><View style={{ flex: 1 }}><Tx bold>{h.name}</Tx><Tx size={14} color={c.dim}>{me ? z.beats(me.name, pct(x.wr, lang), num(x.n, lang)) : z.wins(pct(x.wr, lang), num(x.n, lang))}</Tx></View></View>; })}</Card>;
}
function Picks({ open }: { open: Open }) {
  const { lang } = useStore(), z = zoneText[lang];
  return <Cols whole><Card style={{ gap: 14 }}><Switches list={CARDS.picks} /><Tx size={14} color={c.dim}>{z.untested}</Tx><Button tone="plain" label={z.toDraft} onPress={() => open('draft')} /></Card><Spot list={['picks']} /><Bans /></Cols>;
}
const Tips = ({ of, children }: { of: 'build' | 'foes' | 'neutral'; children?: ReactNode }) => <Cols whole><Card style={{ gap: 14 }}><Switches list={CARDS[of]} />{children}</Card><Spot list={[of]} /></Cols>;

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
/** What is seen over the game and what is said out loud, in one list: each switch turns both. */
function Alerts({ open }: { open?: boolean }) {
  const { t, lang, snap, pos } = useStore(), z = zoneText[lang], g = t.gr, w = t.ov, { setup, change, mute, voiceFor } = useMatch(), { o, put } = useOver(), r = snap.game?.rules, [keys, setKeys] = useState(!!open), mine = (x: Partial<Overlay>) => put({ ...x, own: true });
  const turn = (k: Show, v: boolean) => { mine({ show: SHOWS.filter((x) => (x === k ? v : o.show.includes(x))) }); if (v) voiceFor(k as Thing, true); };
  return (
    <Cols whole>
      <Card testID="alerts-how" style={{ gap: 14 }}>
        <Head h={2} size={22}>{z.how}</Head>
        {host?.over || !KEYBOARD ? null : <Tx size={14} color={c.dim}>{t.ky.winNote}</Tx>}{host?.over ? <Line label={z.over} note={z.overNote} on={o.on} set={(on) => put({ on })} /> : null}
        <Line label={g.voice} note={z.voice} on={setup.voice} set={(voice) => change({ voice })} />{Platform.OS === 'web' ? null : <Line label={g.buzz} on={setup.buzz} set={(v) => change({ buzz: v })} />}
        <View style={{ gap: 8 }}><Tx bold>{z.leadV}</Tx><Row>{LEADS.map((n) => <Chip key={n} label={g.secs(n)} on={setup.lead === n} onPress={() => change({ lead: n })} />)}</Row></View>
        <View style={{ gap: 8 }}><Tx bold>{z.leadS}</Tx><Row>{([30, 60] as const).map((n) => <Chip key={n} label={w.soon[n]} on={!o.all && o.before === n} onPress={() => put({ all: undefined, before: n })} />)}<Chip label={w.late} on={!o.all && !o.before} onPress={() => put({ all: undefined, before: undefined })} /><Chip label={w.all} on={!!o.all} onPress={() => put({ all: true })} /></Row></View>
        <Test />
      </Card>
      <Card testID="alerts-what" style={{ gap: 14 }}>
        <View style={{ gap: 2 }}><Head h={2} size={22}>{z.what}</Head><Tx size={14} color={c.dim}>{z.whatNote}</Tx></View>
        <View style={{ gap: 8 }}><Tx size={14} color={c.dim}>{o.own ? w.mine : w.byPos(pos ? t.posName[pos] : '')}</Tx>{o.own ? <Row><Chip label={w.usual} on={false} onPress={() => { put({ ...usual(pos), own: undefined }); for (const k of SHOWS) voiceFor(k as Thing, true); }} /></Row> : null}</View>
        {SHOWS.map((k) => { const on = o.show.includes(k); return <Line key={k} id={`show-${k}`} label={w.shows[k]} note={on && setup.voice && mute(k as Thing) ? z.mute : undefined} on={on} set={(v) => turn(k, v)}>{MAPS.includes(k) && on && k !== 'water' ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}><Tx size={14} color={c.dim}>{w.till}</Tx>{TILL.map((n) => <Chip key={n} label={w.tills(n)} on={(o.till?.[k] ?? 0) === n} onPress={() => mine({ till: { ...o.till, [k]: n || undefined } })} />)}</View> : null}</Line>; })}
        <Line id="show-stack" label={z.stack} note={z.stackNote(leadOf('stack', setup.lead))} on={setup.on.includes('stack')} set={(v) => voiceFor('stack', v)} />
        <Tx size={14} color={c.dim}>{z.seen}</Tx>
      </Card>
      <Card testID="alerts-tips" style={{ gap: 14 }}><View style={{ gap: 2 }}><Head h={2} size={22}>{z.advice}</Head><Tx size={14} color={c.dim}>{z.adviceNote}</Tx></View><Switches list={CARDS.live} /></Card>
      <Spot list={['row', 'live']} />
      {KEYBOARD ? <View style={{ gap: 12 }}><Pressable testID="open-keys" accessibilityRole="button" aria-expanded={keys} onPress={() => setKeys(!keys)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 54, borderRadius: 14, borderWidth: 1, borderColor: keys ? c.hot : c.line, backgroundColor: c.card, paddingHorizontal: 16, opacity: pressed ? 0.7 : 1 })}><Head h={2} size={22}>{z.keys}</Head><Tx aria-hidden bold color={c.hot}>{keys ? '\u25B4' : '\u25BE'}</Tx></Pressable>{keys ? <KeysCard /> : null}</View> : null}
      <Full><Tx size={13} color={c.dim}>{r && r.odd >= ODD ? g.proofOff(snap.patch.latest) : `${g.proof(num(snap.sources.pro.matches, lang), snap.patch.latest)}${r ? ` ${g.proofSaw(num(r.roshan, lang), num(r.tormentor, lang), r.odd)}` : ''}`}</Tx></Full>
    </Cols>
  );
}
function You() {
  const { t, lang, pos, setDraft } = useStore(), z = zoneText[lang], { me } = useServer(), { go } = useNav(), { pin, setPin } = useOver(), { keys, setKeys } = useScan(), set = keys.tips ?? TIPS;
  return (
    <Cols whole>
      <Card testID="you" style={{ gap: 12 }}><Head h={2} size={22}>{z.acct}</Head>{me ? <Tx bold>{me.name}</Tx> : null}<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone="plain" label={me ? z.open : t.me.enter} onPress={() => go({ k: 'account' })} />{me?.steam ? <Button tone="plain" label={z.steam} onPress={() => go({ k: 'summary' })} /> : null}</View></Card>
      <Card style={{ gap: 14 }}><View style={{ gap: 2 }}><Head h={2} size={22}>{z.pos}</Head><Tx size={14} color={c.dim}>{z.posNote}</Tx></View><PosPick value={pos} any={t.tc.draft.any} onPick={(x) => setDraft({ pos: x })} />
        <Line id="map-right" label={z.right} note={z.rightNote} on={!!set.right} set={(v) => { const { right: _, ...x } = set; setKeys({ ...keys, tips: v ? { ...x, right: true } : x }); }} />{host ? <Line label={t.ky.pin} note={t.ky.pinNote} on={pin} set={setPin} /> : null}</Card>
      <ProgramCard />
    </Cols>
  );
}
export function CardPage({ k, open, keys }: { k: CardKey; open: Open; /** They came for their keys. */ keys?: boolean }) {
  const { lang } = useStore(), z = zoneText[lang];
  return k === 'picks' ? <Picks open={open} /> : k === 'build' ? <Tips of="build"><Button tone="plain" label={z.toBuy} onPress={() => open('buy')} /></Tips> : k === 'foes' ? <Tips of="foes" /> : k === 'neutral' ? <Tips of="neutral"><Tx size={14} color={c.dim}>{z.off}</Tx></Tips> : k === 'alerts' ? <Alerts open={keys} /> : <You />;
}
/** The advice that came out in this match, with the minute and the reason. */
export const Said = () => <TipsDoor />;
