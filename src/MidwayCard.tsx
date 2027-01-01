/** Temporary Midway of Madness entry card. Remove with src/midway.ts when Valve closes Dark Carnival Act II.
 * The owner (Jan 1 2027): the old chip was half hidden; this card has to invite the tap, on Home and on Heroes,
 * and say up front that the guide is based on Puppet King (level 5) and up. */
import { Pressable, View } from 'react-native';
import { Portrait } from './art';
import { useNav } from './nav';
import { midwayOn } from './midway';
import { heroes, useStore } from './store';
import { c, Head, Tx } from './ui';

const TEXT = {
  es: { badge: 'EVENTO · GUÍA TEMPORAL', title: 'Midway of Madness', sub: 'Los 31 héroes del evento: tier, habilidades, souvenirs y build. Toca un héroe y mira su guía.', base: 'Basada en Puppet King (nivel 5) e Insanity: las primeras 4 dificultades no cuentan.', go: 'Ver la guía del evento →' },
  en: { badge: 'EVENT · TEMPORARY GUIDE', title: 'Midway of Madness', sub: 'All 31 event heroes: tier, skills, souvenirs and build. Tap a hero and see their guide.', base: 'Based on Puppet King (level 5) and Insanity: the first four difficulties do not count.', go: 'See the event guide →' },
} as const;
/** The Puppet King top four, as the face of the card. */
const FACES = ['Legion Commander', 'Oracle', 'Marci', 'Kez'];

export default function MidwayCard() {
  const { lang } = useStore(), { go } = useNav(), t = TEXT[lang];
  const faces = FACES.flatMap((n) => heroes.find((h) => h.name === n) ?? []);
  if (!midwayOn()) return null;
  return (
    <Pressable testID="midway-card" accessibilityRole="button" accessibilityLabel={`${t.title}. ${t.go}`} onPress={() => go({ k: 'midway' })}
      style={({ pressed }) => ({ borderRadius: 20, borderWidth: 2, borderColor: c.warn, backgroundColor: c.tint, padding: 16, gap: 10, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <View style={{ alignSelf: 'flex-start', borderRadius: 8, backgroundColor: c.warn, paddingHorizontal: 8, paddingVertical: 2 }}><Tx size={13} bold color={c.onWarn}>{t.badge}</Tx></View>
          <Head h={2} size={30}>{t.title}</Head>
          <Tx size={15}>{t.sub}</Tx>
        </View>
        <View style={{ flexDirection: 'row' }}>{faces.map((h, i) => <View key={h.id} style={{ marginLeft: i ? -18 : 0 }}><Portrait hero={h} w={64} /></View>)}</View>
      </View>
      <Tx size={14} bold color={c.warn}>{t.base}</Tx>
      <View style={{ alignSelf: 'flex-start', borderRadius: 22, backgroundColor: c.hot, paddingHorizontal: 18, minHeight: 48, justifyContent: 'center' }}>
        <Tx size={16} bold color={c.onHot}>{t.go}</Tx>
      </View>
    </Pressable>
  );
}
