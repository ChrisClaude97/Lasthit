import { Pressable, View } from 'react-native';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Card, Tx } from '../ui';

const Read = () => { const { t } = useStore(), { go } = useNav(); return <Pressable accessibilityRole="button" onPress={() => go({ k: 'legal', doc: 'rules' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{t.gr.readRules}</Tx></Pressable>; };
/** The rules, who looks at what is published and how it is reported, before anybody writes a word or makes an account. */
export function Rules() {
  const { t } = useStore(), w = t.cl.guard;
  return (
    <Card testID="rules-first" style={{ gap: 10 }}>
      <Tx bold size={18}>{w.title}</Tx>
      <View style={{ gap: 5 }}>{t.cr.rulesList.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 9 }}><Tx size={14} color={c.dim}>{'\u2022'}</Tx><Tx size={14} style={{ flex: 1 }}>{x}</Tx></View>)}</View>
      {w.how.map(([a, b]) => <View key={a} style={{ gap: 1 }}><Tx size={14} bold>{a}</Tx><Tx size={14} color={c.dim}>{b}</Tx></View>)}
      <Read />
    </Card>
  );
}
/** The same, in one line, beside the button that publishes. */
export function RulesLine() { const { t } = useStore(); return <View testID="rules-line"><Tx size={14} color={c.dim}>{t.cl.guard.line}</Tx><Read /></View>; }
