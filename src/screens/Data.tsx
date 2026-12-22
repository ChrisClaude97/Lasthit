import { ScrollView, View } from 'react-native';
import { STALE_DAYS } from '../config';
import { previous, useStore } from '../store';
import type { Source } from '../types';
import { c, Card, Chip, day, Frame, Head, num, Section, Tx } from '../ui';

export default function Data() {
  const { snap, t, lang, setLang, origin, offline, newPatch } = useStore(), old = Math.floor((Date.now() / 1000 - snap.generatedAt) / 86400);
  const Src = ({ title, what, s }: { title: string; what: string; s: Source }) => (
    <View style={{ gap: 2 }}>
      <Tx bold>{title}</Tx><Head size={30}>{`${num(s.matches, lang)} ${t.matches}`}</Head>
      <Tx size={14} color={c.dim}>{`${t.from} ${day(s.from, lang)} ${t.to} ${day(s.to, lang)}. ${what}`}</Tx>
    </View>
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 24, paddingBottom: 32 }}>
      <Head size={36}>{t.data}</Head>
      <Section title={t.lang}>
        <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Español" on={lang === 'es'} onPress={() => setLang('es')} /><Chip label="English" on={lang === 'en'} onPress={() => setLang('en')} /></View>
      </Section>
      <Section title={t.src}>
        <Card style={{ gap: 18 }}>
          <View>
            <Tx bold>{`${t.patch} ${snap.patch.latest}`}</Tx>
            <Tx size={14} color={c.dim}>{`${t.updated}: ${day(snap.generatedAt, lang)}. ${t.state[origin]}.`}</Tx>
            {newPatch ? <Tx size={14} bold>{t.newPatch(newPatch, snap.patch.id)}</Tx> : null}
            {offline ? <Tx size={14} color={c.bad}>{t.offline}</Tx> : null}
            {old >= STALE_DAYS ? <Tx size={14} color={c.bad}>{t.stale(old)}</Tx> : null}
          </View>
          <Src title={t.rankedSrc} what={t.srcRanked} s={snap.sources.ranked} />
          <Src title={t.proSrc} what={t.srcPro} s={snap.sources.pro} />
          {previous.fills === snap.patch.id ? <Frame old={previous.patch} label={`${t.patch} ${previous.patch}`}><Src title={t.prevSrc(previous.patch)} what={t.srcPrev(previous.patch, snap.patch.id)} s={previous.source} /></Frame> : null}
          <View style={{ gap: 2 }}><Tx bold>{t.factsSrc}</Tx><Tx size={14} color={c.dim}>{t.factsNote(snap.patch.latest)}</Tx></View>
          <Tx size={14} color={c.dim}>{t.excluded}</Tx>
        </Card>
      </Section>
      <Section title={t.thresholds}><Tx color={c.dim}>{t.thresholdsText}</Tx></Section>
      <View style={{ gap: 6 }}>
        <Tx size={14} color={c.dim}>{`${t.free}.`}</Tx><Tx size={14} color={c.dim}>{t.legal}</Tx><Tx size={14} color={c.dim}>{t.credit}</Tx>
      </View>
    </ScrollView>
  );
}
