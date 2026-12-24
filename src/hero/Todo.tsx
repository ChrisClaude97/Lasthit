import { View } from 'react-native';
import { useStore } from '../store';
import { c, Card, Head, Section, Tx } from '../ui';

export interface Do { what: string; why: string }
/** Three to five steps in plain words, from the numbers of the same page. It says that the steps are LastHit's reading. */
export function Todo({ list, sample, title, note }: { list: Do[]; sample: string; title?: string; note?: string }) {
  const { t } = useStore(); if (!list.length) return null;
  return (
    <Section title={title ?? t.tc.todo} note={note}>
      <Card testID="todo" style={{ gap: 14, backgroundColor: c.raised }}>
        {list.map((x, i) => (
          <View key={x.what} style={{ flexDirection: 'row', gap: 12 }}>
            <Head size={26} color={c.hot} style={{ width: 22 }}>{`${i + 1}`}</Head>
            <View style={{ flex: 1, gap: 2 }}><Tx bold size={17}>{x.what}</Tx><Tx size={14} color={c.dim}>{x.why}</Tx></View>
          </View>
        ))}
        <Tx size={13} color={c.dim}>{`${t.tc.reading} ${sample}`}</Tx>
      </Card>
    </Section>
  );
}
