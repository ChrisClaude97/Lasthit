import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { MIN } from './config';
import { previous, useStore } from './store';
import type { Spot } from './types';
import { c, Chip, Frame, NoData, num, Tx } from './ui';

/**
 * A schematic square, not Valve's minimap: Radiant bottom left, Dire top right, river between, three lanes.
 * Dots are real ward positions from pro games, grouped into cells.
 */
export type Phase = { v: { n: number; spots: Spot[] }; old: boolean };
export const phasesOf = (spots: Spot[]): Phase[] => [0, 1, 2].map((ph) => { const s = spots.filter((p) => p[0] === ph); return { v: { n: s.reduce((a, r) => a + r[3], 0), spots: s }, old: false }; });
export function WardMap({ phases, label }: { phases: Phase[]; label: string }) {
  const { t, lang, snap } = useStore(), [phase, setPhase] = useState(0);
  const { v: { n, spots }, old } = phases[phase], rows = [...spots].sort((a, b) => b[3] - a[3]);
  const top = rows[0]?.[3] ?? 1;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {t.phases.map((p, i) => <Chip key={p} label={p} old={phases[i].old} on={i === phase} onPress={() => setPhase(i)} />)}
      </View>
      {n < MIN.wards ? <NoData title={t.noData} /> : (
        <Frame old={old ? previous.patch : null} label={`${t.patch} ${previous.patch}: ${t.maybe}`}>
          <View accessibilityRole="image" accessibilityLabel={`${label}, ${t.phases[phase]}`} style={{ aspectRatio: 1, width: '100%', borderRadius: 16, overflow: 'hidden', backgroundColor: c.card }}>
            <Svg width="100%" height="100%" viewBox="0 0 100 100">
              <Path d="M0 0L100 100" stroke={c.int} strokeWidth={7} opacity={0.22} />
              <Path d="M12 88V12H88M12 88L88 12M12 88H88V12" stroke={c.line} strokeWidth={1.6} fill="none" />
              <Rect x={2} y={86} width={12} height={12} rx={3} fill={c.agi} opacity={0.55} />
              <Rect x={86} y={2} width={12} height={12} rx={3} fill={c.str} opacity={0.55} />
              {rows.slice(0, 60).map(([, x, y, k]) => (
                <Circle key={`${x}-${y}`} cx={x} cy={100 - y} r={0.9 + 3.2 * Math.sqrt(k / top)} fill={c.all} opacity={0.35 + 0.6 * (k / top)} />
              ))}
            </Svg>
            <Tx size={13} bold style={{ position: 'absolute', left: '16%', bottom: 6 }}>{t.radiant}</Tx>
            <Tx size={13} bold style={{ position: 'absolute', right: '16%', top: 6 }}>{t.dire}</Tx>
          </View>
          <Tx size={13} color={c.dim}>{`${t.patch} ${old ? previous.patch : snap.patch.id}. ${num(n, lang)} ${t.wards}. ${t.wardNote}`}</Tx>
        </Frame>
      )}
    </View>
  );
}
