import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait, Role } from '../art';
import { useNav } from '../nav';
import { heroById, useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, Section, Tx } from '../ui';
import { Full, useWide } from '../wide';
import { Icon, Mark, PATHS } from './parts';

const Line = ({ icon, title, text }: { icon: string; title: string; text: string }) => (
  <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}><View style={{ width: 26, alignItems: 'center', paddingTop: 1 }}><Icon d={icon} size={22} color={c.hot} /></View><View style={{ flex: 1, gap: 1 }}><Tx bold>{title}</Tx><Tx size={14} color={c.dim}>{text}</Tx></View></View>
);
/** What a published guide looks like and what can be done with it. It says it is an example, and it has no made-up author, likes or comments. */
export function Example({ hero }: { hero?: Hero }) {
  const { t } = useStore(), w = t.cl.ex, h = hero ?? heroById.get(2)!, pos = 3;
  return (
    <Section title={w.title} note={w.note}>
      <Card testID="example-guide" style={{ gap: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: c.all }}>
        <View style={{ flexDirection: 'row' }}><Mark warn label={w.tag} /></View>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Portrait hero={h} w={112} />
          <View style={{ flex: 1, gap: 2 }}><Tx bold size={17} color={c.dim}>{w.name}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Role of={pos} size={14} /><Tx size={14} color={c.dim}>{`${h.name}, ${t.posName[pos]}`}</Tx></View><Tx size={14} color={c.dim}>{w.by}</Tx></View>
        </View>
        <Line icon={PATHS.heart} title={t.cr.like} text={w.like} /><Line icon={PATHS.bell} title={t.cr.follow} text={w.follow} /><Line icon={PATHS.share} title={t.cr.share} text={w.share} /><Line icon={PATHS.say} title={t.cr.comments} text={w.talk} />
      </Card>
    </Section>
  );
}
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
