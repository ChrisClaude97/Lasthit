/** The way in: Valve's art, what LastHit is, what its numbers come from, what is kept, and the form. Nothing else opens without an account (owner, Dec 28 2026). */
import type { ReactNode } from 'react';
import { Image, Pressable, ScrollView, View } from 'react-native';
import { APP_NAME } from '../config';
import { frontText } from '../frontText';
import { PlanFront } from './PlanUI';
import LangSwitch from '../LangSwitch';
import { linkTo } from '../link';
import { useNav } from '../nav';
import { useStore } from '../store';
import { c, day, Head, num, s, Tx } from '../ui';
import { useWide } from '../wide';

/** The pictures, made by scripts/front.py. They fade at the edges, so what is written over them reads. */
const ART = { wide: { uri: '/pic/front.webp' }, phone: { uri: '/pic/front-s.webp' } };
function Numbers() {
  const { t, lang, snap } = useStore(), w = frontText[lang], { ranked, pro } = snap.sources, all: [string, string][] = [[num(ranked.matches, lang), w.high], [num(pro.matches, lang), w.pro], [snap.patch.latest, w.patch(t.stampDays(day(ranked.from, lang), day(ranked.to, lang)))]];
  return <View testID="front-numbers" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: 12 }}>{all.map(([n, what], i) => <View key={what} style={i === 2 ? { flexShrink: 1, flexBasis: 220, flexGrow: 1 } : null}><Head size={34}>{n}</Head><Tx size={14} color={c.dim}>{what}</Tx></View>)}</View>;
}
function Inside() {
  const { lang } = useStore(), w = frontText[lang];
  return <View style={{ gap: 6 }}><Head h={2} size={22}>{w.inside}</Head>{w.list.map((x) => <Tx key={x} size={16}>{x}</Tx>)}</View>;
}
function Small({ install }: { install: ReactNode }) {
  const { t, lang } = useStore(), { go } = useNav(), w = frontText[lang];
  return (
    <View testID="front-legal" style={{ gap: 4 }}>
      <Tx size={14}>{w.legal}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 22 }}>{([['terms', w.terms], ['privacy', w.privacy], ['rules', w.rules]] as const).map(([doc, label]) => <Pressable key={doc} {...linkTo({ k: 'legal', doc }, go)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{label}</Tx></Pressable>)}{install}</View>
      <Tx size={13} color={c.dim}>{t.legal}</Tx>
    </View>
  );
}
export default function Front({ title, install, children }: { title: string; install: ReactNode; children: ReactNode }) {
  const { lang } = useStore(), w = frontText[lang];
  if (useWide()) return (
    <ScrollView testID="front" keyboardShouldPersistTaps="handled" contentContainerStyle={{ minHeight: '100%', alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 1360, minHeight: '100%', flexDirection: 'row', gap: 56, paddingHorizontal: 48, paddingVertical: 36, alignItems: 'center' }}>
        <View style={{ flex: 1, alignSelf: 'stretch', minHeight: 820 }}>
          <Image aria-hidden source={ART.wide} style={{ position: 'absolute', top: -36, left: -48, right: -20, aspectRatio: 5 / 3 }} resizeMode="contain" />
          <Head size={64}>{APP_NAME}</Head>
          <View style={{ marginTop: 'auto', gap: 22 }}>
            <View style={{ gap: 4 }}><Head h={2} size={46}>{w.lead}</Head><Tx size={20}>{w.what}</Tx></View>
            <Numbers /><Inside /><PlanFront /><Small install={install} />
          </View>
        </View>
        <View style={{ width: 460, backgroundColor: c.card, borderRadius: 22, padding: 30, gap: 18 }}><View style={s.between}><Head h={1} size={34} style={{ flex: 1 }}>{title}</Head><LangSwitch /></View>{children}</View>
      </View>
    </ScrollView>
  );
  return (
    <ScrollView testID="front" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
      <View style={{ width: '100%', aspectRatio: 41 / 28, maxHeight: 420 }}><Image aria-hidden source={ART.phone} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} resizeMode="contain" /><View style={[s.between, { padding: 16 }]}><Head size={40}>{APP_NAME}</Head><LangSwitch /></View></View>
      <View style={{ paddingHorizontal: 16, gap: 26, marginTop: -44 }}>
        <View style={{ gap: 2 }}><Head h={2} size={32}>{w.lead}</Head><Tx>{w.what}</Tx></View>
        <View style={{ gap: 16 }}><Head h={1} size={28}>{title}</Head>{children}</View>
        <Numbers /><Inside /><PlanFront /><Small install={install} />
      </View>
    </ScrollView>
  );
}
