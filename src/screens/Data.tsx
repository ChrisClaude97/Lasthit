import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { STALE_DAYS } from '../config';
import { allPictures } from '../images';
import { level } from '../pick';
import { savedPictures, savePictures } from '../pictures';
import { heroes, items, previous, useStore } from '../store';
import { Footer } from './Legal';
import type { Source } from '../types';
import { c, Card, Chip, day, Frame, Head, num, Section, Tx } from '../ui';

/** Official pictures kept on the phone, so the guide looks the same without a connection. */
function Pictures() {
  const { t, lang, snap, fav } = useStore(), list = useMemo(() => allPictures({ heroes, items, gone: previous.gone }, fav), [snap, fav]), [at, setAt] = useState<number | null>(null), [n, setN] = useState(() => savedPictures(list)), all = num(list.length, lang);
  const go = async () => { setAt(0); const ok = await savePictures(list, setAt); setN(ok); setAt(null); };
  return (
    <Section title={t.pics.title} note={t.pics.note}>
      <Card style={{ gap: 10 }}>
        <Tx bold>{at !== null ? t.pics.saving(num(at, lang), all) : n === null ? t.pics.web(all) : n >= list.length ? t.pics.done(all) : t.pics.saved(num(n, lang), all)}</Tx>
        {at === null && (n === null || n < list.length) ? <Pressable accessibilityRole="button" onPress={go} style={({ pressed }) => ({ minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}><Tx bold>{t.pics.save}</Tx></Pressable> : null}
        <Tx size={14} color={c.dim}>{t.pics.wifi}</Tx>
      </Card>
    </Section>
  );
}
export default function Data() {
  const { snap, t, lang, setLang, origin, offline, oldApp } = useStore(), old = Math.floor((Date.now() / 1000 - snap.generatedAt) / 86400), rank = level(snap.sources.parsed);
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
            {oldApp ? <Tx size={14} bold>{t.oldApp}</Tx> : null}
            {offline ? <Tx size={14} color={c.bad}>{t.offline}</Tx> : null}
            {old >= STALE_DAYS ? <Tx size={14} color={c.bad}>{t.stale(old)}</Tx> : null}
          </View>
          <Src title={t.rankedSrc} what={t.srcRanked} s={snap.sources.ranked} />
          {snap.sources.parsed ? <Src title={t.readSrc} what={[t.srcRead, rank ? t.readLevel(rank.of10, t.brackets[rank.medal]) : '', snap.sources.parsed.full ? t.readFull(num(snap.sources.parsed.full, lang)) : '', snap.sources.parsed.odd ? t.readOdd(num(snap.sources.parsed.odd, lang), snap.sources.parsed.odd === 1) : ''].filter(Boolean).join(' ')} s={snap.sources.parsed} /> : null}
          <Src title={t.proSrc} what={t.srcPro} s={snap.sources.pro} />
          {previous.fills === snap.patch.id ? <Frame old={previous.patch} label={`${t.patch} ${previous.patch}: ${t.maybe}`}><Src title={t.prevSrc(previous.patch)} what={t.srcPrev(previous.patch, snap.patch.id)} s={previous.source} /></Frame> : null}
          <View style={{ gap: 2 }}><Tx bold>{t.factsSrc}</Tx><Tx size={14} color={c.dim}>{t.factsNote(snap.patch.latest)}</Tx></View>
          <Tx size={14} color={c.dim}>{t.excluded}</Tx>
        </Card>
      </Section>
      <Pictures />
      <Section title={t.thresholds}><Tx color={c.dim}>{t.thresholdsText}</Tx></Section>
      <View style={{ gap: 6 }}><Tx size={14} color={c.dim}>{`${t.free}.`}</Tx><Footer /></View>
    </ScrollView>
  );
}
