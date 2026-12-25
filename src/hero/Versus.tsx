import { Pressable, View } from 'react-native';
import { Portrait, Role } from '../art';
import { power } from '../pick';
import { heroById, useStore } from '../store';
import type { Variant, When } from '../types';
import { c, Head, num, pct, s, Tx } from '../ui';

export function useWhen() { const { t } = useStore(); return (w: When[0]) => (typeof w === 'number' ? heroById.get(w)?.name ?? '' : t.va.when[w]); }
const What = ({ w }: { w: When[0] }) => (typeof w === 'number' ? <Portrait hero={heroById.get(w)!} w={50} /> : <View style={{ width: 50, alignItems: 'center' }}><Role of={w === 'magic' ? 'Nuker' : w === 'phys' ? 'Carry' : 'Initiator'} size={24} color={c.ink} /></View>);
/** One enemy: how often against it, with its games and the usual share next to it. */
export function Line({ w, open, note }: { w: When; open?: (id: number) => void; /** Whose games these are, when they aren't the ones of the page. */ note?: string }) {
  const { t, lang } = useStore(), name = useWhen()(w[0]), id = w[0];
  const row = <><What w={id} /><View style={{ flex: 1 }}><Tx bold>{name}</Tx><Tx size={13} color={c.dim}>{`${t.va.of(num(w[2], lang), num(w[1], lang))}${note ? `. ${note}` : ''}`}</Tx></View><View style={{ alignItems: 'flex-end' }}><Head size={24}>{pct(w[2] / w[1], lang, 0)}</Head><Tx size={13} color={c.dim}>{t.va.usual(pct(w[3], lang, 0))}</Tx></View></>;
  return typeof id === 'number' && open ? <Pressable testID="against" accessibilityRole="button" onPress={() => open(id)} style={({ pressed }) => [s.line, { minHeight: 50 }, pressed && { opacity: 0.6 }]}>{row}</Pressable> : <View testID="against" style={[s.line, { minHeight: 50 }]}>{row}</View>;
}
export function Against({ x, open, less }: { x: Variant; open: (id: number) => void; less?: boolean }) {
  const { t } = useStore(), up = (x.vs ?? []).filter((w) => power(w) > 0), down = less ? (x.vs ?? []).filter((w) => power(w) < 0) : [];
  return <>{([[t.va.more, up], [t.va.less, down]] as const).map(([label, l]) => (l.length ? <View key={label} style={{ gap: 2 }}><Tx size={14} bold color={c.dim}>{label}</Tx>{l.map((w) => <Line key={w[0]} w={w} open={open} />)}</View> : null))}</>;
}
