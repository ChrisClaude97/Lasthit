import { useEffect, useRef, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { WINDOWS } from '../config';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { PlanCard } from '../creators/PlanUI';
import { doorText } from '../doorText';
import { useNav } from '../nav';
import { host, KEYBOARD } from '../scan/eye';
import { KeysCard } from '../scan/KeysPage';
import { useScan } from '../scan/scan';
import { useStore } from '../store';
import { TipsDoor } from '../tips/door';
import { c, Card, Chip, Head, Row, s, Section, Tx } from '../ui';
import { Cols, Full } from '../wide';
import { FADES, MAPS, PLACE, SHOWS, SIZES, TILL, usual, type Overlay } from './cells';
import { draw, sizeOf, type Row as Line } from './draw';
import { rowOf, sample, useOver } from './Over';
import { ProgramCard } from './Program';
import { Newer } from './Ready';
import { Works } from './Works';

/** The same drawing that goes over the game, on a piece of night like the one in the match. */
function Look() {
  const { t } = useStore(), w = t.ov, { o } = useOver(), [src, set] = useState(''), [came, more] = useState(0), sheet = useRef<HTMLCanvasElement | undefined>(undefined), x = sample(o), row: Line = { ...rowOf(w, x.list, x.more), note: w.sample, on: null, fade: (o.fade ?? 100) / 100 }, z = sizeOf(row), key = JSON.stringify(row.list.map((y) => [y.cell, y.label]));
  useEffect(() => { let live = true; const paint = () => { sheet.current = draw(row, (2 * o.size) / 100, () => { if (live) more((n) => n + 1); }, sheet.current); set(sheet.current.toDataURL('image/png')); }; paint(); document.fonts?.ready.then(() => { if (live) paint(); }); return () => { live = false; }; }, [key, o.size, o.fade, came, w]);
  return <View testID="over-look" style={{ backgroundColor: '#12305E', borderRadius: 12, paddingVertical: 10, alignItems: 'center', overflow: 'hidden' }}>{src ? <Image source={{ uri: src }} accessibilityLabel={`${w.sample}. ${row.list.map((y) => `${y.label} ${y.time}`).join(', ')}`} resizeMode="contain" style={{ width: '100%', maxWidth: (z.w * o.size) / 100, aspectRatio: z.w / z.h }} /> : null}</View>;
}
const Turn = ({ label, note, on, set }: { label: string; note?: string; on: boolean; set: (v: boolean) => void }) => <View style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{label}</Tx>{note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}</View><Toggle label={label} on={on} onChange={set} /></View>;
/** What goes over the game and with which keys. The program is downloaded here and nowhere else in the panel. */
export function OverPage() {
  const { t, lang, pos } = useStore(), w = t.ov, { o, put, moving, setMoving, pin, setPin } = useOver(), { state, stop } = useScan(), over = !!host?.over, { me } = useServer(), { go } = useNav(), q = doorText[lang].over, ready = !!host || (!!me && KEYBOARD), mine = (x: Partial<Overlay>) => put({ ...x, own: true });
  useEffect(() => () => setMoving(false), [setMoving]);
  return (
    <Cols whole>
      <PlanCard only />
      {over ? <Full style={{ gap: 12 }}><Works /><Newer /></Full> : (
        <Card testID="over-steps" style={{ gap: 12 }}>
          <Head h={2} size={24}>{t.ky.win}</Head>{host ? <Tx testID="over-only" bold color={c.all}>{w.old(host.v)}</Tx> : <><Tx size={15}>{t.ky.winNote}</Tx>{w.steps.map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 10 }}><Tx bold color={c.hot}>{`${i + 1}`}</Tx><Tx size={15} style={{ flex: 1 }}>{x}</Tx></View>)}</>}
          {ready ? null : <View testID="over-door" style={{ gap: 10 }}><Tx bold>{me ? q.pc : q.need}</Tx>{me ? null : <Button label={q.enter} onPress={() => go({ k: 'account', act: true })} />}</View>}
          <Tx testID="over-valve" size={15} bold>{w.valve}</Tx>
          {WINDOWS && me ? <><Button label={t.ky.winGet} onPress={() => Linking.openURL(WINDOWS)} /><Tx size={14} color={c.dim}>{t.ky.winSafe}</Tx></> : null}
          {!host && state !== 'off' ? <><Tx testID="over-twice" size={14} bold color={c.all}>{w.twice}</Tx><Button tone="plain" label={w.stopHere} onPress={stop} /></> : null}
        </Card>
      )}
      <Card testID="over-notice" style={{ gap: 8 }}><Head h={2} size={22}>{w.notice}</Head><Tx size={15}>{w.safe}</Tx><Tx size={15}>{w.noticeText}</Tx>{over ? <Tx testID="over-valve" size={15} bold>{w.valve}</Tx> : null}</Card>
      {/* The rest is set up with an account and on a computer. In a browser there is no switch to show it: it would say that it works. */}
      {ready ? <Section title={w.show}><Card style={{ gap: 14 }}>{over ? <Turn label={w.on} note={w.onNote} on={o.on} set={(on) => put({ on })} /> : null}
          <View style={{ gap: 6 }}><Tx size={14} color={c.dim}>{o.own ? w.mine : w.byPos(pos ? t.posName[pos] : '')}</Tx>{o.own ? <Row><Chip label={w.usual} on={false} onPress={() => put({ ...usual(pos), own: undefined })} /></Row> : null}</View>
          {SHOWS.map((k) => <View key={k} style={{ gap: 8 }}><Turn label={w.shows[k]} on={o.show.includes(k)} set={(v) => mine({ show: SHOWS.filter((x) => (x === k ? v : o.show.includes(x))) })} />{MAPS.includes(k) && o.show.includes(k) && k !== 'water' ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}><Tx size={14} color={c.dim}>{w.till}</Tx>{TILL.map((n) => <Chip key={n} label={w.tills(n)} on={(o.till?.[k] ?? 0) === n} onPress={() => mine({ till: { ...o.till, [k]: n || undefined } })} />)}</View> : null}</View>)}{host ? <Turn label={t.ky.pin} note={t.ky.pinNote} on={pin} set={setPin} /> : null}</Card></Section> : null}
      <TipsDoor />
      <Section title={w.look} note={w.lookNote}><Look />{ready ? (
        <Card style={{ gap: 14 }}>
          <View style={{ gap: 8 }}><Tx bold>{w.size}</Tx><Row>{SIZES.map((n) => <Chip key={n} label={w.sizes[n]} on={o.size === n} onPress={() => put({ size: n })} />)}</Row></View>
          <View style={{ gap: 8 }}><Tx bold>{w.fade}</Tx><Row>{FADES.map((n) => <Chip key={n} label={w.fades[n]} on={(o.fade ?? 100) === n} onPress={() => put({ fade: n === 100 ? undefined : n })} />)}</Row></View>
          <View style={{ gap: 8 }}><Tx bold>{w.place}</Tx><Tx size={14} color={c.dim}>{w.moveNote}</Tx><Row>{over ? <Chip label={moving ? w.moving : w.move} on={moving} onPress={() => setMoving(!moving)} /> : null}<Chip label={w.reset} on={false} onPress={() => put(PLACE)} /></Row></View>
          <View style={{ gap: 8 }}><Tx bold>{w.when}</Tx><Row>{([30, 60] as const).map((n) => <Chip key={n} label={w.soon[n]} on={!o.all && o.before === n} onPress={() => put({ all: undefined, before: n })} />)}<Chip label={w.late} on={!o.all && !o.before} onPress={() => put({ all: undefined, before: undefined })} /><Chip label={w.all} on={!!o.all} onPress={() => put({ all: true })} /></Row><Tx size={14} color={c.dim}>{w.whenNote}</Tx></View>
        </Card>
      ) : null}</Section>
      {KEYBOARD ? <KeysCard /> : null}
      <ProgramCard />
    </Cols>
  );
}
