import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { Button } from './creators/parts';
import { Bones, Waiting } from './art';
import { useShown } from './nav';
import { useStore } from './store';
import { c, Tx } from './ui';

/** For what reads matchups, items or the patch before. On the website that part arrives a moment after opening. */
export function Whole({ children }: { children: ReactNode }) {
  const { t, full, stuck, needAll } = useStore(), shown = useShown();
  useEffect(() => { if (!full && shown) needAll(); }, [full, shown, needAll]);
  if (full) return children;
  if (stuck) return <View testID="loading-all" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}><Tx bold size={18} style={{ textAlign: 'center' }}>{t.say.loadFail}</Tx><Button label={t.say.reload} onPress={needAll} /></View>;
  return <View testID="loading-all" style={{ flex: 1, padding: 16, gap: 18, overflow: 'hidden', width: '100%', maxWidth: 900 }}><Tx size={18} color={c.dim}>{t.say.loadingAll}</Tx><Waiting style={{ height: 34, width: '52%', borderRadius: 10 }} /><Waiting style={{ height: 150, borderRadius: 18 }} /><Bones n={6} /></View>;
}
