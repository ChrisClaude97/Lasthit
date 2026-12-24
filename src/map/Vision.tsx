import { useState } from 'react';
import { View } from 'react-native';
import { ItemArt } from '../art';
import { useStore } from '../store';
import { c, Card, NoData, num, pct, Section, Tx } from '../ui';
import { CAMPS, type Camp, type Side } from './places';
import { Both, dot, moment, Pickers, pinsOf, Row, Sides, Split, stays, TONES, where } from './parts';
import { RealMap } from './RealMap';
import { maps } from './text';

/** Where pros put wards: by side, kind, moment and plan. */
export function Vision({ side, setSide, plan = 0 }: { side: Side; setSide: (s: Side) => void; plan?: 0 | 1 | 2 }) {
  const { snap, lang } = useStore(), w = maps[lang], v = snap.game?.vision, [kind, setKind] = useState(0), [ph, setPh] = useState(plan === 2 ? 1 : 2), [zone, setZone] = useState<number>(plan), [on, setOn] = useState<number | null>(null);
  if (!v) return <NoData title={w.noMap} />;
  const by = v[side][kind ? 'sen' : 'obs'], z = by[ph][zone], tone = TONES[zone], back = <T,>(f: (x: T) => void) => (x: T) => { setOn(null); f(x); };
  return (
    <Split
      top={<>
        <Both><Sides on={side} set={back(setSide)} /><Pickers label={w.tabs[0]} list={w.kind.map((name, k) => ({ k, name, icon: <ItemArt k={k ? 'ward_sentry' : 'ward_observer'} w={30} /> }))} on={kind} set={back(setKind)} /></Both>
        <Pickers label={w.how} list={w.zones.map((name, k) => ({ k, name }))} on={zone} set={back(setZone)} tones={TONES} />
        <Pickers label={w.when} list={w.moments.map((name, k) => ({ k, name }))} on={ph} set={back(setPh)} />
      </>}
      map={<RealMap label={`${w.zones[zone]}, ${w.span[ph]}`} pins={pinsOf(z.l, tone, lang)} on={on} pick={setOn} />}>
      <View style={{ gap: 4 }}><Tx>{w.zoneWhy[zone]}</Tx><Tx bold color={tone}>{w.lasts[kind]}</Tx></View>
      <Section title={`${w.posts}, ${w.span[ph]}`} note={z.l.length ? w.postsNote : undefined}>
        {z.l.length ? <Card testID="posts" style={{ gap: 2 }}>{z.l.map((p, i) => <Row key={i} i={i + 1} tone={tone} title={where(dot(p), lang)} on={on === i} press={() => setOn(on === i ? null : i)} lines={[`${w.n(num(p[2], lang), p[2] === 1)}, ${w.at(moment(p[3], lang))}`, ...stays(p, kind, lang)]} />)}</Card> : <NoData title={w.few} />}
        <Tx size={13} color={c.dim}>{`${w.sum(num(v.n, lang), snap.patch.id, num(z.n, lang))} ${w.credit}`}</Tx>
      </Section>
    </Split>
  );
}
/** Sentries in the camps before the first creeps come out. */
export function Blocks({ side, setSide, plan = 0 }: { side: Side; setSide: (s: Side) => void; plan?: 0 | 1 }) {
  const { snap, lang } = useStore(), w = maps[lang], b = snap.game?.blocks, [free, setFree] = useState<number>(plan), [on, setOn] = useState<number | null>(null);
  if (!b) return <NoData title={w.noMap} />;
  const list = b[side].filter((x) => (x[0] === side) === !!free), tone = free ? TONES[0] : TONES[2];
  return (
    <Split
      top={<>
        <Sides on={side} set={(s) => { setOn(null); setSide(s); }} />
        <Pickers label={w.how} list={w.blockHow.map((name, k) => ({ k, name }))} on={free} set={(k) => { setOn(null); setFree(k); }} tones={[TONES[2], TONES[0]]} />
      </>}
      map={<RealMap label={w.blockTitle} pins={list.map((x, i) => ({ at: dot(x[3][0]), label: String(i + 1), color: tone, say: `${i + 1}. ${w.camps[x[1] as Camp]} (${w.sides[x[0]]})` }))} rings={list.map((x) => CAMPS[x[0]][x[1] as Camp])} on={on} pick={setOn} />}
      under={<View style={{ gap: 10 }}><Card style={{ gap: 14 }}>{w.blockSteps[free].map(([a, d], i) => <View key={a} style={{ gap: 1 }}><Tx bold>{`${i + 1}. ${a}`}</Tx><Tx size={15} color={c.dim}>{d}</Tx></View>)}</Card><Tx size={13} color={c.dim}>{w.credit}</Tx></View>}>
      <View style={{ gap: 4 }}><Tx>{w.blockNote}</Tx><Tx>{w.blockWhy[free]}</Tx></View>
      <Card testID="blocks" style={{ gap: 2 }}>{list.map((x, i) => <Row key={`${x[0]}${x[1]}`} i={i + 1} tone={tone} title={`${w.camps[x[1] as Camp]} (${w.sides[x[0]]})`} on={on === i} press={() => setOn(on === i ? null : i)} lines={[`${w.inGames(num(x[2], lang), num(b.n, lang), pct(x[2] / b.n, lang, 0))}. ${w.putAt(moment(x[3][0][3], lang))}.`, ...stays(x[3][0], 1, lang)]} />)}</Card>
    </Split>
  );
}
