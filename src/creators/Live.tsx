import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { heroes, useStore } from '../store';
import { c, Card, Head, moment, num, Section, s, Tx } from '../ui';
import { useLoad, useServer } from './api';
import { came } from './liveRead';
import { Button, Fail, Field, Status, Twice, useSend } from './parts';

type Side = 'own' | 'rival' | 'none';
export interface Sent { map: string; from: number; to: number; sends: number; bytes: number; gap: number; gaps: number; fields: Record<string, [number, number]>; heroes: { own: string[]; rival: string[]; five: number | null }; wards: [string, number, number, number, number][]; events: Record<string, number[]>; back: [number, Side][]; mine: number[]; bag?: [number, string, number][]; dead?: [number, number, number][] }
interface State { on: boolean; until: number | null; last: number | null; bad: number; fps: [number | null, number | null]; list: Sent[]; file?: { name: string; text: string } }
export const mmss = (t: number) => `${t < 0 ? '-' : ''}${Math.floor(Math.abs(t) / 60)}:${String(Math.abs(t) % 60).padStart(2, '0')}`;
const keep = (f: { name: string; text: string }) => { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([f.text], { type: 'application/octet-stream' })); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000); };

function Match({ m }: { m: Sent }) {
  const { t, lang } = useStore(), l = t.live, n = (v: number, d = 0) => (d ? v.toFixed(d).replace('.', lang === 'es' ? ',' : '.') : num(v, lang)), said = (k: 'yes' | 'empty' | 'no') => l[k], names = (keys: string[]) => keys.map((k) => heroes.find((h) => h.key === k)?.name ?? k).join(', ');
  const dead = m.dead ?? [], bag = m.bag ?? [], wards = m.wards.filter(([k]) => !/fountain/.test(k)).map(([k, a, b]) => l.ward(/sentry|true/.test(k) ? l.wards.sen : l.wards.obs, mmss(a), mmss(b))), back = [...m.back.map(([at, who]) => `${mmss(at)} (${l.sides[who]})`)], rosh = Object.entries(m.events).filter(([k]) => /roshan/i.test(k));
  const rows: [string, string, boolean][] = [
    [l.rows.me, said(came(m, /^player\.(gold|last_hits)$/)), came(m, /^player\.(gold|last_hits)$/) === 'yes'], [l.rows.items, said(came(m, /^items\.slot#\.name$/)), came(m, /^items\.slot#\.name$/) === 'yes'], [l.rows.draft, said(came(m, /^draft/)), came(m, /^draft/) === 'yes'],
    [l.rows.wards, wards.length ? `${l.yes}. ${wards.slice(0, 6).join('. ')}` : l.notYet, !!wards.length], [l.rows.bag, bag.length ? `${l.yes}. ${l.bag(bag.length)}` : l.notYet, !!bag.length], [l.rows.dead, dead.length ? `${l.yes}. ${l.dead(dead.at(-1)![1], dead.slice(0, 8).map(([at]) => mmss(at)).join(', '))}` : came(m, /^player\.deaths$/) === 'yes' ? l.yes : l.notYet, came(m, /^player\.deaths$/) === 'yes'],
    [l.rows.back, back.length || m.mine.length ? `${l.yes}. ${back.join('. ') || m.mine.map(mmss).join('. ')}` : l.notYet, !!(back.length || m.mine.length)],
    [l.rows.rivals, m.heroes.rival.length ? `${m.heroes.five !== null ? l.five(mmss(m.heroes.five)) : l.some(m.heroes.rival.length)}. ${names(m.heroes.rival)}` : l.no, !!m.heroes.rival.length], [l.rows.roshan, rosh.length ? `${l.yes}. ${mmss(rosh[0][1][1])}` : l.notYet, !!rosh.length],
    [l.rows.mates, said(came(m, /^player\.team#/)), came(m, /^player\.team#/) === 'yes'], [l.rows.theirs, said(came(m, /^items\.team#/)), came(m, /^items\.team#/) === 'yes'],
  ];
  return (
    <View testID="live-match"><Card style={{ gap: 10 }}>
      <Tx bold size={17}>{l.match(m.map, moment(Math.floor(m.from / 1000), lang))}</Tx>
      <Tx size={14} color={c.dim}>{`${l.sent(n(m.sends), n(m.sends > 1 ? (m.to - m.from) / 1000 / (m.sends - 1) : 0, 1), n(m.bytes / m.sends / 1024, 1))} ${l.gaps(n(m.gaps), n(m.gap, 1))}`}</Tx>
      {rows.map(([k, v, ok]) => <View key={k} style={[s.between, { gap: 14, alignItems: 'flex-start' }]}><Tx style={{ flex: 2 }}>{k}</Tx><Tx bold size={14} color={ok ? c.good : c.dim} style={{ flex: 3, textAlign: 'right' }}>{v}</Tx></View>)}
    </Card></View>
  );
}
/** The owner's own test: a small text file for Dota, a private address that expires, and what arrived. */
export function LiveTest() {
  const { t, lang } = useStore(), l = t.live, { call } = useServer(), { data, error, load } = useLoad<State>('/api/owner/live'), { run, busy, fail } = useSend(), [got, setGot] = useState(false), [fps, setFps] = useState<[string, string] | null>(null), [saved, setSaved] = useState(false), on = !!data?.on;
  useEffect(() => { if (!on) return; const x = setInterval(load, 10_000); return () => clearInterval(x); }, [on, load]);
  if (!data) return <Section title={l.title}><Status error={error} retry={load} /></Section>;
  const make = async () => { const r = await run(() => call<State>('POST', '/api/owner/live', {})); if (r?.file) { keep(r.file); setGot(true); load(); } };
  const both = fps ?? [String(data.fps[0] ?? ''), String(data.fps[1] ?? '')], type = (i: 0 | 1) => (v: string) => { setSaved(false); setFps((i ? [both[0], v] : [v, both[1]]) as [string, string]); };
  return (
    <Section title={l.title} note={l.note}>
      <View testID="live-test"><Card style={{ gap: 14 }}>
        <Tx size={14}>{l.light}</Tx><Tx size={14} color={c.dim}>{l.safe}</Tx>
        {on ? <Tx testID="live-state" bold color={data.last ? c.good : c.ink}>{data.last ? l.talking(moment(data.last, lang)) : l.waiting}</Tx> : null}
        {on && data.until ? <Tx size={14} color={c.dim}>{l.until(moment(data.until, lang))}</Tx> : null}
        {data.bad ? <Tx size={14} color={c.bad}>{l.wrong(num(data.bad, lang))}</Tx> : null}
        {l.steps.map((x, i) => <View key={i} style={{ flexDirection: 'row', gap: 12 }}><Head size={24} color={c.hot} accessibilityRole="none">{i + 1}</Head><Tx style={{ flex: 1 }}>{x}</Tx></View>)}
        {Platform.OS === 'web' ? <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}><Button label={on ? l.again : l.make} busy={busy} tone={on ? 'plain' : 'main'} onPress={make} />{on ? <Twice label={l.stop} onPress={async () => { if (await run(() => call('DELETE', '/api/owner/live'))) { setGot(false); load(); } }} /> : null}</View> : null}
        <Tx testID="live-file" size={14} bold={got} color={got ? c.good : c.dim}>{got ? l.got : l.pc}</Tx><Fail text={fail?.text} />
        <View style={{ flexDirection: 'row', gap: 12 }}>{([0, 1] as const).map((i) => <View key={i} style={{ flex: 1 }}><Field label={l.fps[i]} value={both[i]} onChangeText={type(i)} inputMode="numeric" maxLength={3} /></View>)}</View>
        <Button tone="plain" label={saved ? l.kept : l.keep} disabled={!fps} onPress={async () => { if (await run(() => call('PATCH', '/api/owner/live', { fps: both.map(Number) }))) { setSaved(true); setFps(null); load(); } }} />
      </Card></View>
      <Tx bold size={17}>{l.results}</Tx>
      {data.list.length ? [...data.list].reverse().map((m) => <Match key={m.from} m={m} />) : <Tx color={c.dim}>{l.none}</Tx>}
    </Section>
  );
}
