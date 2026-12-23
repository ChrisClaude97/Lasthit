import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, Card, day, Head, num, Section, Tx } from '../ui';
import { useLoad, useServer, type Guide } from './api';
import { linksKey, readLinks } from './draft';
import { Button, Status } from './parts';

export type Stats = Record<'views' | 'likes' | 'clicks' | 'follows' | 'views7' | 'likes7' | 'clicks7' | 'follows7', number>;
export function StatsOf({ s }: { s: Stats }) {
  const { t, lang } = useStore();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {(['views', 'likes', 'clicks', 'follows'] as const).map((k) => <View key={k} testID={`stat-${k}`} style={{ width: '46%' }}><Tx size={13} color={c.dim}>{(s[k] === 1 ? t.cr.stat1 : t.cr.stats)[k]}</Tx><Head size={26} accessibilityRole="none">{num(s[k], lang)}</Head><Tx size={13} color={c.dim}>{t.cr.last7(num(s[`${k}7`], lang))}</Tx></View>)}
    </View>
  );
}
/** What only the author sees on their own guide: the video links they left ready, and how the guide is doing. */
export default function Own({ g }: { g: Guide }) {
  const { t, lang } = useStore(), { me } = useServer(), { go } = useNav(), { data, error, load } = useLoad<{ list: { id: number; stats: Stats }[] }>('/api/mine'), [links, setLinks] = useState(0);
  useEffect(() => { AsyncStorage.getItem(linksKey(me?.name, g.id)).then((x) => setLinks(g.videos.length ? 0 : readLinks(x).length), () => setLinks(0)); }, [me?.name, g.id, g.videos.length]);
  const mine = data?.list.find((x) => x.id === g.id);
  return (
    <>
      {links ? (
        <Card testID="links-ready" style={{ gap: 8 }}>
          <Tx bold>{t.say.prepared(links)}</Tx><Tx size={15}>{me?.linksFrom ? t.say.preparedFrom(day(me.linksFrom, lang)) : t.say.preparedNow}</Tx>
          {me?.linksFrom ? null : <Button label={t.say.preparedGo} onPress={() => go({ k: 'write', id: g.id })} />}
        </Card>
      ) : null}
      <Section title={t.say.howItGoes} note={t.cr.statsNote}>{mine ? <Card testID="own-stats"><StatsOf s={mine.stats} /></Card> : data ? null : <Status error={error} retry={load} />}</Section>
    </>
  );
}
