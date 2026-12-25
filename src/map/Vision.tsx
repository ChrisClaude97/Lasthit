import { useState } from 'react';
import { View } from 'react-native';
import { ItemArt } from '../art';
import { useStore } from '../store';
import { c, Card, NoData, num, pct, Section, Tx } from '../ui';
import { CAMPS, type Camp, type Side } from './places';
import { Both, dot, full, lifeOf, moment, Pickers, pinsOf, places, Row, Sides, Split, stays, TONES } from './parts';
import { RealMap } from './RealMap';
import { maps } from './text';

/** Observers (0) or sentries (1), the moment of the match and the plan. */
export interface See { kind: number; ph: number; zone: number }
/** Where pros put wards: by side, kind, moment and plan. */
export function Vision({ side, setSide, see: { kind, ph, zone }, setSee }: { side: Side; setSide: (s: Side) => void; see: See; setSee: (x: See) => void }) {
  const { snap, lang } = useStore(), w = maps[lang], v = snap.game?.vision, [on, setOn] = useState<number | null>(null), set = (x: Partial<See>) => { setOn(null); setSee({ kind, ph, zone, ...x }); };
  if (!v) return <NoData title={w.noMap} />;
  const by = v[side][kind ? 'sen' : 'obs'], z = by[ph][zone], good = full(z.l, kind), tone = TONES[zone], names = places(z.l.map(dot), lang);
  return (
    <Split
      top={<>
        <Both><Sides on={side} set={(s) => { setOn(null); setSide(s); }} /><Pickers label={w.tabs[0]} list={w.kind.map((name, k) => ({ k, name: `${name}: ${num(v[side][k ? 'sen' : 'obs'][ph][zone].n, lang)}`, icon: <ItemArt k={k ? 'ward_sentry' : 'ward_observer'} w={26} /> }))} on={kind} set={(k) => set({ kind: k })} /></Both>
        <Pickers label={w.how} list={w.zones.map((name, k) => ({ k, name }))} on={zone} set={(k) => set({ zone: k })} tones={TONES} />
        <Pickers label={w.when} list={w.moments.map((name, k) => ({ k, name }))} on={ph} set={(k) => set({ ph: k })} />
      </>}
      map={<RealMap label={`${w.many[kind]}, ${w.zones[zone]}, ${w.span[ph]}`} tag={<><ItemArt k={kind ? 'ward_sentry' : 'ward_observer'} w={26} /><Tx size={13} bold>{w.tag[kind]}</Tx></>} pins={pinsOf(z.l, tone, lang, !!kind)} on={on} pick={setOn} />}>
      <View style={{ gap: 6 }}>
        <View testID="ward-kind" style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><ItemArt k={kind ? 'ward_sentry' : 'ward_observer'} w={46} /><Tx bold size={18} style={{ flex: 1 }}>{w.shown(w.many[kind], num(z.n, lang), w.zoneIn[zone], w.span[ph])}</Tx></View>
        <Tx testID="lasts" bold color={tone}>{w.lasts[kind]}</Tx>{good ? <Tx size={14} color={c.dim}>{w.proof(good, z.l.length, lifeOf(kind))}</Tx> : null}<Tx>{w.zoneWhy[zone]}</Tx>
      </View>
      <Section title={`${w.posts}, ${w.span[ph]}`} note={z.l.length ? w.postsNote : undefined}>
        {z.l.length ? <Card testID="posts" style={{ gap: 2 }}>{z.l.map((p, i) => <Row key={i} i={i + 1} box={!!kind} tone={tone} title={names[i]} on={on === i} press={() => setOn(on === i ? null : i)} lines={[`${w.n(num(p[2], lang), p[2] === 1, kind)}, ${w.at(moment(p[3], lang))}`, ...stays(p, kind, lang)]} />)}</Card> : <NoData title={w.few} />}
        {z.l.length ? <Tx testID="posts-rest" size={14}>{(() => { const top = z.l.reduce((a, p) => a + p[2], 0); return w.rest(z.l.length, num(top, lang), num(z.n, lang), pct(top / z.n, lang, 0), num(z.n - top, lang), pct(1 - top / z.n, lang, 0), kind); })()}</Tx> : null}
        <Tx size={13} color={c.dim}>{`${w.sum(num(v.n, lang), snap.patch.latest, num(z.n, lang), kind)} ${w.credit}`}</Tx>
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
      <View style={{ gap: 4 }}><Tx>{w.blockNote}</Tx><Tx>{w.blockWhy[free]}</Tx><Tx testID="blocks-what" size={14} color={c.dim}>{w.blockWhat(num(b.n, lang))}</Tx></View>
      <Card testID="blocks" style={{ gap: 2 }}>{list.map((x, i) => <Row key={`${x[0]}${x[1]}`} i={i + 1} tone={tone} title={`${w.camps[x[1] as Camp]} (${w.sides[x[0]]})`} on={on === i} press={() => setOn(on === i ? null : i)} lines={[`${w.inGames(num(x[2], lang), num(b.n, lang), pct(x[2] / b.n, lang, 0))}.`, w.spot(num(x[3][0][2], lang), moment(x[3][0][3], lang)), ...stays(x[3][0], 1, lang)]} />)}</Card>
    </Split>
  );
}
