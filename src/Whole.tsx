import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from './creators/parts';
import { useShown } from './nav';
import { useStore } from './store';
import { c, Tx } from './ui';

/** For what reads matchups, items or the patch before. On the website that part arrives a moment after opening. */
export function Whole({ children }: { children: ReactNode }) {
  const { t, full, stuck, needAll } = useStore(), shown = useShown();
  useEffect(() => { if (!full && shown) needAll(); }, [full, shown, needAll]);
  if (full) return children;
  return <View testID="loading-all" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>{stuck ? <><Tx bold size={18} style={{ textAlign: 'center' }}>{t.say.loadFail}</Tx><Button label={t.say.reload} onPress={needAll} /></> : <Tx size={18} color={c.dim}>{t.say.loadingAll}</Tx>}</View>;
}
