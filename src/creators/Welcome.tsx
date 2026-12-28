import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Card, Section, Tx } from '../ui';
import { Full, useWide } from '../wide';

/** Before anybody is asked for an account: what a creator gets, and how what is published is looked after. `short`: folded, once there are guides to read. */
export function Deal({ short }: { short?: boolean }) {
  const { t } = useStore(), w = t.cl.deal, { go } = useNav(), wide = useWide(), [open, setOpen] = useState(!short);
  if (!open) return <Pressable testID="deal-open" accessibilityRole="button" onPress={() => setOpen(true)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{w.open}</Tx></Pressable>;
  const list = (l: [string, string][]) => l.map(([a, b]) => <View key={a} style={{ gap: 1 }}><Tx bold>{a}</Tx><Tx size={14} color={c.dim}>{b}</Tx></View>);
  return (
    <Full><View testID="deal" style={{ flexDirection: wide ? 'row' : 'column', gap: 24 }}>
      <View style={wide ? { flex: 1 } : null}><Section title={w.gets}><Card style={{ gap: 12 }}>{list(w.getsList)}<Tx size={14} color={c.dim}>{w.money}</Tx></Card></Section></View>
      <View style={wide ? { flex: 1 } : null}><Section title={w.care}><Card style={{ gap: 12 }}>{list(w.careList)}
        <Pressable accessibilityRole="button" onPress={() => go({ k: 'legal', doc: 'rules' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{t.gr.readRules}</Tx></Pressable></Card></Section></View>
    </View></Full>
  );
}
