import { useEffect, useRef, useState } from 'react';
import { Image, Linking, View } from 'react-native';
import { Toggle } from '../AlertsUI';
import { WINDOWS } from '../config';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { doorText } from '../doorText';
import { useNav } from '../nav';
import { host, KEYBOARD } from '../scan/eye';
import { HANDS, withOver } from '../scan/keys';
import { KeyCells } from '../scan/KeysPage';
import { useScan } from '../scan/scan';
import { useStore } from '../store';
import { TipsCard } from '../tips/TipsCard';
import { c, Card, Chip, Head, Row, s, Section, Tx } from '../ui';
import { PLACE, SHOWS, SIZES } from './cells';
import { draw, sizeOf, type Row as Line } from './draw';
import { rowOf, sample, useOver } from './Over';
import { Ready } from './Ready';

/** The same drawing that goes over the game, on a piece of night like the one in the match. */
function Look() {
  const { t } = useStore(), w = t.ov, { o } = useOver(), [src, set] = useState(''), [came, more] = useState(0), sheet = useRef<HTMLCanvasElement | undefined>(undefined), x = sample(o), row: Line = { ...rowOf(w, x.list, x.more), note: w.sample, on: null }, z = sizeOf(row), key = JSON.stringify(row.list.map((y) => [y.cell, y.label]));
  useEffect(() => { let live = true; const paint = () => { sheet.current = draw(row, (2 * o.size) / 100, () => { if (live) more((n) => n + 1); }, sheet.current); set(sheet.current.toDataURL('image/png')); }; paint(); document.fonts?.ready.then(() => { if (live) paint(); }); return () => { live = false; }; }, [key, o.size, came, w]);
  return <View testID="over-look" style={{ backgroundColor: '#12305E', borderRadius: 12, paddingVertical: 10, alignItems: 'center', overflow: 'hidden' }}>{src ? <Image source={{ uri: src }} accessibilityLabel={`${w.sample}. ${row.list.map((y) => `${y.label} ${y.time}`).join(', ')}`} resizeMode="contain" style={{ width: '100%', maxWidth: (z.w * o.size) / 100, aspectRatio: z.w / z.h }} /> : null}</View>;
}
const Turn = ({ label, note, on, set }: { label: string; note?: string; on: boolean; set: (v: boolean) => void }) => <View style={s.between}><View style={{ flex: 1, gap: 2 }}><Tx bold>{label}</Tx>{note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}</View><Toggle label={label} on={on} onChange={set} /></View>;
/** Where each person sets up the row over the game. What it is and what it isn't goes first. */
export function OverPage() {
  const { t, lang } = useStore(), w = t.ov, { o, put, moving, setMoving } = useOver(), { keys, setKeys, state, stop } = useScan(), over = !!host?.over, { me } = useServer(), { go } = useNav(), q = doorText[lang].over, ready = !!host || (!!me && KEYBOARD);
  useEffect(() => () => setMoving(false), [setMoving]);
  return (
    <View testID="overlay" style={{ gap: 22 }}>
      {over && me ? <Ready /> : null}
      <Card testID="over-notice" style={{ gap: 8, borderLeftWidth: 4, borderLeftColor: c.hot }}><Head h={2} size={24}>{w.notice}</Head><Tx size={15}>{w.noticeText}</Tx><Tx size={14} color={c.dim}>{w.safe}</Tx><Tx testID="over-valve" size={15} bold>{w.valve}</Tx></Card>
      {/* In a browser there is nothing to switch on: a switch there would say that it works. */}
      {over ? <Card style={{ gap: 12 }}><Turn label={w.on} note={w.onNote} on={o.on} set={(on) => put({ on })} /></Card> : (
        <Card testID="over-steps" style={{ gap: 12 }}>
          <Head h={2} size={22}>{w.web}</Head>{host ? <Tx testID="over-only" bold color={c.all}>{w.old(host.v)}</Tx> : w.steps.map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 10 }}><Tx bold color={c.hot}>{`${i + 1}`}</Tx><Tx size={15} style={{ flex: 1 }}>{x}</Tx></View>)}
          {ready ? null : <View testID="over-door" style={{ gap: 10 }}><Tx bold>{me ? q.pc : q.need}</Tx>{me ? null : <Button label={q.enter} onPress={() => go({ k: 'account', act: true })} />}</View>}
          {WINDOWS && me ? <><Button label={t.ky.winGet} onPress={() => Linking.openURL(WINDOWS)} /><Tx size={14} color={c.dim}>{t.ky.winSafe}</Tx></> : null}
          {host ? null : <Tx testID="over-twice" size={14} bold color={c.all}>{w.twice}</Tx>}{!host && state !== 'off' ? <Button tone="plain" label={w.stopHere} onPress={stop} /> : null}
        </Card>
      )}
      <TipsCard />
      <Section title={w.look} note={w.lookNote}><Look /></Section>
      {/* The rest is set up with an account and on a computer. */}
      {ready ? <>
      <Card style={{ gap: 14 }}>
        <View style={{ gap: 8 }}><Tx bold>{w.size}</Tx><Row>{SIZES.map((n) => <Chip key={n} label={w.sizes[n]} on={o.size === n} onPress={() => put({ size: n })} />)}</Row></View>
        <View style={{ gap: 8 }}><Tx bold>{w.place}</Tx><Tx size={14} color={c.dim}>{w.moveNote}</Tx><Row>{over ? <Chip label={moving ? w.moving : w.move} on={moving} onPress={() => setMoving(!moving)} /> : null}<Chip label={w.reset} on={false} onPress={() => put(PLACE)} /></Row></View>
        <View style={{ gap: 8 }}><Tx bold>{w.when}</Tx><Row><Chip label={w.late} on={!o.all} onPress={() => put({ all: undefined })} /><Chip label={w.all} on={!!o.all} onPress={() => put({ all: true })} /></Row><Tx size={14} color={c.dim}>{w.whenNote}</Tx></View>
      </Card>
      <Section title={w.keys} note={w.keysNote}>
        <Card style={{ gap: 10 }}><KeyCells list={HANDS} names={(a) => w.hands[a]} /></Card>
        <Card style={{ gap: 10 }}><Button tone="plain" label={w.pad} onPress={() => setKeys(withOver(keys))} /><Tx size={14} color={c.dim}>{w.padNote}</Tx></Card>
      </Section>
      <Section title={w.show}><Card style={{ gap: 14 }}>{SHOWS.map((k) => <Turn key={k} label={w.shows[k]} on={o.show.includes(k)} set={(v) => put({ show: SHOWS.filter((x) => (x === k ? v : o.show.includes(x))) })} />)}</Card></Section>
      <Tx size={14} color={c.dim}>{w.fps}</Tx>
      </> : null}
    </View>
  );
}
