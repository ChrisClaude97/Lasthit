import { useState, type ReactNode } from 'react';
import { Image, Pressable, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { useStore } from '../store';
import { c, chosen, Tx } from '../ui';
import type { Dot } from './places';
import { maps } from './text';

const PHOTO = require('../../assets/map-photo.webp'), MINI = require('../../assets/map-mini.webp');
export type Pin = { at: Dot; label: string; color: string; say: string };
/** How much closer a chosen spot is shown. */
const CLOSE = 2.6, PIN = 28;
let last = false; // The picture chosen last, for every map of this visit.
/**
 * The real map of the patch, with what is on it. One tap on a pin brings that place closer.
 * `heat`: soft circles, [place, 0 to 1]. `line`: a route. `rings`: circles around a place, like the area of a camp.
 */
export function RealMap({ pins, heat, line, rings, on, pick, label }: { pins: Pin[]; heat?: [Dot, number, string?][]; line?: Dot[]; rings?: Dot[]; on?: number | null; pick?: (i: number | null) => void; label: string }) {
  const { lang } = useStore(), w = maps[lang], [size, setSize] = useState(0), [mini, setMini] = useState(last), at = on != null ? pins[on]?.at : undefined, zoom = at ? CLOSE : 1;
  // The place chosen goes to the middle, as far as the edge of the map lets it.
  const edge = (v: number) => Math.min(0, Math.max(size - size * zoom, size / 2 - (v / 100) * size * zoom)), left = at ? edge(at[0]) : 0, top = at ? edge(at[1]) : 0;
  const x = (d: Dot) => left + (d[0] / 100) * size * zoom, y = (d: Dot) => top + (d[1] / 100) * size * zoom;
  const Pic = ({ name, set }: { name: string; set: boolean }) => <Pressable accessibilityRole="button" {...chosen(mini === set)} onPress={() => { last = set; setMini(set); }} style={{ minHeight: 44, minWidth: 64, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: mini === set ? c.ink : 'transparent' }}><Tx size={14} bold color={mini === set ? c.bg : c.ink}>{name}</Tx></Pressable>;
  return (
    <View style={{ gap: 8 }}>
      <View testID="real-map" accessibilityLabel={label} onLayout={(e) => setSize(e.nativeEvent.layout.width)} style={{ width: '100%', aspectRatio: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: c.card }}>
        {size ? (
          <>
            <Image source={mini ? MINI : PHOTO} resizeMode="stretch" accessibilityIgnoresInvertColors style={{ position: 'absolute', left, top, width: size * zoom, height: size * zoom }} />
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: c.bg, opacity: 0.14 }} />
            <Svg pointerEvents="none" width={size} height={size} style={{ position: 'absolute', left: 0, top: 0 }}>
              {heat?.map(([d, v, col], i) => <Circle key={`h${i}`} cx={x(d)} cy={y(d)} r={(1.4 + 1.5 * v) * (size / 100) * zoom} fill={col ?? c.hot} opacity={0.22 + 0.6 * v} />)}
              {rings?.map((d, i) => <Circle key={`r${i}`} cx={x(d)} cy={y(d)} r={3.6 * (size / 100) * zoom} fill={c.ink} fillOpacity={0.12} stroke={c.ink} strokeWidth={2} strokeDasharray="5 5" />)}
              {line ? <><Polyline points={line.map((d) => `${x(d)},${y(d)}`).join(' ')} fill="none" stroke={c.bg} strokeWidth={7} strokeLinejoin="round" opacity={0.75} /><Polyline points={line.map((d) => `${x(d)},${y(d)}`).join(' ')} fill="none" stroke={c.ink} strokeWidth={3} strokeLinejoin="round" strokeDasharray="7 6" /></> : null}
            </Svg>
            {pins.map((p, i) => ({ p, i })).sort((a, b) => Number(a.i === on) - Number(b.i === on) || b.i - a.i).map(({ p, i }) => (
              <Pressable key={i} testID={`pin-${i}`} accessibilityRole="button" accessibilityLabel={p.say} {...chosen(i === on)} disabled={!pick} onPress={() => pick?.(i === on ? null : i)} hitSlop={8}
                style={{ position: 'absolute', left: x(p.at) - PIN / 2, top: y(p.at) - PIN / 2, width: PIN, height: PIN, borderRadius: PIN / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: p.color, borderWidth: i === on ? 3 : 2, borderColor: i === on ? c.ink : c.bg }}>
                <Tx size={14} bold color={c.bg} style={{ lineHeight: 17 }}>{p.label}</Tx>
              </Pressable>
            ))}
            {at ? null : <><Tag side="r" name={w.sides.r} /><Tag side="d" name={w.sides.d} /></>}
          </>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', borderRadius: 22, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}><Pic name={w.photo} set={false} /><Pic name={w.mini} set /></View>
        {at ? <Pressable accessibilityRole="button" onPress={() => pick?.(null)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{w.out}</Tx></Pressable> : null}
      </View>
    </View>
  );
}
const Tag = ({ side, name }: { side: 'r' | 'd'; name: string }) => (
  <View pointerEvents="none" style={[{ position: 'absolute', backgroundColor: c.bg, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }, side === 'r' ? { left: 8, bottom: 8 } : { right: 8, top: 8 }]}><Tx size={13} bold color={side === 'r' ? c.agi : c.bad}>{name}</Tx></View>
);
/** The number of a pin, in the list under the map. */
export const Badge = ({ label, color }: { label: ReactNode; color: string }) => <View style={{ width: PIN, height: PIN, borderRadius: PIN / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Tx size={14} bold color={c.bg} style={{ lineHeight: 17 }}>{label}</Tx></View>;
