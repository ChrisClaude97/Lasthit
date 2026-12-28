import { NEW_LOOK } from '../look';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { CONNECTED } from '../creators/api';
import { Button, Page } from '../creators/parts';
import { lines, type Kind, type Line } from '../news';
import { heroById, useStore } from '../store';
import { c, Card, day, moment, Section, Tx } from '../ui';

const TONE: Record<Kind, string> = NEW_LOOK ? { patch: c.hot, data: c.dim, app: c.hot } : { patch: c.old, data: c.good, app: c.hot };
export default function News() {
  const { t, lang, status, named } = useStore(), [all, setAll] = useState(false), list = useMemo(() => lines(status.log, t, lang, CONNECTED, (id) => heroById.get(id)?.name ?? '', undefined, named), [status, t, lang, named]);
  const days = useMemo(() => { const by = new Map<string, Line[]>(); for (const x of all ? list : list.slice(0, 20)) by.set(day(x.at, lang), [...(by.get(day(x.at, lang)) ?? []), x]); return [...by]; }, [list, all, lang]);
  return (
    <Page wide="read" title={t.gr.news}>
      <Tx color={c.dim}>{`${t.gr.newsNote} ${t.cs.news.moves}`}</Tx>
      {days.map(([d, rows]) => (
        <Section key={d} title={d}>
          <Card style={{ gap: 14 }}>
            {rows.map((x, i) => (
              <View key={i} testID="news-line" style={{ gap: 3 }}>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: TONE[x.kind] }} /><Tx size={14} bold color={TONE[x.kind]}>{t.gr.newsTag[x.kind]}</Tx>{x.whole ? null : <Tx size={14} color={c.dim}>{moment(x.at, lang).split(', ').pop()}</Tx>}</View>
                <Tx>{`${x.text}.`}</Tx>{x.note ? <Tx testID="news-why" size={14} color={c.dim}>{x.note}</Tx> : null}
              </View>
            ))}
          </Card>
        </Section>
      ))}
      {!all && list.length > 20 ? <Button tone="plain" label={t.gr.newsAll} onPress={() => setAll(true)} /> : null}
    </Page>
  );
}
