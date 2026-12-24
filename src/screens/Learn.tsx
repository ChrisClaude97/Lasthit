import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait } from '../art';
import { Button, Page } from '../creators/parts';
import { cardOfDay, CARDS, TOPICS, type Topic } from '../learn';
import { useNav } from '../nav';
import { heroById, heroes, items, useStore } from '../store';
import { c, Card, Chip, Head, Row, Tx } from '../ui';
import MapScreen, { type MapView } from './MapScreen';
import { OldTimes } from '../panel/Game';

const TONE: Record<Topic, string> = { lane: c.agi, map: c.int, fight: c.str, data: c.all };
/** One idea, big enough to read at arm's length. */
export default function Learn({ card }: { card?: string }) {
  const { t, lang, snap, fav } = useStore(), { go } = useNav(), g = t.gr, [topic, setTopic] = useState<Topic | null>(null), [at, setAt] = useState(() => Math.max(0, CARDS.findIndex((x) => x.id === card)));
  const list = useMemo(() => CARDS.filter((x) => !topic || x.topic === topic), [topic]), i = Math.min(at, list.length - 1), x = list[i];
  const real = useMemo(() => x.example?.({ snap, heroes, items, fav, lang, pos: t.posName }) ?? null, [x, snap, fav, lang, t]), hero = real?.hero ? heroById.get(real.hero) : null;
  const step = (d: number) => setAt((i + d + list.length) % list.length);
  return (
    <Page wide="read" title={g.learn}>
      <Row><Chip label={t.all} on={!topic} onPress={() => { setTopic(null); setAt(0); }} />{TOPICS.map((k) => <Chip key={k} label={g.topics[k]} on={topic === k} onPress={() => { setTopic(k); setAt(0); }} />)}</Row>
      {x.timed ? <OldTimes /> : null}
      <View testID={`card-${x.id}`} style={{ minHeight: 400, borderRadius: 24, backgroundColor: c.raised, padding: 22, gap: 14, borderTopWidth: 6, borderTopColor: TONE[x.topic] }}>
        <Tx size={14} bold color={TONE[x.topic]}>{`${g.topics[x.topic]}. ${g.cardN(i + 1, list.length)}`}</Tx>
        <Head size={40}>{x[lang][0]}</Head><Tx size={20}>{x[lang][1]}</Tx>
        {real ? (
          <View style={{ marginTop: 'auto', flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: c.line, paddingTop: 14 }}>
            {hero ? <Portrait hero={hero} w={64} /> : null}<View style={{ flex: 1, gap: 2 }}><Tx size={14} bold color={c.dim}>{g.real}</Tx><Tx testID="real">{real.text}</Tx></View>
          </View>
        ) : null}
        {x.open ? <Button tone="plain" label={x.open === 'panel' ? t.pn.go : g.openMap} onPress={() => go({ k: x.open! })} /> : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Button tone="plain" label={g.prev} onPress={() => step(-1)} /></View><View style={{ flex: 1 }}><Button label={g.next} onPress={() => step(1)} /></View></View>
      <Tx size={14} color={c.dim}>{g.learnFrom}</Tx>
    </Page>
  );
}
/** Today's card on the home screen. */
export function LearnCard() {
  const { t, lang } = useStore(), { go } = useNav(), x = cardOfDay(Date.now());
  return (
    <Pressable testID="learn-card" accessibilityRole="button" onPress={() => go({ k: 'learn', card: x.id })} style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}>
      <Card style={{ gap: 6, backgroundColor: c.raised, borderTopWidth: 5, borderTopColor: TONE[x.topic] }}><Tx size={14} bold color={TONE[x.topic]}>{t.gr.learn}</Tx><Head size={28}>{x[lang][0]}</Head><Tx>{x[lang][1]}</Tx></Card>
    </Pressable>
  );
}
export const MapPage = (at: MapView) => { const { t } = useStore(); return <Page wide="own" title={t.map}><View style={{ margin: -16 }}><MapScreen inside {...at} /></View></Page>; };
