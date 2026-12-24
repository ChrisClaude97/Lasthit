import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Button } from './creators/parts';
import { Bones, Waiting } from './art';
import { useNav, useShown } from './nav';
import { useStore } from './store';
import { c, Head, Tx } from './ui';
import { useWide } from './wide';

/** For what reads matchups, items or the patch before. On the website that part arrives a moment after opening. Meanwhile there is always a way back and, if it takes long, a way to ask again. `title`: a page on top of a section, with its arrow. */
export function Whole({ title, children }: { title?: string; children: ReactNode }) {
  const { t, full, stuck, needAll } = useStore(), shown = useShown(), { back } = useNav(), wide = useWide(), [slow, setSlow] = useState(false);
  useEffect(() => { if (!full && shown) needAll(); }, [full, shown, needAll]);
  useEffect(() => { if (full || !shown) return; const x = setTimeout(() => setSlow(true), 9000); return () => clearTimeout(x); }, [full, shown]);
  if (full) return children;
  const top = title ? (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingHorizontal: 8, minHeight: 62, borderBottomWidth: 1, borderBottomColor: c.line }}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={back} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}><Tx size={34} style={{ lineHeight: 38 }}>‹</Tx></Pressable>
      <Head h={1} size={26} numberOfLines={1} style={{ flex: 1 }}>{title}</Head>
    </View>
  ) : null;
  if (stuck) return <View testID="loading-all" style={{ flex: 1 }}>{top}<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}><Tx bold size={18} style={{ textAlign: 'center' }}>{t.say.loadFail}</Tx><Button label={t.say.reload} onPress={needAll} /></View></View>;
  return (
    <View testID="loading-all" style={{ flex: 1 }}>{top}
      <View style={{ flex: 1, padding: 16, gap: 18, overflow: 'hidden', width: '100%', maxWidth: 900 }}>
        <Tx size={18} color={c.dim}>{t.say.loadingAll}</Tx>
        {slow ? <View testID="slow" style={{ gap: 10 }}><Tx>{wide ? t.cl.slowWide : t.cl.slow}</Tx>{Platform.OS === 'web' ? <Button tone="plain" label={t.cl.again} onPress={() => location.reload()} /> : null}</View> : null}
        <Waiting style={{ height: 34, width: '52%', borderRadius: 10 }} /><Waiting style={{ height: 150, borderRadius: 18 }} /><Bones n={6} />
      </View>
    </View>
  );
}
