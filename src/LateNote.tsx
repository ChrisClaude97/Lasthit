import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLate } from './late';
import { useStore } from './store';
import { c, Tx } from './ui';

/** Says that the pictures of this screen are on their way. Only while somebody waits for them, and never for just a blink. It is not a button and nothing under it stops working. */
export default function LateNote() {
  const { t } = useStore(), late = useLate(), [on, setOn] = useState(false);
  useEffect(() => { if (late) { setOn(true); return; } const x = setTimeout(() => setOn(false), 400); return () => clearTimeout(x); }, [late]);
  return on ? <View testID="loading-pictures" role="status" pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 70, alignItems: 'center' }}><View style={{ borderRadius: 16, backgroundColor: c.raised, borderWidth: 1, borderColor: c.line, paddingHorizontal: 14, paddingVertical: 5 }}><Tx size={14} bold>{t.pv.loading}</Tx></View></View> : null;
}
