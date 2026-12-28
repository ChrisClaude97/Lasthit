import { Linking, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { WINDOWS_TRY } from '../config';
import { Button } from '../creators/parts';
import { useOver } from '../overlay/Over';
import { older } from '../overlay/ready';
import { host } from '../scan/eye';
import { PAD_TIPS, TIP_HANDS, withOver } from '../scan/keys';
import { KeyCells } from '../scan/KeysPage';
import { useScan } from '../scan/scan';
import { heroById, items, useStore } from '../store';
import { mmss } from '../timer';
import { say } from '../toast';
import { c, Card, Head, s, Section, Tx } from '../ui';
import { KINDS, type Kind } from './base';
import { HUE } from './draw';
import { foeOf } from './tips';
import { useTips } from './Tips';

const clock = (v: number) => (v < 0 ? `-${mmss(-v)}` : mmss(v));
/** The live tips on the page of the overlay. Whoever can't have them yet sees nothing of it. */
export function TipsCard() {
  const { lang, foes } = useStore(), x = useTips(), { keys, setKeys } = useScan(), { game } = useOver(), { w, set, read } = x; if (!x.open) return null;
  const put = (v: Partial<typeof set>) => setKeys({ ...keys, tips: { ...set, ...v } }), i = lang === 'es' ? 0 : 1, old = !!host && older(host.v, WINDOWS_TRY.v), names = foes.map((id) => heroById.get(id)).filter((h) => !!h && !!foeOf(h)).map((h) => h!.name);
  const turn = (label: string, on: boolean, change: (v: boolean) => void, note?: string) => <View key={label} style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{label}</Tx>{note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}</View><Toggle label={label} on={on} onChange={change} /></View>;
  return (
    <Section title={w.title} note={w.only}>
      <Card testID="tips" style={{ gap: 12 }}>
        <Tx size={15}>{w.what}</Tx><Tx size={14} color={c.dim}>{w.seen}</Tx>
        {x.ready ? <>{turn(w.on, set.on, (on) => put({ on }))}<Button tone="plain" label={w.try} onPress={() => { if (game?.on) { x.test(); say(w.tried); } else say(w.noGame); }} /></> : <><Tx testID="tips-need" bold color={c.all}>{w.need(WINDOWS_TRY.v, old ? host!.v : '')}</Tx><Button label={w.get(WINDOWS_TRY.v)} onPress={() => Linking.openURL(WINDOWS_TRY.url)} /></>}
      </Card>
      {x.on ? (
        <Card testID="tips-state" style={{ gap: 8 }}>
          <Head h={3} size={20}>{w.state}</Head>
          {x.going || x.list.length ? <>
            <Tx size={15}><Tx bold>{`${w.items}: `}</Tx>{read.items ? read.items.map((k) => items[k]?.en ?? k.replaceAll('_', ' ')).join(', ') || w.none : w.noItems}</Tx>
            <Tx size={15}><Tx bold>{`${w.map}: `}</Tx>{!x.map ? w.mapOff : read.map === null ? w.mapNo : w.mapYes(read.map)}</Tx>
            {foes.length ? <Tx size={15}>{names.length ? w.known(names.join(', ')) : w.few}</Tx> : null}
          </> : <Tx size={15}>{w.wait}</Tx>}
        </Card>
      ) : null}
      {x.on || x.list.length ? (
        <Card testID="tips-list" style={{ gap: 12 }}>
          <View style={{ gap: 2 }}><Head h={3} size={20}>{w.list}</Head><Tx size={14} color={c.dim}>{x.list.length ? `${w.count(x.list.length)}. ${w.listNote}` : w.empty}</Tx></View>
          {[...x.list].reverse().map((y) => <View key={`${y.id}${y.at}`} style={{ gap: 2, borderLeftWidth: 4, borderLeftColor: HUE[y.tone], paddingLeft: 10 }}><Tx bold>{`${clock(y.at)}  ${y.line[i]}`}</Tx><Tx size={14} color={c.dim}>{`${w.tones[y.tone]}. ${y.why[i]}`}</Tx></View>)}
        </Card>
      ) : null}
      <Card style={{ gap: 14 }}>{KINDS.map((k: Kind) => turn(w.kinds[k], !set.off.includes(k), (v) => put({ off: KINDS.filter((z) => (z === k ? !v : set.off.includes(z))) }), w.notes[k]))}</Card>
      <Card style={{ gap: 10 }}><Head h={3} size={20}>{w.keys}</Head><KeyCells list={TIP_HANDS} names={(a) => w.hands[a]} /><Button tone="plain" label={w.pad} onPress={() => setKeys(withOver(keys, PAD_TIPS))} /><Tx size={14} color={c.dim}>{w.padNote}</Tx></Card>
    </Section>
  );
}
