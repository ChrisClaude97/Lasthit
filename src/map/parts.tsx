import { useSaid } from '../say';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../store';
import type { Lang, Post } from '../types';
import { c, chosen, num, pct, Tx } from '../ui';
import { useWide } from '../wide';
import { NEW_LOOK, ON_MAP } from '../look';
import { apart, LIFE as STAY, near, place, WHOLE, type Dot, type Side } from './places';
import { Badge, type Pin } from './RealMap';
import { maps } from './text';

/** Defensive, river, aggressive. */
export const TONES = NEW_LOOK ? ['#8FB8FF', '#D7B0FF', '#3CCBFF'] : [c.agi, c.int, c.hot];
const LIFE = [STAY.obs, STAY.sen];
export const time = (sec: number) => { const s = Math.abs(Math.round(sec)); return `${sec < 0 ? '−' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const dot = (p: { 0: number; 1: number }): Dot => place(p[0], p[1]);
/** The same in words when it is before the creeps, or when it is under a minute long. */
export const moment = (sec: number, lang: Lang) => (sec < 0 ? maps[lang].before(-sec) : time(sec));
const long = (sec: number, lang: Lang) => (sec < 60 ? maps[lang].short(sec) : time(sec));
/** Words for a place: the camp or landmark beside it and whose side it is on. */
export function where(at: Dot, lang: Lang): string {
  const w = maps[lang], n = near(at);
  return 'mark' in n ? w.marks[n.mark][n.low ? 1 : 0] : 'camp' in n ? `${w.camps[n.camp]} (${w.sides[n.side]})` : `${w.lanes[n.lane]} (${n.side ? w.sides[n.side] : w.river})`;
}
/** The same for a whole list: two spots beside the same place never get the same name. */
export const places = (list: Dot[], lang: Lang): string[] => { const ways = apart(list, (at) => where(at, lang)); return list.map((at, i) => { const w = ways[i]; return `${where(at, lang)}${w === null ? '' : `, ${maps[lang].ways[w]}`}`; }); };
/** One choice out of a few, all in one row when they fit. */
export function Pickers<T extends string | number>({ label, list, on, set, tones }: { label: string; list: { k: T; name: string; icon?: ReactNode }[]; on: T; set: (k: T) => void; tones?: string[] }) {
  const wide = useWide();
  return (
    <View style={{ gap: 6 }} role="group" accessibilityLabel={label}>
      {wide ? <Tx size={14} bold color={c.dim}>{label}</Tx> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: wide ? 8 : 6 }}>
        {list.map((x, i) => (
          <Pressable key={x.k} accessibilityRole="button" {...chosen(on === x.k)} onPress={() => set(x.k)} style={({ pressed }) => ({ minHeight: 44, minWidth: 48, justifyContent: 'center', paddingHorizontal: wide ? 14 : 11, borderRadius: 22, borderWidth: 1, borderColor: on === x.k ? tones?.[i] ?? c.pick : c.line, backgroundColor: on === x.k ? tones?.[i] ?? c.pick : 'transparent', flexDirection: 'row', alignItems: 'center', gap: 8, opacity: pressed ? 0.7 : 1 })}>
            {x.icon}<Tx size={wide ? 15 : 14} bold color={on === x.k ? (tones?.[i] ? ON_MAP.dark : c.onPick) : c.ink}>{x.name}</Tx>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
export const Sides = ({ on, set }: { on: Side; set: (s: Side) => void }) => { const { lang } = useStore(), w = maps[lang]; return <View style={{ gap: 4, flexShrink: 1 }}><Pickers label={w.you} list={[{ k: 'r' as const, name: w.sides.r }, { k: 'd' as const, name: w.sides.d }]} on={on} set={set} /><Tx testID="sides-note" size={13} color={c.dim}>{w.sidesNote}</Tx></View>; };
/** Two choices in one row on a phone, one under the other on a computer. */
export const Both = ({ children }: { children: ReactNode }) => { const wide = useWide(); return <View style={wide ? { gap: 18 } : { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between' }}>{children}</View>; };
/** Map on the left and words on the right on a computer; one under the other on a phone. */
export function Split({ top, map, under, children }: { top: ReactNode; map: ReactNode; /** Goes below the map on a computer, and last on a phone. */ under?: ReactNode; children: ReactNode }) {
  const wide = useWide();
  if (!wide) return <View style={{ gap: 18 }}><View style={{ gap: 10 }}>{top}{map}</View>{children}{under}</View>;
  return <View style={{ flexDirection: 'row', gap: 32, alignItems: 'flex-start' }}><View style={{ flex: 1, maxWidth: 720, gap: 24 }}>{map}{under}</View><View style={{ flex: 1, gap: 18, maxWidth: 720 }}>{top}{children}</View></View>;
}
/** A row of the list: the same number as on the map, its place and what is known of it. */
export function Row({ i, tone, title, lines, on, press, box }: { box?: boolean; i: number | string; tone: string; title: string; lines: string[]; on?: boolean; press?: () => void }) {
  const { t } = useStore(), said = useSaid(typeof i === 'number' ? t.pl.name.spot(i, title) : title);
  return (
    <Pressable accessibilityRole="button" {...said.button} disabled={!press} {...chosen(!!on)} onPress={press} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, paddingVertical: 8, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: 12, minHeight: 44, backgroundColor: on ? c.raised : 'transparent', opacity: pressed ? 0.75 : 1 })}>
      <Badge label={i} color={tone} box={box} /><View style={{ flex: 1, gap: 1 }}><Tx bold>{title}</Tx><View {...said.lines} style={{ gap: 1 }}>{lines.map((l) => <Tx key={l} size={14} color={c.dim}>{l}</Tx>)}</View></View>
    </Pressable>
  );
}
/** How many of the spots shown keep more than half of their wards until the last second of their life. */
export const full = (l: Post[], kind: number) => l.filter((p) => p[4] !== null && p[4] >= LIFE[kind] - WHOLE).length;
export const lifeOf = (kind: number) => time(LIFE[kind]);
/** What a spot's own numbers say of how long it stays up. */
export function stays(p: Post, kind: number, lang: Lang): string[] {
  const w = maps[lang], life = time(LIFE[kind]), broken = p[4] !== null && p[4] < LIFE[kind] - WHOLE; if (p[4] === null) return [];
  if (p[5]) return [`${w.kept(pct(p[6]! / p[5], lang, 0), num(p[6]!, lang), num(p[5], lang), life)}${broken ? ` ${w.falls(long(p[4], lang))}.` : ''}`];
  return [broken ? w.falls(long(p[4], lang)) : w.whole(life)];
}
/** Shares as whole numbers that add up to 100: what is left over by rounding goes to the ones that lost most. */
export function hundred(v: number[]): number[] {
  const all = v.reduce((a, b) => a + b, 0), x = v.map((n) => (100 * n) / all), out = x.map(Math.floor), left = 100 - out.reduce((a, b) => a + b, 0);
  x.map((n, i) => [n - out[i], i] as const).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => { out[i]++; }); return out;
}
export const pinsOf = (l: Post[], tone: string, lang: Lang, box = false): Pin[] => { const names = places(l.map(dot), lang); return l.map((p, i) => ({ box, at: dot(p), label: String(i + 1), color: tone, say: `${i + 1}. ${names[i]}` })); };
