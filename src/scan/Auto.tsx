import { useState } from 'react';
import { Image, Linking, Pressable, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { ChooseHero } from '../ChooseHero';
import { WINDOWS } from '../config';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { useNav } from '../nav';
import { useOver } from '../overlay/Over';
import { useStore } from '../store';
import { say } from '../toast';
import { mmss, useMatch, useNow } from '../timer';
import { c, Card, Head, s, Tx } from '../ui';
import { canShare, host, KEYBOARD, TOP } from './eye';
/** With fewer heroes on the screen it may be a practice game with empty places: nothing to ask. */
const SOME = 4;
import { useScan } from './scan';

const Dot = ({ on }: { on: boolean }) => <View aria-hidden style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: on ? c.good : c.all }} />;
/** Says what the panel sees, and asks only what the picture doesn't tell. */
export function Auto() {
  const { t, foes, mates, me } = useStore(), k = t.ky, { state, found, fail, no, why, view, lost, over, goOn, start, stop, pick, name } = useScan(), { match } = useMatch(), [who, setWho] = useState(-1), time = useNow(match, mmss);
  if (!host && !canShare) return KEYBOARD ? null : <Tx testID="auto-phone" size={14} color={c.dim}>{k.phone}</Tx>;
  if (state === 'off') return <Card testID="auto" style={{ gap: 10 }}><Head h={2} size={24}>{k.title}</Head><Tx size={15}>{k.note}</Tx>{host ? <Tx testID="auto-trial" size={14} bold>{k.check}</Tx> : <View testID="auto-before" style={{ gap: 10 }}>{k.before.map(([a, b]) => <View key={a} style={{ gap: 1, borderLeftWidth: 3, borderLeftColor: c.line, paddingLeft: 10 }}><Tx bold size={15}>{a}</Tx><Tx size={14}>{b}</Tx></View>)}</View>}{no ? <View testID="auto-no" accessibilityRole="alert" style={{ borderLeftWidth: 4, borderLeftColor: c.fresh, paddingLeft: 12 }}><Tx bold size={15}>{k.no[no]}</Tx></View> : null}<Button label={k.start} onPress={start} />{host ? null : <Tx size={14} color={c.dim}>{k.choose}</Tx>}</Card>;
  const n = found?.ids.filter(Boolean).length ?? 0, empty = found && found.clock && n >= SOME ? found.ids.indexOf(0) : -1, team = (i: number) => (i < 5 ? k.radiant : k.dire), leave = () => { stop(); say(!match ? k.offDone : match.held !== null ? k.offHeld : k.offClock); };
  // Always in the first line of the card, whatever it is waiting for: nobody has to look for the way out.
  const out = (label: string) => <Pressable testID="auto-cancel" accessibilityRole="button" onPress={leave} style={({ pressed }) => ({ minHeight: 44, borderRadius: 22, borderWidth: 1.5, borderColor: c.hot, paddingHorizontal: 16, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold size={15} color={c.hot}>{label}</Tx></Pressable>;
  // The game is on the screen and the match isn't yet: that is hero selection most times, and nothing is wrong.
  const wait = why === 'bar' && !fail;
  if (over) return (
    <Card testID="auto-over" style={{ gap: 10 }}>
      <View style={[s.line, { gap: 10, flexWrap: 'wrap' }]}><Dot on={false} /><Tx bold size={17} style={{ flex: 1, minWidth: 110 }}>{k.over.t}</Tx>{out(k.stop)}</View>
      <Tx size={15}>{k.over.note}</Tx><Button tone="plain" label={k.over.on} onPress={goOn} />
    </Card>
  );
  if (!found || (state === 'none' && !n)) return (
    <Card testID="auto" style={{ gap: 10 }}>
      <View style={[s.line, { gap: 10, flexWrap: 'wrap' }]}><Dot on={false} /><Tx testID="auto-state" bold size={17} style={{ flex: 1, minWidth: 110 }}>{wait ? k.waiting : k.looking}</Tx>{out(k.cancel)}</View>
      {/* In the program the card above already says that the game isn't there or comes out black, in its own words. */}
      {host && !fail && why && why !== 'bar' ? null : <Tx testID="auto-why" size={15} bold={!!why && !fail}>{fail ? k.fail : why ? k.why[why] : k.lookingNote}</Tx>}
      {why && view ? <View testID="auto-view" style={{ gap: 6 }}><Image source={{ uri: view }} accessibilityLabel={k.sees} style={{ width: '100%', aspectRatio: (TOP.half * 2) / TOP.h, borderRadius: 6 }} /><Tx size={14} color={c.dim}>{k.sees}</Tx></View> : null}
      {wait ? <><Tx size={15}>{k.needs}</Tx>{host ? null : <Tx size={14} color={c.dim}>{k.stuck}</Tx>}</> : null}
      {host ? null : <Button tone={wait ? 'plain' : undefined} label={k.again} onPress={start} />}
    </Card>
  );
  return (
    <Card testID="auto" style={{ gap: 12 }}>
      <View style={[s.line, { gap: 10, flexWrap: 'wrap' }]}><Dot on={state === 'on'} /><View style={{ flex: 1, minWidth: 110 }}><Tx bold size={17}>{k.on}</Tx><Tx testID="auto-found" size={14} color={c.dim}>{`${k.heroes(n)}, ${lost ? t.ov.lostHere : found.clock ? k.clock(time) : k.noClock}`}</Tx></View>{out(k.stop)}</View>
      <Tx testID="auto-check" size={14}>{k.check}</Tx>
      {found.side === null ? <View testID="ask-side" style={{ gap: 8 }}><Tx bold>{k.side}</Tx><View style={{ flexDirection: 'row', gap: 8 }}>{([0, 1] as const).map((x) => <View key={x} style={{ flex: 1 }}><Button tone="plain" label={x ? k.dire : k.radiant} onPress={() => pick(x)} /></View>)}</View><Tx size={14} color={c.dim}>{k.sideNote}</Tx></View> : null}
      {empty >= 0 && who < 0 ? <View testID="ask-who" style={{ gap: 8 }}><Tx bold>{k.who((empty % 5) + 1, team(empty))}</Tx><Tx size={14} color={c.dim}>{k.whoNote}</Tx><Button tone="plain" label={k.tell} onPress={() => setWho(empty)} /></View> : null}
      {who >= 0 ? <View style={{ gap: 10 }}><Tx bold>{k.who((who % 5) + 1, team(who))}</Tx><ChooseHero id="auto-who" taken={[...foes, ...mates, ...(me ? [me] : [])]} onPick={(id) => { name(who, id); setWho(-1); }} /><Button tone="plain" label={k.close} onPress={() => setWho(-1)} /></View> : null}
    </Card>
  );
}
/** The program that hears the keys inside the game. Every account can download it; without one, it says how. */
export function ForWindows() {
  const { t } = useStore(), k = t.ky, { me } = useServer(), { go } = useNav(), { pin, setPin } = useOver(), enter = <Button tone="plain" label={t.me.enter} onPress={() => go({ k: 'account' })} />;
  if (host) return <Card style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{k.pin}</Tx><Tx size={14} color={c.dim}>{k.pinNote}</Tx></View><Toggle label={k.pin} on={pin} onChange={setPin} /></Card>;
  if (!KEYBOARD || !WINDOWS) return KEYBOARD ? <Tx size={14} color={c.dim}>{k.onlyFront}</Tx> : null;
  return <Card testID="for-windows" style={{ gap: 10 }}><Head h={2} size={24}>{k.win}</Head><Tx size={15}>{k.winNote}</Tx>{me ? <><Button label={k.winGet} onPress={() => Linking.openURL(WINDOWS)} /><Tx size={14} color={c.dim}>{k.winSafe}</Tx></> : <><Tx size={15}>{k.winNeed}</Tx>{enter}</>}</Card>;
}
