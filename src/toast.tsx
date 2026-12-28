import { NEW_LOOK } from './look';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { c, Tx } from './ui';

/** A short message at the bottom of the screen: something was saved, copied or failed. Any part of the app can send one. */
interface Said { id: number; text: string; bad: boolean }
let n = 0, last: Said | null = null; const ears = new Set<(s: Said | null) => void>();
const tell = (s: Said | null) => { last = s; ears.forEach((f) => f(s)); };
export const say = (text: string, bad = false) => tell({ id: ++n, text, bad });
export function Toasts() {
  const [s, set] = useState(last);
  useEffect(() => { ears.add(set); return () => { ears.delete(set); }; }, []);
  useEffect(() => { if (!s) return; const x = setTimeout(() => { if (last?.id === s.id) tell(null); }, s.bad ? 7000 : 4500); return () => clearTimeout(x); }, [s]);
  return (
    <View pointerEvents="box-none" accessibilityLiveRegion={s?.bad ? 'assertive' : 'polite'} style={{ position: 'absolute', left: 12, right: 12, bottom: 72, alignItems: 'center' }}>
      {s ? (
        <Pressable testID={s.bad ? 'toast-bad' : 'toast'} accessibilityRole="alert" onPress={() => tell(null)} style={{ maxWidth: 560, minHeight: 48, justifyContent: 'center', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12, backgroundColor: s.bad ? (NEW_LOOK ? '#6B1420' : '#5A1F17') : NEW_LOOK ? '#D6F8E2' : '#DDF3C0', borderWidth: 1, borderColor: s.bad ? c.bad : c.good }}>
          <Tx bold color={s.bad ? '#FFE3DB' : '#12300F'}>{s.text}</Tx>
        </Pressable>
      ) : null}
    </View>
  );
}
