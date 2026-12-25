import { Pressable, View } from 'react-native';
import { Talent } from './art';
import { useStore } from './store';
import type { Hero } from './types';
import { c, Head, Tx } from './ui';

/** One of the two talents of a level. `on`: the one that is marked. `big` and `sub`: its numbers, when there are any. */
export interface Branch { id: string | number; en: string; name: string; icon?: string; on: boolean; big?: string; sub?: string; press?: () => void }
/** `pair`: both talents in the order of Valve's file, or null for one we can't name. */
export interface Level { level: number; pair: [Branch | null, Branch | null]; foot?: string }
/** In the game the first talent of Valve's file is on the right and the second one on the left. */
export const SIDES = [1, 0] as const;

const MID = 54, LINE = 3;
function Leaf({ hero, x }: { hero: Hero; x: Branch | null }) {
  const box = { flex: 1, borderRadius: 14, borderWidth: 1.5, padding: 10, gap: 5, minHeight: 62 } as const; if (!x) return <View style={[box, { borderColor: 'transparent' }]} />;
  const look = { borderColor: x.on ? c.all : c.line, backgroundColor: x.on ? c.raised : 'transparent' }, inside = (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><Talent hero={hero} t={x} size={30} />{x.big ? <Head size={24} color={x.on ? c.ink : c.dim}>{x.big}</Head> : null}</View>
      <Tx size={14} bold={x.on} color={x.on ? c.ink : c.dim}>{x.name}</Tx>
      {x.sub ? <Tx size={13} color={c.dim}>{x.sub}</Tx> : null}
    </>
  );
  return x.press ? <Pressable testID="talent" accessibilityRole="radio" aria-checked={x.on} onPress={x.press} style={[box, look]}>{inside}</Pressable> : <View testID="talent" style={[box, look]}>{inside}</View>;
}
/** The talent tree as the game draws it: level 25 on top, one talent on each side of the trunk, and a golden branch to the marked one. In the page itself the levels go from 10 to 25, each one with its number first, so whoever listens to it hears them in the order they are taken. */
export function TalentTree({ hero, levels }: { hero: Hero; levels: Level[] }) {
  const { t } = useStore(), rows = [...levels].sort((a, b) => a.level - b.level);
  return (
    <View testID="talent-tree" style={{ gap: 12, flexDirection: 'column-reverse' }}>
      <View aria-hidden style={{ position: 'absolute', left: '50%', marginLeft: -LINE / 2, width: LINE, top: 24, bottom: 24, backgroundColor: c.line }} />
      {rows.map((r) => (
        <View key={r.level} testID={`level-${r.level}`} role="group" accessibilityLabel={`${t.level} ${r.level}`} style={{ gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'stretch' }}>
            <View style={{ position: 'absolute', zIndex: 1, left: '50%', marginLeft: -19, top: 0, bottom: 0, justifyContent: 'center', pointerEvents: 'none' }}><View accessible accessibilityLabel={`${t.level} ${r.level}`} style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 2, borderColor: r.pair.some((x) => x?.on) ? c.all : c.line, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><Head size={20}>{String(r.level)}</Head></View></View>
            <Leaf hero={hero} x={r.pair[SIDES[0]]} />
            <View aria-hidden style={{ width: MID }}>
              {SIDES.map((k, i) => <View key={k} style={{ position: 'absolute', top: '50%', marginTop: -LINE / 2, height: LINE, width: MID / 2, left: i * (MID / 2), backgroundColor: r.pair[k]?.on ? c.all : r.pair[k] ? c.line : 'transparent' }} />)}
            </View>
            <Leaf hero={hero} x={r.pair[SIDES[1]]} />
          </View>
          {r.foot ? <View style={{ alignItems: 'center' }}><Tx size={13} color={c.dim} style={{ textAlign: 'center', backgroundColor: c.card, paddingHorizontal: 6 }}>{r.foot}</Tx></View> : null}
        </View>
      ))}
    </View>
  );
}
