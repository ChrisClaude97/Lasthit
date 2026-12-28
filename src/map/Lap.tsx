import { useState } from 'react';
import { View } from 'react-native';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Card, Chip, Section, Tx } from '../ui';
import { Pickers, Row, Sides, TONES } from './parts';
import type { Side } from './places';
import { lap } from './routes';
import { maps } from './text';

/** The camps of each lap, one by one and in order, where the page talks about farming. The same two laps as on the map, which is one tap away. */
export function Lap() {
  const { lang } = useStore(), w = maps[lang], { go } = useNav(), [side, setSide] = useState<Side>('r'), [deep, setDeep] = useState(0), stops = lap(side, !!deep), camps = stops.filter((s) => s.camp).length;
  return (
    <Section title={w.lapTitle(camps)} note={`${w.farmNote} ${w.farmWhen[deep]}`}>
      <Sides on={side} set={setSide} />
      <Pickers label={w.how} list={w.farmHow.map((x, k) => ({ k, name: x }))} on={deep} set={setDeep} tones={[TONES[0], TONES[2]]} />
      <Card testID="lap" style={{ gap: 2 }}>{stops.map((s, i) => <Row key={i} i={i + 1} tone={deep ? TONES[2] : TONES[0]} title={s.wave ? w.stops[s.wave] : `${w.camps[s.camp!]} (${w.sides[s.side]})`} lines={[]} on={false} />)}</Card>
      <View style={{ flexDirection: 'row' }}><Chip label={w.lapMap} onPress={() => go({ k: 'map', tab: 2, plan: deep ? 2 : 0 })} /></View>
      <Tx size={13} color={c.dim}>{w.advice}</Tx>
    </Section>
  );
}
