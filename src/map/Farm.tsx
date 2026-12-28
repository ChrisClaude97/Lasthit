import { ON_MAP } from '../look';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { Portrait } from '../art';
import { linkTo } from '../link';
import { useNav } from '../nav';
import { heroes, useStore } from '../store';
import type { Snapshot } from '../types';
import { c, Card, Chip, NoData, num, pct, Section, Tx } from '../ui';
import { away, type Camp, type Side } from './places';
import { dot, hundred, moment, Pickers, Row, Sides, Split, stays, places, TONES } from './parts';
import { RealMap } from './RealMap';
import { lap } from './routes';
import { maps } from './text';

/** Cores of 7k+ games that fit each way of farming: by the share of gold from camps, or by the damage to towers. */
export function fits(snap: Snapshot, deep: boolean): { id: number; pos: number; v: number; n: number }[] {
  return heroes.flatMap(({ id }) => {
    const r = snap.heroes[id]?.rk, best = Object.entries(r?.farm ?? {}).filter(([p]) => Number(p) <= 3).sort((a, b) => b[1].n - a[1].n)[0]; if (!r || !best || best[1].n < MIN.farm * 5) return [];
    const o = r.by?.[best[0]]?.obj, v = deep ? o?.tower : best[1].src.neutral; return v && (!deep || o!.n >= MIN.farm * 5) ? [{ id, pos: Number(best[0]), v, n: deep ? o!.n : best[1].n }] : [];
  }).sort((a, b) => b.v - a.v).slice(0, 6);
}
const COVER = 17;
export function Farm({ side, setSide, toGoals, plan = 0 }: { side: Side; setSide: (s: Side) => void; /** Opens the tab with the neutral items: they are explained once on this page. */ toGoals: () => void; plan?: 0 | 1 }) {
  const { snap, lang } = useStore(), w = maps[lang], { go } = useNav(), [deep, setDeep] = useState<number>(plan), [on, setOn] = useState<number | null>(null), [role, setRole] = useState(1);
  const stops = lap(side, !!deep), eyes = (snap.game?.vision?.[side].obs[2][deep ? 2 : 0].l ?? []).filter((p) => stops.some((s) => away(s.at, dot(p)) <= COVER)).slice(0, 3), top = useMemo(() => fits(snap, !!deep), [snap, deep]);
  const tone = deep ? TONES[2] : TONES[0], name = (i: number) => { const s = stops[i]; return s.wave ? w.stops[s.wave] : `${w.camps[s.camp!]} (${w.sides[s.side]})`; }, walk = snap.game?.walks?.[side][role];
  const both = (z: 0 | 1 | 2) => (walk!.won[z] * walk!.n[0] + walk!.lost[z] * walk!.n[1]) / (walk!.n[0] + walk!.n[1]), more = walk && (['r', 'd'] as const).every((s) => Object.values(snap.game!.walks![s]).every((v) => v.won[2] > v.lost[2])); // Said only while the numbers say it.
  const spots = places(eyes.map(dot), lang);
  return (
    <View style={{ gap: 32 }}>
      <Split
        top={<>
          <Sides on={side} set={(s) => { setOn(null); setSide(s); }} />
          <Pickers label={w.how} list={w.farmHow.map((x, k) => ({ k, name: x }))} on={deep} set={(k) => { setOn(null); setDeep(k); }} tones={[TONES[0], TONES[2]]} />
        </>}
        map={<RealMap label={`${w.farmTitle}, ${w.farmHow[deep]}`} line={stops.map((s) => s.at)} pins={[...stops.map((s, i) => ({ at: s.at, label: String(i + 1), color: tone, say: `${i + 1}. ${name(i)}` })), ...eyes.map((p, i) => ({ at: dot(p), label: 'ABC'[i], color: ON_MAP.mark, say: `${'ABC'[i]}. ${spots[i]}` }))]} on={on} pick={setOn} />}
        under={<>
        {eyes.length ? <Section title={w.cover} note={w.coverNote}><Card style={{ gap: 2 }}>{eyes.map((p, i) => <Row key={i} i={'ABC'[i]} tone={ON_MAP.mark} title={spots[i]} on={on === stops.length + i} press={() => setOn(on === stops.length + i ? null : stops.length + i)} lines={[`${w.n(num(p[2], lang), p[2] === 1, 0)}, ${w.at(moment(p[3], lang))}`, ...stays(p, 0, lang)]} />)}</Card></Section> : null}
        {top.length ? (
          <Section title={w.fit[deep]} note={w.fitNote[deep]}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{top.map((x) => { const h = heroes.find((y) => y.id === x.id)!; return (
              <Pressable key={x.id} accessibilityLabel={h.name} {...linkTo({ k: 'hero', id: x.id, pos: x.pos }, go)} style={({ pressed }) => ({ width: 104, gap: 3, opacity: pressed ? 0.7 : 1 })}>
                <Portrait hero={h} w={104} /><Tx size={13} bold numberOfLines={2}>{h.name}</Tx><Tx size={13} color={c.dim}>{deep ? num(Math.round(x.v / 100) * 100, lang) : pct(x.v, lang, 0)}</Tx>
              </Pressable>); })}</View>
          </Section>
        ) : null}
        </>}>
        <Section title={`${w.farmTitle}: ${w.farmHow[deep].toLowerCase()}`} note={`${w.farmNote} ${w.farmWhen[deep]}`}>
          <Card testID="route" style={{ gap: 2 }}>{stops.map((_, i) => <Row key={i} i={i + 1} tone={tone} title={name(i)} lines={[]} on={on === i} press={() => setOn(on === i ? null : i)} />)}</Card>
          <Card style={{ gap: 10 }}>{w.farmRules[deep].map((x) => <Tx key={x} size={15}>{x}</Tx>)}</Card>
          <Tx size={13} color={c.dim}>{`${w.advice} ${w.credit}`}</Tx>
        </Section>
      </Split>
      <View testID="to-neutral" style={{ gap: 8 }}><Tx size={14}>{w.toNeutral}</Tx><View style={{ flexDirection: 'row' }}><Chip label={w.toGoals} onPress={toGoals} /></View></View>
      <Section title={w.early} note={w.earlyNote}>
        {walk ? (
          <Split
            top={<Pickers label={w.role} list={[1, 2, 3].map((k) => ({ k, name: w.roles[k] }))} on={role} set={setRole} />}
            map={<RealMap label={`${w.early}, ${w.roles[role]}`} pins={[]} heat={walk.heat.map(([x, y, v]) => [dot([x, y]), Math.min(1, v / walk.heat[4][2])])} />}>
            <Tx bold size={17}>{w.earlySay(w.roles[role], ...(hundred([both(0), both(1), both(2)]).map((x) => pct(x / 100, lang, 0)) as [string, string, string]))}</Tx><Tx testID="river-is" size={14} color={c.dim}>{w.riverIs}</Tx>
            <Card style={{ gap: 14 }}>{([[w.wins, walk.won], [w.loses, walk.lost]] as const).map(([t, v]) => (
              <View key={t} style={{ gap: 5 }}><Tx size={14} bold>{t}</Tx>
                <View style={{ flexDirection: 'row', height: 26, borderRadius: 7, overflow: 'hidden', gap: 2 }}>{v.map((x, i) => <View key={i} style={{ flex: x, backgroundColor: TONES[i], alignItems: 'center', justifyContent: 'center' }}>{x >= 0.09 ? <Tx size={13} bold color={ON_MAP.dark}>{pct(hundred(v)[i] / 100, lang, 0)}</Tx> : null}</View>)}</View>
                <Tx testID="parts" size={14}>{hundred(v).map((x, i) => `${w.parts[i]} ${pct(x / 100, lang, 0)}`).join(' · ')}</Tx>
              </View>))}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>{w.parts.map((x, i) => <View key={x} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: TONES[i] }} /><Tx size={13} color={c.dim}>{x}</Tx></View>)}</View>
            </Card>
            {more ? <Tx size={14} color={c.dim}>{w.earlyMore}</Tx> : null}
            {walk.camps.length ? <Card style={{ gap: 8 }}><Tx size={14} bold color={c.dim}>{w.campTime}</Tx>{walk.camps.map(([s, k, v]) => <View key={s + k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><Tx style={{ flex: 1 }}>{`${w.camps[k as Camp]} (${w.sides[s]})`}</Tx><Tx bold>{w.secs(num(v, lang))}</Tx></View>)}</Card> : null}
            <Tx size={13} color={c.dim}>{w.earlySum(num(walk.n[0] + walk.n[1], lang), snap.patch.latest)}</Tx>
          </Split>
        ) : <NoData title={w.noMap} />}
      </Section>
    </View>
  );
}
