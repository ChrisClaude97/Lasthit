import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait } from '../art';
import { Button, Page } from '../creators/parts';
import { useView, viewAt } from '../address';
import { WORDS } from '../glossary';
import { cardOfDay, CARDS, TOPICS, type Topic } from '../learn';
import { useNav, useShown } from '../nav';
import { tiersOf } from '../neutral';
import { neutralText } from '../neutralText';
import { heroById, heroes, items, useStore } from '../store';
import { c, Card, Chip, Head, Row, Tx } from '../ui';
import MapScreen, { type MapView } from './MapScreen';
import { OldTimes } from '../panel/Game';
import { useSaid } from '../say';

const TONE: Record<Topic, string> = { start: c.good, pick: c.hot, lane: c.agi, map: c.int, fight: c.str, data: c.all };
/** The place of Draft in the menu. */
const DRAFT = 3;
/** One idea, big enough to read at arm's length. */
export default function Learn({ card }: { card?: string }) {
  const { t, lang, snap, fav, notes } = useStore(), { go, section } = useNav(), g = t.gr, [topic, setTopic] = useState<Topic | null>(null), [at, setAt] = useState(() => Math.max(0, CARDS.findIndex((x) => x.id === card))), [words, setWords] = useState(() => card === 'words' || viewAt('/learn') === '/words');
  useView('/learn', words ? '/words' : '');
  const list = useMemo(() => CARDS.filter((x) => !topic || x.topic === topic), [topic]), i = Math.min(at, list.length - 1), x = list[i];
  const real = useMemo(() => x.example?.({ snap, heroes, items, fav, lang, pos: t.posName, tiers: tiersOf(notes) }) ?? null, [x, snap, fav, lang, t, notes]), hero = real?.hero ? heroById.get(real.hero) : null;
  const last = i === list.length - 1;
  return (
    <Page wide="read" title={words ? t.cl.words.title : g.learn}>{words ? null : <Tx color={c.dim}>{g.learnNote}</Tx>}
      <Row><Chip label={t.all} on={!words && !topic} onPress={() => { setWords(false); setTopic(null); setAt(0); }} />{TOPICS.map((k) => <Chip key={k} label={g.topics[k]} on={!words && topic === k} onPress={() => { setWords(false); setTopic(k); setAt(0); }} />)}<Chip label={t.cl.words.title} on={words} onPress={() => setWords(true)} /></Row>
      {words ? <Words /> : <>
      {x.timed ? <OldTimes /> : null}
      <View testID={`card-${x.id}`} style={{ minHeight: 400, borderRadius: 24, backgroundColor: c.raised, padding: 22, gap: 14, borderTopWidth: 6, borderTopColor: TONE[x.topic] }}>
        <Tx size={14} bold color={TONE[x.topic]}>{`${g.topics[x.topic]}. ${g.cardN(i + 1, list.length)}`}</Tx>
        <Head h={2} size={40}>{x[lang][0]}</Head><Tx size={20}>{x[lang][1]}</Tx>
        {real ? (
          <View style={{ marginTop: 'auto', flexDirection: 'row', gap: 12, alignItems: 'center', borderTopWidth: 1, borderTopColor: c.line, paddingTop: 14 }}>
            {hero ? <Portrait hero={hero} w={64} /> : null}<View style={{ flex: 1, gap: 2 }}><Tx size={14} bold color={c.dim}>{g.real}</Tx><Tx testID="real">{real.text}</Tx></View>
          </View>
        ) : null}
        {x.open ? <Button tone="plain" label={x.open === 'panel' ? t.pn.go : x.open === 'neutral' ? neutralText[lang].see : x.open === 'draft' ? g.openDraft : g.openMap} onPress={() => (x.open === 'draft' ? section(DRAFT) : go(x.open === 'neutral' ? { k: 'items', of: 'neutral' } : { k: x.open as 'panel' | 'map' }))} /> : null}
      </View>
      {last && list.length > 1 ? <Tx testID="last-card" size={14} color={c.dim} style={{ textAlign: 'center' }}>{t.au.cardEnd}</Tx> : null}
      <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 1 }}><Button tone="plain" label={g.prev} disabled={!i} onPress={() => setAt(i - 1)} /></View><View style={{ flex: 1 }}>{last ? <Button tone="plain" label={t.au.restart} disabled={!i} onPress={() => setAt(0)} /> : <Button label={g.next} onPress={() => setAt(i + 1)} />}</View></View>
      <Tx size={14} color={c.dim}>{x.topic === 'pick' ? g.learnOurs : g.learnFrom}</Tx></>}
    </Page>
  );
}
/** What players say in English and how LastHit writes it. */
function Words() {
  const { t, lang } = useStore(), { go } = useNav();
  return (
    <View testID="words" style={{ gap: 12 }}>
      <Tx color={c.dim}>{t.cl.words.note}</Tx>
      <Card style={{ gap: 0, paddingVertical: 4 }}>{WORDS[lang].map((x, i) => <View key={x.said} style={{ gap: 2, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}><Tx bold size={18}>{x.said}</Tx>{x.ours === x.said ? null : <Tx size={14} bold color={c.hot}>{t.cl.words.ours(x.ours)}</Tx>}<Tx size={15}>{x.what}</Tx>{x.open ? <Pressable accessibilityRole="button" accessibilityLabel={`${t.cl.words.more}: ${x.ours}`} onPress={() => go(x.open === 'goals' ? { k: 'map', tab: 3 } : { k: 'items', of: x.open })} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', opacity: pressed ? 0.6 : 1 })}><Tx bold size={14} color={c.hot}>{t.cl.words.more}</Tx></Pressable> : null}</View>)}</Card>
    </View>
  );
}
/** A tip on the front page. It changes each day, each time they come back to the page, and with the button. */
export function LearnCard() {
  const { t, lang } = useStore(), { go } = useNav(), shown = useShown(), [turn, setTurn] = useState(0), away = useRef(false), x = cardOfDay(Date.now(), turn), said = useSaid(t.pl.name.learn(x[lang][0]));
  useEffect(() => { if (!shown) away.current = true; else if (away.current) { away.current = false; setTurn((n) => n + 1); } }, [shown]);
  return (
    <View testID="learn-card"><Card style={{ gap: 6, backgroundColor: c.raised, borderTopWidth: 5, borderTopColor: TONE[x.topic] }}>
      <Pressable testID="tip" accessibilityRole="button" {...said.button} onPress={() => go({ k: 'learn', card: x.id })} style={({ pressed }) => ({ gap: 6, opacity: pressed ? 0.75 : 1 })}>
        <Tx size={14} bold color={TONE[x.topic]}>{`${t.gr.learn}. ${t.gr.topics[x.topic]}`}</Tx><Head h={2} size={28}>{x[lang][0]}</Head><Tx {...said.lines}>{x[lang][1]}</Tx>
      </Pressable>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}><Button label={t.gr.another} onPress={() => setTurn(turn + 1)} /><Button tone="plain" label={t.gr.allCards(CARDS.length)} onPress={() => go({ k: 'learn' })} /></View>
    </Card></View>
  );
}
export const MapPage = (at: MapView) => { const { t } = useStore(); return <Page wide="own" title={t.map}><View style={{ margin: -16 }}><MapScreen inside {...at} /></View></Page>; };
