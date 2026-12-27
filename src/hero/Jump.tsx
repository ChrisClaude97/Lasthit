import { useMemo, useRef, type RefObject } from 'react';
import { Platform, View } from 'react-native';
import { useStore } from '../store';
import { c, Chip, Tx } from '../ui';

const PLACES = ['stand', 'aims', 'aghs', 'neutral', 'talents', 'situ', 'plan', 'base'] as const;
type Place = (typeof PLACES)[number];
type Places = Record<Place, RefObject<any>>;
/** Where each part of the summary is on the page. */
export function usePlaces(): Places { const stand = useRef<any>(null), aims = useRef<any>(null), aghs = useRef<any>(null), neutral = useRef<any>(null), base = useRef<any>(null), talents = useRef<any>(null), situ = useRef<any>(null), plan = useRef<any>(null); return useMemo(() => ({ stand, aims, aghs, neutral, talents, situ, plan, base }), []); }
const go = (to: RefObject<any>) => to.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
/** Buttons to each part of a long page. Only in the browser: the phone app has no way to scroll to one. */
export const Shortcuts = ({ list }: { list: [string, RefObject<any>][] }) => (Platform.OS === 'web' ? <View testID="shortcuts" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map(([k, to]) => <Chip key={k} label={k} onPress={() => go(to)} />)}</View> : null);
/** On top of the summary: the goals are in this tab, and what else is. In the browser each one goes to its part. */
export function Jump({ role, at }: { role: number; at: Places }) {
  const { t } = useStore(), w = t.pl.jump;
  return (
    <View testID="in-summary" style={{ gap: 8 }}>
      <Tx size={14} color={c.dim}>{w.note(role ? t.posName[role] : '')}</Tx>
      <Shortcuts list={PLACES.map((k) => [w[k], at[k]])} />
    </View>
  );
}
