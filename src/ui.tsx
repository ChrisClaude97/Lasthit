import { createContext, useContext, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewProps } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import type { Hero, Lang } from './types';

export const c = {
  bg: '#082226', card: '#0F3238', raised: '#17434A', line: '#235159', ink: '#F0F4EC', dim: '#A3BDB9',
  hot: '#FF6B4A', good: '#B4DC72', bad: '#FF9A85', str: '#E2674B', agi: '#7DBE6B', int: '#5BA7E0', all: '#D9B45B', old: '#C9B3FF', oldBack: '#17193A', oldCard: '#262550',
};
export const f = { body: 'SofiaSans_400Regular', bold: 'SofiaSans_700Bold', head: 'SofiaSansExtraCondensed_800ExtraBold' };
export const KEYS: Record<string, string> = { Q: '#8FD0DA', W: '#B4DC72', E: '#E9C46A', R: '#FF8A6E' };

type Tone = { size?: number; color?: string; bold?: boolean };
export const Tx = ({ size = 16, color = c.ink, bold, style, ...p }: TextProps & Tone) => (
  <Text {...p} style={[{ fontFamily: bold ? f.bold : f.body, fontSize: size, lineHeight: Math.round(1.35 * size), color }, style]} />
);
export const Head = ({ size = 26, color = c.ink, style, ...p }: TextProps & Tone) => (
  <Text accessibilityRole="header" {...p} style={[{ fontFamily: f.head, fontSize: size, lineHeight: Math.round(1.08 * size), color }, style]} />
);
/** The older patch's name, when the numbers inside come from it. */
export const OldPatch = createContext<string | null>(null);
export const Card = ({ style, ...p }: ViewProps) => {
  const old = useContext(OldPatch);
  return <View {...p} style={[s.card, style, old ? { backgroundColor: c.oldCard } : null]} />;
};
export const Tag = ({ label }: { label: string }) => (
  <View style={{ alignSelf: 'flex-start', borderRadius: 7, paddingHorizontal: 9, paddingVertical: 2, backgroundColor: c.old }}><Tx size={14} bold color="#1B1238">{label}</Tx></View>
);
/** Puts numbers from the older patch in their own purple frame with its name on top. Current numbers pass straight through. */
export const Frame = ({ old, label, children }: { old: string | null; label: string; children: ReactNode }) => (old ? (
  <OldPatch.Provider value={old}>
    <View testID="old-patch" accessibilityLabel={label} style={{ borderWidth: 1.5, borderColor: c.old, backgroundColor: c.oldBack, borderRadius: 18, padding: 11, gap: 10 }}><Tag label={label} />{children}</View>
  </OldPatch.Provider>
) : <>{children}</>);
export const Section = ({ title, note, children }: { title: string; note?: string; children?: ReactNode }) => (
  <View style={{ gap: 10 }}>
    <View style={{ gap: 2 }}>
      <Head size={25}>{title}</Head>
      {note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}
    </View>
    {children}
  </View>
);
export const NoData = ({ title, why }: { title: string; why?: string }) => (
  <View style={s.none}>
    <Tx bold color={c.dim}>{title}</Tx>
    {why ? <Tx size={14} color={c.dim}>{why}</Tx> : null}
  </View>
);
/** `old`: tapping it shows numbers from the older patch. */
export const Chip = ({ label, on, old, onPress }: { label: string; on?: boolean; old?: boolean; onPress: () => void }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress}
    style={({ pressed }) => [s.chip, on && { backgroundColor: c.ink, borderColor: c.ink }, old && { borderColor: c.old, borderWidth: 2 }, pressed && { opacity: 0.7 }]}>
    <Tx size={15} bold color={on ? c.bg : c.ink}>{label}</Tx>
  </Pressable>
);
export const Row = ({ children }: { children: ReactNode }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
    style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>{children}</ScrollView>
);
/** Share of a whole, 0 to 1. */
export const Bar = ({ v, color, back }: { v: number; color?: string; back?: string }) => {
  const old = useContext(OldPatch);
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: old ? '#3A3870' : back ?? c.raised }}>
      <View style={{ height: 6, borderRadius: 3, width: `${100 * Math.min(1, Math.max(0, v))}%`, backgroundColor: color ?? (old ? c.old : c.hot) }} />
    </View>
  );
};
export const Fact = ({ label, value }: { label: string; value: string }) => (
  <View style={s.between}><Tx style={{ flex: 1 }}>{label}</Tx><Tx bold>{value}</Tx></View>
);
export const KeyCap = ({ k, size = 34 }: { k: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: 9, backgroundColor: KEYS[k] ?? c.raised, alignItems: 'center', justifyContent: 'center' }}>
    <Head size={0.62 * size} color={KEYS[k] ? '#0A1D20' : c.ink}>{k}</Head>
  </View>
);

const shape = {
  str: 'M24 2 44 12V31L24 46 4 31V12Z', agi: 'M24 1 46 24 24 47 2 24Z', int: 'M24 2A22 22 0 1 1 23.9 2Z', all: 'M15 3H33L45 15V33L33 45H15L3 33V15Z',
};
const shade = { str: 'M24 2 44 12V31L24 46Z', agi: 'M24 1 46 24 24 47Z', int: 'M24 2A22 22 0 0 1 24 46Z', all: 'M24 3H33L45 15V33L33 45H24Z' };
/** Our own badge: shape and color say the attribute. No Valve artwork is used. */
export const Emblem = ({ hero, size = 48 }: { hero: Hero; size?: number }) => {
  const w = hero.name.replace(/[^A-Za-z -]/g, '').split(/[ -]+/).filter((x) => x && x !== 'of' && x !== 'the');
  const mark = w.length > 1 ? w[0][0] + w[1][0] : hero.name.slice(0, 2);
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" accessibilityLabel={hero.name}>
      <Path d={shape[hero.attr]} fill={c[hero.attr]} />
      <Path d={shade[hero.attr]} fill="#000" opacity={0.16} />
      <SvgText x={24} y={31} fontSize={20} fontFamily={f.head} fontWeight="800" fill="#0A1D20" textAnchor="middle">{mark.toUpperCase()}</SvgText>
    </Svg>
  );
};

export const pct = (v: number, lang: Lang, d = 1) => { const n = (100 * v).toFixed(d); return lang === 'es' ? `${n.replace('.', ',')} %` : `${n}%`; };
export const dec = (v: number, lang: Lang, d = 1) => { const n = String(Number(v.toFixed(d))); return lang === 'es' ? n.replace('.', ',') : n; };
export const pts = (v: number, lang: Lang) => {
  const n = Math.round(1000 * v) / 10, text = Math.abs(n).toFixed(1).replace('.', lang === 'es' ? ',' : '.');
  return (n > 0 ? '+' : n < 0 ? '\u2212' : '') + text;
};
export const num = (v: number, lang: Lang) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, lang === 'es' ? '.' : ',');
export const gap = (v: number, lang: Lang) => (v > 0 ? '+' : v < 0 ? '\u2212' : '') + num(Math.abs(v), lang);
export const clock = (sec: number) => String(Math.max(0, Math.round(sec / 60)));
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const day = (sec: number, lang: Lang) => {
  const d = new Date(1000 * sec);
  return lang === 'es' ? `${d.getDate()} ${MES[d.getMonth()]} ${d.getFullYear()}` : `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
};
/** Day and time on this phone's clock. */
export const moment = (sec: number, lang: Lang) => { const d = new Date(1000 * sec); return `${day(sec, lang)}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const wrColor = (v: number) => (v >= 0.51 ? c.good : v <= 0.49 ? c.bad : c.ink);
export const fold = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

export const s = StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: 16, padding: 16, gap: 12 },
  none: { borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, borderRadius: 16, padding: 16, gap: 4 },
  chip: { minHeight: 44, paddingHorizontal: 15, borderRadius: 22, borderWidth: 1, borderColor: c.line, justifyContent: 'center' },
  input: { minHeight: 52, borderRadius: 26, backgroundColor: c.raised, color: c.ink, paddingHorizontal: 20, fontSize: 17, fontFamily: f.body },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
});
