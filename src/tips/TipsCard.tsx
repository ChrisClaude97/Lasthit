import { Linking, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { WINDOWS, WINDOWS_V } from '../config';
import { Button } from '../creators/parts';
import { useOver } from '../overlay/Over';
import { older } from '../overlay/ready';
import { costNow, host } from '../scan/eye';
import { PAD_TIPS, TIP_HANDS, withOver } from '../scan/keys';
import { KeyCells } from '../scan/KeysPage';
import { useScan } from '../scan/scan';
import { heroById, items, useStore } from '../store';
import { mmss } from '../timer';
import { say } from '../toast';
import { dec, num } from '../ui-text';
import { c, Card, Chip, Head, Row, s, Section, Tx } from '../ui';
import { CALM, HUE } from './draw';
import { foeOf } from './tips';
import { wordOf, type Live } from './Live';
import { KINDS, MAIN, type Kind } from './set';

const clock = (v: number) => (v < 0 ? `-${mmss(-v)}` : mmss(v));
/** The live tips on the page of the overlay. */
export function TipsCard({ x }: { x: Live }) {
  const { lang, foes } = useStore(), { keys, setKeys } = useScan(), { game } = useOver(), { w, set, read } = x;
  const put = (v: Partial<typeof set>) => setKeys({ ...keys, tips: { ...set, ...v } }), i = lang === 'es' ? 0 : 1, old = !!host && older(host.v, WINDOWS_V), names = foes.map((id) => heroById.get(id)).filter((h) => !!h && !!foeOf(h)).map((h) => h!.name);
  const turn = (label: string, on: boolean, change: (v: boolean) => void, note?: string) => <View key={label} style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{label}</Tx>{note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}</View><Toggle label={label} on={on} onChange={change} /></View>;
  const one = (k: Kind) => turn(w.kinds[k], !set.off.includes(k), (v) => put({ off: KINDS.filter((z) => (z === k ? !v : set.off.includes(z))) }), w.notes[k]);
  const cost = x.going ? costNow() : null, q = read.stats, mine = q ? [q.d !== null ? `${q.k ?? '?'}/${q.d}/${q.a ?? '?'}` : '', q.lh !== null ? w.hits(num(q.lh, lang)) : '', q.us !== null && q.them !== null ? w.score(q.us, q.them) : ''].filter(Boolean).join(', ') : '';
  return (
    <Section title={w.title} note={w.only}>
      <Card testID="tips" style={{ gap: 12 }}>
        <Tx size={15}>{w.what}</Tx><Tx size={14} color={c.dim}>{w.seen}</Tx>
        {x.ready ? <>{turn(w.on, set.on, (on) => put({ on }))}<Button tone="plain" label={w.try} onPress={() => { if (game?.on) { x.test(); say(w.tried); } else say(w.noGame); }} /></> : <><Tx testID="tips-need" bold color={c.all}>{w.need(WINDOWS_V, old ? host!.v : '')}</Tx>{WINDOWS ? <Button label={w.get(WINDOWS_V)} onPress={() => Linking.openURL(WINDOWS)} /> : null}</>}
      </Card>
      {x.on ? (
        <Card testID="tips-state" style={{ gap: 8 }}>
          <Head h={3} size={20}>{w.state}</Head>
          {x.going || x.list.length ? <>
            <Tx size={15}><Tx bold>{`${w.items}: `}</Tx>{read.items ? read.items.map((k) => items[k]?.en ?? k.replaceAll('_', ' ')).join(', ') || w.none : w.noItems}</Tx>
            <Tx testID="tips-stats" size={15}><Tx bold>{`${w.stats}: `}</Tx>{mine || w.noStats}</Tx>
            <Tx testID="tips-form" size={15}><Tx bold>{`${w.form}: `}</Tx>{read.form ? `${w.forms[read.form]}. ${w.formNote}` : w.formNo}</Tx>
            <Tx size={15}><Tx bold>{`${w.map}: `}</Tx>{!x.map ? w.mapOff : read.map === null ? w.mapNo : w.mapYes(read.map)}</Tx>
            {cost ? <Tx testID="tips-cost" size={15}><Tx bold>{`${w.cost}: `}</Tx>{w.costs(dec(cost.per, lang), dec(cost.ms, lang))}</Tx> : null}
            {foes.length ? <Tx size={15}>{names.length ? w.known(names.join(', ')) : w.few}</Tx> : null}
          </> : <Tx size={15}>{w.wait}</Tx>}
        </Card>
      ) : null}
      {x.on || x.list.length ? (
        <Card testID="tips-list" style={{ gap: 12 }}>
          <View style={{ gap: 2 }}><Head h={3} size={20}>{w.list}</Head><Tx size={14} color={c.dim}>{x.list.length ? `${w.count(x.list.length)}. ${w.listNote}` : w.empty}</Tx></View>
          {[...x.list].reverse().map((y) => <View key={`${y.id}${y.at}`} style={{ gap: 2, borderLeftWidth: 4, borderLeftColor: y.calm ? CALM : HUE[y.tone], paddingLeft: 10 }}><Tx bold>{`${clock(y.at)}  ${y.line[i]}`}</Tx><Tx size={14} color={c.dim}>{`${wordOf(w, y)}. ${y.why[i]}`}</Tx></View>)}
        </Card>
      ) : null}
      <Card testID="tips-look" style={{ gap: 12 }}>
        <View style={{ gap: 2 }}><Head h={3} size={20}>{w.look}</Head><Tx size={14} color={c.dim}>{w.lookNote}</Tx></View>
        <Row>{(['left', 'right'] as const).map((k) => <Chip key={k} label={w.sides[k]} on={(set.side ?? 'left') === k} onPress={() => put({ side: k === 'right' ? k : undefined })} />)}</Row>
        <Row>{(['s', 'm', 'l'] as const).map((k) => <Chip key={k} label={w.bigs[k]} on={(set.big ?? 'm') === k} onPress={() => put({ big: k === 'm' ? undefined : k })} />)}</Row>
      </Card>
      <Card testID="tips-main" style={{ gap: 14 }}><View style={{ gap: 2 }}><Head h={3} size={20}>{w.main}</Head><Tx size={14} color={c.dim}>{w.mainNote}</Tx></View>{MAIN.map(one)}</Card>
      <Card testID="tips-more" style={{ gap: 14 }}><View style={{ gap: 2 }}><Head h={3} size={20}>{w.more}</Head><Tx size={14} color={c.dim}>{w.moreNote}</Tx></View>{KINDS.filter((k) => !MAIN.includes(k)).map(one)}</Card>
      <Card style={{ gap: 10 }}><Head h={3} size={20}>{w.keys}</Head><KeyCells list={TIP_HANDS} names={(a) => w.hands[a]} /><Button tone="plain" label={w.pad} onPress={() => setKeys(withOver(keys, PAD_TIPS))} /><Tx size={14} color={c.dim}>{w.padNote}</Tx></Card>
    </Section>
  );
}
