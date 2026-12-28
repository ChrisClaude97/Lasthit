import { ON_MAP } from '../look';
import { Fragment, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useStore } from '../store';
import { c, chosen, Tx } from '../ui';
import { pinsAt, type Dot } from './places';
import { SignKey, Signs } from './Marks';
import { maps } from './text';
import { useWide } from '../wide';

const PHOTO = require('../../assets/map-photo.webp'), MINI = require('../../assets/map-mini.webp');
export type Pin = { at: Dot; label: string; color: string; say: string; /** A sentry: a square with round corners, so it is never taken for an observer. */ box?: boolean };
/** How much closer a spot is shown, only when the person asks for it. */
const CLOSE = 2.6, PIN = 28, BIG = 40;
let last = false; // The picture chosen last, for every map of this visit.
/** Pictures of the map that already arrived. The small one comes first and stands under the photo while it loads. */
const here = new Set<unknown>();
/** Brings the small picture before the map is opened, so the pins never stand on an empty box. */
export const warmMap = () => { if (Platform.OS === 'web' && typeof window !== 'undefined' && !here.has(MINI)) { const uri = typeof MINI === 'string' ? MINI : (MINI as { uri?: string })?.uri ?? Image.resolveAssetSource?.(MINI)?.uri; if (uri) new window.Image().src = uri; } };
/**
 * The real map of the patch, with what is on it. It is always whole, and never taller than the window: a tap on a pin or on its row makes that pin
 * bigger, and only the button under the map brings the place closer.
 * `heat`: soft circles, [place, 0 to 1]. `line`: a route. `rings`: circles around a place, like the area of a camp.
 */
export function RealMap({ pins, heat, line, rings, on, pick, label, tag }: { /** What kind of ward it shows, with its picture, over the map. */ tag?: ReactNode; pins: Pin[]; heat?: [Dot, number, string?][]; line?: Dot[]; rings?: Dot[]; on?: number | null; pick?: (i: number | null) => void; label: string }) {
  const { lang } = useStore(), w = maps[lang], [size, setSize] = useState(0), [mini, setMini] = useState(last), [near, setNear] = useState(false), at = on != null ? pins[on]?.at : undefined, zoom = at && near ? CLOSE : 1;
  const [, came] = useState(0), [lost, setLost] = useState(false), [round, setRound] = useState(0), photo = mini ? MINI : PHOTO, seen = here.has(MINI) || here.has(PHOTO), arrive = (x: unknown) => () => { here.add(x); setLost(false); came((n) => n + 1); };
  const wide = useWide(), { height } = useWindowDimensions(), box = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => { if (on == null) setNear(false); else if (Platform.OS === 'web') (box.current as unknown as HTMLElement)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [on]);
  // The place chosen goes to the middle, as far as the edge of the map lets it.
  const edge = (v: number) => Math.min(0, Math.max(size - size * zoom, size / 2 - (v / 100) * size * zoom)), left = at && near ? edge(at[0]) : 0, top = at && near ? edge(at[1]) : 0;
  const x = (d: Dot) => left + (d[0] / 100) * size * zoom, y = (d: Dot) => top + (d[1] / 100) * size * zoom;
  const dOf = (i: number) => (i === on ? BIG : PIN), spots = pinsAt(pins.map((p, i) => ({ x: x(p.at), y: y(p.at), d: dOf(i) })), size);
  const pic = (name: string, set: boolean) => <Pressable key={name} accessibilityRole="button" {...chosen(mini === set)} onPress={() => { last = set; setMini(set); }} style={{ minHeight: 44, minWidth: 64, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: mini === set ? c.pick : 'transparent' }}><Tx size={14} bold color={mini === set ? c.onPick : c.ink}>{name}</Tx></Pressable>;
  return (
    <View ref={box} style={{ gap: 8, width: '100%', maxWidth: Math.max(320, height - (wide ? 210 : 150)), alignSelf: wide ? 'flex-start' : 'center', scrollMarginVertical: 12 } as object}>
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 12, rowGap: 6, flexWrap: 'wrap' }}>
        {tag ? <View testID="map-tag" style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>{tag}</View> : null}
        <Tx size={14} bold color={c.dim}>{w.look}</Tx>
        <View testID="map-look" style={{ flexDirection: 'row', borderRadius: 22, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>{pic(w.photo, false)}{pic(w.mini, true)}</View>
        <Key side="r" name={w.sides.r} where={w.corner.r} /><Key side="d" name={w.sides.d} where={w.corner.d} />
      </View>
      <View testID="real-map" accessibilityLabel={label} onLayout={(e) => setSize(e.nativeEvent.layout.width)} style={{ width: '100%', aspectRatio: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: c.card }}>
        {size ? (
          <>
            {[MINI, photo].filter((x, i, l) => l.indexOf(x) === i).map((x) => <Image key={`${x === MINI}${round}`} testID={x === MINI ? 'map-mini' : 'map-photo'} source={x} resizeMode="stretch" accessibilityIgnoresInvertColors onLoad={arrive(x)} onError={() => setLost(true)} style={{ position: 'absolute', left, top, width: size * zoom, height: size * zoom }} />)}
            {seen ? null : <View testID="map-wait" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 }}>{lost ? <><Tx bold style={{ textAlign: 'center' }}>{w.lost}</Tx><Pressable accessibilityRole="button" onPress={() => { setLost(false); setRound(round + 1); }} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{w.again}</Tx></Pressable></> : <><ActivityIndicator color={c.hot} /><Tx color={c.dim}>{w.loading}</Tx></>}</View>}
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: ON_MAP.dark, opacity: 0.14 }} />
            {seen || lost ? <>
            <Svg pointerEvents="none" width={size} height={size} style={{ position: 'absolute', left: 0, top: 0 }}>
              {mini ? <Signs x={x} y={y} size={size * zoom} /> : null}
              {heat?.map(([d, v, col], i) => <Circle key={`h${i}`} cx={x(d)} cy={y(d)} r={(1.4 + 1.5 * v) * (size / 100) * zoom} fill={col ?? ON_MAP.heat} opacity={0.22 + 0.6 * v} />)}
              {rings?.map((d, i) => <Circle key={`r${i}`} cx={x(d)} cy={y(d)} r={3.6 * (size / 100) * zoom} fill={c.ink} fillOpacity={0.12} stroke={c.ink} strokeWidth={2} strokeDasharray="5 5" />)}
              {line ? <><Polyline points={line.map((d) => `${x(d)},${y(d)}`).join(' ')} fill="none" stroke={ON_MAP.dark} strokeWidth={7} strokeLinejoin="round" opacity={0.75} /><Polyline points={line.map((d) => `${x(d)},${y(d)}`).join(' ')} fill="none" stroke={c.ink} strokeWidth={3} strokeLinejoin="round" strokeDasharray="7 6" /></> : null}
              {/* A pin that had to move so it doesn't cover another one keeps a line to its real place. */}
              {pins.map((p, i) => { const q = spots[i]; return q?.far ? <Fragment key={`t${i}`}><Line x1={q.left + dOf(i) / 2} y1={q.top + dOf(i) / 2} x2={x(p.at)} y2={y(p.at)} stroke={c.ink} strokeWidth={2} /><Circle cx={x(p.at)} cy={y(p.at)} r={4} fill={p.color} stroke={c.ink} strokeWidth={1.5} /></Fragment> : null; })}
            </Svg>
            {pins.map((p, i) => ({ p, i })).sort((a, b) => Number(a.i === on) - Number(b.i === on) || b.i - a.i).map(({ p, i }) => { const d = dOf(i), spot = spots[i]; return !spot ? null : (
              <Pressable key={i} testID={`pin-${i}`} accessibilityRole="button" accessibilityLabel={p.say} {...chosen(i === on)} disabled={!pick} onPress={() => pick?.(i === on ? null : i)} hitSlop={8}
                style={{ position: 'absolute', left: spot.left, top: spot.top, width: d, height: d, borderRadius: p.box ? 7 : d / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: p.color, borderWidth: i === on ? 4 : 2, borderColor: i === on ? ON_MAP.ink : ON_MAP.dark }}>
                <Tx size={i === on ? 18 : 14} bold color={ON_MAP.dark} style={{ lineHeight: i === on ? 22 : 17 }}>{p.label}</Tx>
              </Pressable>); })}
            </> : null}
          </>
        ) : null}
      </View>
      {mini ? <SignKey w={w} /> : null}
      {at ? <Pressable testID="zoom" accessibilityRole="button" onPress={() => setNear(!near)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{near ? w.out : w.near(pins[on!].label)}</Tx></Pressable> : null}
    </View>
  );
}
/** Which corner belongs to each side, in words, next to the controls. Nothing but pins stands on the map itself: a name there covers the ones below it. */
const Key = ({ side, name, where }: { side: 'r' | 'd'; name: string; where: string }) => <View testID={`side-${side}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: side === 'r' ? ON_MAP.radiant : ON_MAP.dire }} /><Tx size={13}><Tx size={13} bold>{name}</Tx>{`, ${where}`}</Tx></View>;
/** The number of a pin, in the list under the map. */
export const Badge = ({ label, color, box }: { label: ReactNode; color: string; box?: boolean }) => <View style={{ width: PIN, height: PIN, borderRadius: box ? 7 : PIN / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}><Tx size={14} bold color={ON_MAP.dark} style={{ lineHeight: 17 }}>{label}</Tx></View>;
