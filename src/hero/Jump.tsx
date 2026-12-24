import { useMemo, useRef, type RefObject } from 'react';
import { Platform, View } from 'react-native';
import { useStore } from '../store';
import { Chip, Tx } from '../ui';

const PLACES = ['aims', 'talents', 'situ', 'plan'] as const;
type Place = (typeof PLACES)[number];
type Places = Record<Place, RefObject<any>>;
/** Where each part of the summary is on the page. */
export function usePlaces(): Places { const aims = useRef<any>(null), talents = useRef<any>(null), situ = useRef<any>(null), plan = useRef<any>(null); return useMemo(() => ({ aims, talents, situ, plan }), []); }
/** On top of the summary: the goals are in this tab, and what else is. In the browser each one goes to its part. */
export function Jump({ role, at }: { role: number; at: Places }) {
  const { t } = useStore(), w = t.pl.jump, to = (k: Place) => at[k].current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  return (
    <View testID="in-summary" style={{ gap: 8 }}>
      <Tx>{w.note(role ? t.posName[role] : '')}</Tx>
      {Platform.OS === 'web' ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{PLACES.map((k) => <Chip key={k} label={w[k]} onPress={() => to(k)} />)}</View> : null}
    </View>
  );
}
