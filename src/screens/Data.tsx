import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { FLOOR, STALE_DAYS, WINDOW } from '../config';
import { allPictures } from '../images';
import { savedPictures, savePictures } from '../pictures';
import { useTitle } from '../address';
import { heroes, items, useStore } from '../store';
import { Footer } from './Legal';
import type { Source } from '../types';
import { c, Card, Chip, day, Head, lasts, moment, num, Section, Tx, when, zone } from '../ui';
import { useLast } from '../Stamp';
import { Cols, Full, useWide } from '../wide';

/** Official pictures kept on the phone, so the guide looks the same without a connection. */
function Pictures() {
  const { t, lang, snap, fav } = useStore(), list = useMemo(() => allPictures({ heroes, items }, fav), [snap, fav]), [at, setAt] = useState<number | null>(null), [n, setN] = useState(() => savedPictures(list)), all = num(list.length, lang);
  const go = async () => { setAt(0); const ok = await savePictures(list, setAt); setN(ok); setAt(null); };
  return (
    <Section title={t.pics.title} note={t.pics.note}>
      <Card style={{ gap: 10 }}>
        <Tx bold>{at !== null ? t.pics.saving(num(at, lang), all) : n === null ? t.pics.web(all) : n >= list.length ? t.pics.done(all) : t.pics.saved(num(n, lang), all)}</Tx>
        {at === null && (n === null || n < list.length) ? <Pressable accessibilityRole="button" onPress={go} style={({ pressed }) => ({ minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}><Tx bold>{t.pics.save(n === null)}</Tx></Pressable> : null}
        <Tx size={14} color={c.dim}>{t.pics.wifi}</Tx>
      </Card>
    </Section>
  );
}
export default function Data() {
  const wide = useWide(), { snap, t, lang, setLang, origin, offline, oldApp, status } = useStore(), [more, setMore] = useState(false), read = snap.sources.parsed, ranked = snap.sources.ranked, old = Math.floor((Date.now() / 1000 - (ranked.to || snap.generatedAt)) / 86400), [d, h, m] = lasts(ranked.from, ranked.to); useTitle(t.data);
  const last = useLast(), cuts = status.log.flatMap((e) => (e.k === 'data' && e.high ? [e] : []));
  const Src = ({ title, what, s }: { title: string; what: string; s: Source }) => (
    <View style={{ gap: 2 }}>
      <Tx bold>{title}</Tx><Head size={30}>{`${num(s.matches, lang)} ${t.matches}`}</Head>
      <Tx size={14} color={c.dim}>{s.matches ? `${t.from} ${day(s.from, lang)} ${t.to} ${day(s.to, lang)}. ${what}` : what}</Tx>
    </View>
  );
  return (
    <ScrollView contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 32 }}><Cols>
      <Full><Head h={1} size={36}>{t.data}</Head></Full>
      <Section title={t.lang}>
        <View style={{ flexDirection: 'row', gap: 8 }}><Chip label="Español" on={lang === 'es'} onPress={() => setLang('es')} /><Chip label="English" on={lang === 'en'} onPress={() => setLang('en')} /></View>
      </Section>
      <Section title={t.src}>
        <Card style={{ gap: 18 }}>
          <View>
            <Tx bold>{`${t.patch} ${snap.patch.latest}`}</Tx>
            <Tx testID="last" size={15}>{`${last} (${t.ct.clock}).`}</Tx>
            <Tx testID="made" size={14} color={c.dim}>{`${t.ct.made(when(snap.generatedAt, lang), t.ct.hours(Math.floor((snap.generatedAt - ranked.to) / 3600)))} ${t.state[origin]}.`}</Tx>
            {snap.patch.latest !== snap.patch.id ? <Tx testID="letter" size={14} color={c.dim}>{t.cl.letter(snap.patch.latest, snap.patch.id)}</Tx> : null}
            {oldApp ? <Tx size={14} bold>{t.oldApp}</Tx> : null}
            {offline ? <Tx size={14} color={c.bad}>{t.offline}</Tx> : null}
            {old >= STALE_DAYS ? <Tx size={14} color={c.bad}>{t.stale(old)}</Tx> : null}
          </View>
          <Src title={t.rankedSrc} what={[t.srcRanked, read?.matches ? t.srcRead(num(read.matches, lang)) : ''].filter(Boolean).join(' ')} s={ranked} />
          <Tx testID="window" size={14} color={c.dim}>{t.au.window(d, h, m, when(ranked.from, lang), when(ranked.to, lang), WINDOW)}</Tx>
          <Src title={t.proSrc} what={t.srcPro} s={snap.sources.pro} />
          <Tx size={14} color={c.dim}>{t.srcMine}</Tx>
          <View testID="cuts" style={{ gap: 6 }}>
            <Tx bold>{t.ct.cuts}</Tx><Tx size={14} color={c.dim}>{t.au.often(WINDOW)}</Tx>
            {cuts.length ? <><Tx size={14} bold>{`${t.ct.cutsList} (${t.ck.cuts(zone(snap.generatedAt))})`}</Tx>{cuts.slice(0, 8).map((e) => <Tx key={e.at} size={14} color={e.at === snap.generatedAt ? c.ink : c.dim}>{`${moment(e.at, lang)}: ${t.ct.cutsRow(num(e.ranked, lang), num(e.pro, lang))}${e.at === snap.generatedAt ? `, ${t.ct.now}` : ''}.`}</Tx>)}</> : null}
          </View>
          <Pressable accessibilityRole="button" aria-expanded={more} onPress={() => setMore(!more)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{more ? t.me.less : t.howCount}</Tx></Pressable>
          {more ? (
            <View testID="how-count" style={{ gap: 16 }}>
              <View testID="level" style={{ gap: 2 }}><Tx bold>{t.levelTitle(num(FLOOR, lang))}</Tx><Tx size={14} color={c.dim}>{t.levelText(num(FLOOR, lang), WINDOW)}</Tx></View>
              <View style={{ gap: 2 }}><Tx bold>{t.factsSrc}</Tx><Tx size={14} color={c.dim}>{t.factsNote(snap.patch.latest)}</Tx></View>
              <Tx size={14} color={c.dim}>{[t.excluded, read?.odd ? t.readOdd(num(read.odd, lang), read.odd === 1) : ''].filter(Boolean).join(' ')}</Tx>
            </View>
          ) : null}
        </Card>
      </Section>
      <Pictures />
      <Section title={t.thresholds}><Tx color={c.dim}>{t.thresholdsText}</Tx></Section>
      <View style={{ gap: 6 }}><Tx size={14} color={c.dim}>{`${t.free}.`}</Tx><Footer /></View>
    </Cols></ScrollView>
  );
}
