import { createContext, useContext, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewProps } from 'react-native';

export * from './ui-text';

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
export const Section = ({ title, note, stamp, children }: { title: string; note?: string; /** Which patch and how many games the numbers below come from. */ stamp?: ReactNode; children?: ReactNode }) => (
  <View style={{ gap: 10 }}>
    <View style={{ gap: 2 }}>
      <Head size={25}>{title}</Head>
      {note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}
      {stamp}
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
/** Says out loud which button is the chosen one. Browsers call it "pressed", phones "selected". */
export const chosen = (on: boolean) => (Platform.OS === 'web' ? { 'aria-pressed': on } : { 'aria-selected': on }) as { 'aria-selected'?: boolean };
export const Chip = ({ label, on, old, icon, onPress }: { label: string; on?: boolean; old?: boolean; icon?: ReactNode; onPress: () => void }) => (
  <Pressable accessibilityRole="button" {...chosen(!!on)} onPress={onPress}
    style={({ pressed }) => [s.chip, on && { backgroundColor: c.ink, borderColor: c.ink }, old && { borderColor: c.old, borderWidth: 2 }, pressed && { opacity: 0.7 }]}>
    {icon ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginLeft: -3 }}>{icon}<Tx size={15} bold color={on ? c.bg : c.ink}>{label}</Tx></View> : <Tx size={15} bold color={on ? c.bg : c.ink}>{label}</Tx>}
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
export const Fact = ({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) => (
  <View style={s.between}>{icon}<Tx style={{ flex: 1 }}>{label}</Tx><Tx bold>{value}</Tx></View>
);
export const KeyCap = ({ k, size = 34 }: { k: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: 9, backgroundColor: KEYS[k] ?? c.raised, alignItems: 'center', justifyContent: 'center' }}>
    <Head size={0.62 * size} color={KEYS[k] ? '#0A1D20' : c.ink}>{k}</Head>
  </View>
);

export const wrColor = (v: number) => (v >= 0.51 ? c.good : v <= 0.49 ? c.bad : c.ink);

export const s = StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: 16, padding: 16, gap: 12 },
  none: { borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, borderRadius: 16, padding: 16, gap: 4 },
  chip: { minHeight: 44, paddingHorizontal: 15, borderRadius: 22, borderWidth: 1, borderColor: c.line, justifyContent: 'center' },
  input: { minHeight: 52, borderRadius: 26, backgroundColor: c.raised, color: c.ink, paddingHorizontal: 20, fontSize: 17, fontFamily: f.body },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
});
