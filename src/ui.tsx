import { createContext, useContext, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type TextProps, type ViewProps } from 'react-native';

import { c, grown, ON_KEY } from './look';
import { useShown } from './nav';
import { useWide } from './wide';

export * from './ui-text';

export { c };
/** On the website each one says what to use until it arrives: letters as narrow as ours, so nothing moves much. */
const or = (name: string, others: string) => (Platform.OS === 'web' ? `${name}, ${others}` : name);
export const f = { body: or('SofiaSans_400Regular', 'system-ui, sans-serif'), bold: or('SofiaSans_700Bold', 'system-ui, sans-serif'), head: or('SofiaSansExtraCondensed_800ExtraBold', '"HelveticaNeue-CondensedBold", "Avenir Next Condensed", "Roboto Condensed", sans-serif-condensed, "Arial Narrow", sans-serif') };
export const KEYS: Record<string, string> = { Q: c.q, W: c.w, E: c.e, R: c.r };

type Tone = { size?: number; color?: string; bold?: boolean };
/** `fixed`: exactly that size, where the place for it is counted (the bar at the bottom of a phone). */
type Say = Tone & { fixed?: boolean };
/** Inside of another text. */
const Within = createContext(false);
/**
 * Two texts side by side in the page's code had nothing between them: who copies the page, reads it aloud or reads its text by machine got
 * "1.000.En esta posición". On the website every text ends with a space of its own, outside of its box: it isn't drawn and moves nothing.
 */
function Apart({ children, ...p }: TextProps) {
  const inside = useContext(Within), plain = typeof children === 'string' || typeof children === 'number', text = <Text {...p}>{plain ? children : <Within.Provider value>{children}</Within.Provider>}</Text>;
  return inside || Platform.OS !== 'web' ? text : <>{text}{' '}</>;
}
export const Tx = ({ size = 16, color = c.ink, bold, fixed, style, ...p }: TextProps & Say) => {
  const n = fixed ? size : grown(size); return <Apart {...p} style={[{ fontFamily: bold ? f.bold : f.body, fontSize: n, lineHeight: Math.round(1.35 * n), color }, style]} />;
};
/**
 * Big letters. Only the names of a page and of its parts are headings, and those say their level: `h={1}` for the page on screen, one and
 * no more, 2 for its parts and 3 for what is inside of one. Without it, it is a number or a word that only looks big.
 */
export function Head({ size = 26, color = c.ink, h, style, ...p }: TextProps & Tone & { h?: 1 | 2 | 3 }) {
  const shown = useShown();
  return <Apart {...(h && (shown || h > 1) ? ({ accessibilityRole: 'header', 'aria-level': h } as object) : null)} {...p} style={[{ fontFamily: f.head, fontSize: size, lineHeight: Math.round(1.08 * size), color }, style]} />;
}
/** The page's title for who listens to the page or jumps by titles, where the screen already says it with something that is not a title. */
export const Unseen = ({ children }: { children: string }) => <View pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', /** Without it, its one pixel showed as a loose dot over the logo. */ opacity: 0 }}><Head h={1} size={1}>{children}</Head></View>;
export const Card = ({ style, ...p }: ViewProps) => <View {...p} style={[s.card, style]} />;
/** Pages of numbers: the ones where the answer goes before any long text. In forms the note is the instruction, and stays on top. */
export const AnswerFirst = createContext(false);
const LONG = 75;
export const Section = ({ title, note, stamp, children }: { title: string; note?: string; /** Which patch and how many games the numbers below come from. */ stamp?: ReactNode; children?: ReactNode }) => {
  const after = useContext(AnswerFirst) && !!note && note.length > LONG && !!children;
  return <View style={{ gap: 10 }}>
    <View style={{ gap: 2 }}>
      <Head h={2} size={25}>{title}</Head>
      {note && !after ? <Tx size={14} color={c.dim}>{note}</Tx> : null}
      {stamp}
    </View>
    {children}
    {after ? <Tx testID="note-after" size={14} color={c.dim}>{note}</Tx> : null}
  </View>;
};
export const NoData = ({ title, why }: { title: string; why?: string }) => (
  <View style={s.none}>
    <Tx bold color={c.dim}>{title}</Tx>
    {why ? <Tx size={14} color={c.dim}>{why}</Tx> : null}
  </View>
);
/** Says out loud which button is the chosen one. Browsers call it "pressed", phones "selected". */
export const chosen = (on: boolean) => (Platform.OS === 'web' ? { 'aria-pressed': on } : { 'aria-selected': on }) as { 'aria-selected'?: boolean };
export const Chip = ({ label, on, icon, onPress }: { label: string; on?: boolean; icon?: ReactNode; onPress: () => void }) => (
  <Pressable accessibilityRole="button" {...chosen(!!on)} onPress={onPress}
    style={({ pressed }) => [s.chip, on && { backgroundColor: c.pick, borderColor: c.pick }, pressed && { opacity: 0.7 }]}>
    {icon ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginLeft: -3 }}>{icon}<Tx size={15} bold color={on ? c.onPick : c.ink}>{label}</Tx></View> : <Tx size={15} bold color={on ? c.onPick : c.ink}>{label}</Tx>}
  </Pressable>
);
/** One line to slide on a phone. With a mouse nobody slides: there it goes on below. */
export const Row = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
/** Share of a whole, 0 to 1. */
export const Bar = ({ v, color, back }: { v: number; color?: string; back?: string }) => {
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: back ?? c.raised }}>
      <View style={{ height: 6, borderRadius: 3, width: `${100 * Math.min(1, Math.max(0, v))}%`, backgroundColor: color ?? c.hot }} />
    </View>
  );
};
export const Fact = ({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) => (
  <View style={s.between}>{icon}<Tx style={{ flex: 1 }}>{label}</Tx><Tx bold>{value}</Tx></View>
);
export const KeyCap = ({ k, size = 34 }: { k: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: 9, backgroundColor: KEYS[k] ?? c.raised, alignItems: 'center', justifyContent: 'center' }}>
    <Head size={0.62 * size} color={KEYS[k] ? ON_KEY : c.ink}>{k}</Head>
  </View>
);

/** Of a win rate, by the number that is on the screen and not by the one behind it: green from 51.0 up, red from 49.0 down. `WrKey` says it next to them. */
export const wrColor = (v: number) => { const x = Math.round(1000 * v); return x >= 510 ? c.good : x <= 490 ? c.bad : c.ink; };

export const s = StyleSheet.create({
  card: { backgroundColor: c.card, borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: c.edge },
  none: { borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, borderRadius: 16, padding: 16, gap: 4 },
  chip: { minHeight: 44, paddingHorizontal: 15, borderRadius: 22, borderWidth: 1, borderColor: c.line, justifyContent: 'center' },
  input: { minHeight: 52, borderRadius: 26, backgroundColor: c.raised, color: c.ink, paddingHorizontal: 20, fontSize: 17, fontFamily: f.body },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
});
