import { Fragment } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';
import { c, Tx } from '../ui';
import { CAMPS, MARKS, type Dot, type Mark } from './places';
import type { MapText } from './text';

export type Sign = 'camp' | 'roshan' | 'rune' | 'lotus' | 'tormentor' | 'gate';
/** Runes of every kind share a sign: at the size of a minimap nobody tells four of them apart. */
const SIGN: Record<Mark, Sign> = { roshan: 'roshan', power: 'rune', bounty: 'rune', wisdom: 'rune', lotus: 'lotus', tormentor: 'tormentor', twin: 'gate' };
const ALL: [Sign, Dot][] = [...Object.values(CAMPS.r), ...Object.values(CAMPS.d)].map((d) => ['camp', d] as [Sign, Dot]).concat(MARKS.map(([m, d]) => [SIGN[m], d]));
export const SIGNS: Sign[] = ['camp', 'roshan', 'rune', 'lotus', 'tormentor', 'gate'];
/** One sign, drawn around its place. `r`: half of its size. */
function Glyph({ sign, x, y, r }: { sign: Sign; x: number; y: number; r: number }) {
  const dark = { stroke: '#04161A', strokeWidth: Math.max(1, r / 4.5) } as const, p = (l: [number, number][]) => l.map(([a, b]) => `${x + a * r},${y + b * r}`).join(' ');
  if (sign === 'camp') return <Polygon points={p([[0, -1], [1.05, 0.85], [-1.05, 0.85]])} fill="#F2D58A" {...dark} />;
  if (sign === 'rune') return <Polygon points={p([[0, -1.1], [1, 0], [0, 1.1], [-1, 0]])} fill="#7FD6FF" {...dark} />;
  if (sign === 'roshan') return <><Circle cx={x} cy={y} r={1.35 * r} fill="#E4572E" {...dark} /><Path d={`M${x - 0.6 * r} ${y + 0.6 * r}L${x - 0.3 * r} ${y - 0.7 * r}M${x} ${y + 0.7 * r}V${y - 0.8 * r}M${x + 0.6 * r} ${y + 0.6 * r}L${x + 0.3 * r} ${y - 0.7 * r}`} stroke="#FFF4E0" strokeWidth={r / 3.2} strokeLinecap="round" /></>;
  if (sign === 'lotus') return <Circle cx={x} cy={y} r={r} fill="#F48FB9" {...dark} />;
  if (sign === 'tormentor') return <Polygon points={p([[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]])} fill="#C9A2FF" {...dark} />;
  return <Circle cx={x} cy={y} r={0.8 * r} fill="none" stroke="#B7F2D0" strokeWidth={r / 1.8} />;
}
/** Camps, Roshan, runes and the rest on the minimap, as the game puts its own signs on it. No towers and no heroes: we don't have their exact places. */
export const Signs = ({ x, y, size }: { x: (d: Dot) => number; y: (d: Dot) => number; size: number }) => <>{ALL.map(([sign, d], i) => <Fragment key={i}><Glyph sign={sign} x={x(d)} y={y(d)} r={Math.max(4.5, size * 0.0125)} /></Fragment>)}</>;
/** What each sign is, under the minimap. */
export const SignKey = ({ w }: { w: MapText }) => (
  <View testID="mini-key" style={{ gap: 6 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 }}>{SIGNS.map((k) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Svg width={20} height={20}><Glyph sign={k} x={10} y={10} r={6} /></Svg><Tx size={13}>{w.signs[k]}</Tx></View>)}</View>
    <Tx size={13} color={c.dim}>{w.miniWhat}</Tx>
  </View>
);
