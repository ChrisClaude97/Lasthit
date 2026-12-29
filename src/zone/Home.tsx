/** The first page of the overlay: four ways out on top, six cards, and the match. Nothing is set up here. */
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt, Portrait, Role } from '../art';
import { WINDOWS_V } from '../config';
import { useServer } from '../creators/api';
import { useNav } from '../nav';
import { useOwn } from '../me/use';
import { SHOWS } from '../overlay/cells';
import { useOver } from '../overlay/Over';
import { Newer, Ready } from '../overlay/Ready';
import { older, waiting } from '../overlay/ready';
import { host } from '../scan/eye';
import { useScan } from '../scan/scan';
import { heroById, useStore } from '../store';
import { useMatch } from '../timer';
import { CARDS, TIPS } from '../tips/set';
import { c, Head, Tx } from '../ui';
import { useWide } from '../wide';
import { CARD_KEYS, zoneText, type CardKey } from './text';

/** How many of the switches of a card are on. */
function useCount() {
  const { lang, pos, t } = useStore(), z = zoneText[lang], { keys } = useScan(), { o } = useOver(), { setup } = useMatch(), { me } = useServer(), off = (keys.tips ?? TIPS).off, say = (n: number, of: number) => (n === of ? z.all : n ? z.some(n, of) : z.none);
  return (k: CardKey) => { if (k === 'you') return [me?.name, pos ? t.posName[pos] : z.noPos].filter(Boolean).join(', '); const l = CARDS[k === 'alerts' ? 'live' : k], n = l.filter((x) => !off.includes(x)).length; return k === 'alerts' ? say(n + o.show.length + (setup.on.includes('stack') ? 1 : 0), l.length + SHOWS.length + 1) : say(n, l.length); };
}
export function ZoneHome({ open }: { open: (k: CardKey | 'over' | 'game') => void }) {
  const { lang, me, fav } = useStore(), z = zoneText[lang], { go } = useNav(), wide = useWide(), { what } = useOver(), { match } = useMatch(), own = useOwn(), count = useCount(), h = heroById.get(me || own[0]?.id || fav[0] || 0);
  const app = !host ? z.app.no : older(host.v, WINDOWS_V) ? z.app.old : what === null || (what !== undefined && waiting(what)) ? z.app.ok : what ? z.app.bad : '';
  const links: [keyof typeof z.links, () => void, string][] = [['tiers', () => go({ k: 'tiers' }), z.links.tiers[1]], ['notes', () => go({ k: 'summary' }), z.links.notes[1]], ['guides', () => go({ k: 'mine' }), z.links.guides[1]], ['app', () => open('over'), app]];
  const art: Record<CardKey, ReactNode> = { picks: h ? <Portrait hero={h} w={58} /> : <Role of={2} size={34} color={c.hot} />, build: <ItemArt k="magic_wand" w={50} />, foes: <ItemArt k="black_king_bar" w={50} />, neutral: <ItemArt k="madstone_bundle" w={50} />, alerts: <ItemArt k="aegis" w={50} />, you: <Role of={1} size={34} color={c.hot} /> };
  const box = { borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.card } as const;
  return (
    <View testID="zone" style={{ gap: 14, width: '100%', maxWidth: 1180, alignSelf: 'center' }}>
      <Newer /><Ready wrong />
      <View testID="zone-links" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{links.map(([k, act, note]) => (
        <Pressable key={k} testID={`link-${k}`} accessibilityRole="button" onPress={act} style={({ pressed }) => ({ flexGrow: 1, flexBasis: wide ? 160 : '40%', minHeight: 54, borderRadius: 12, borderWidth: 1, borderColor: k === 'app' && app !== z.app.ok && app ? c.all : c.line, paddingHorizontal: 12, paddingVertical: 7, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold size={15} color={c.hot}>{z.links[k][0]}</Tx>{note ? <Tx size={13} color={c.dim}>{note}</Tx> : null}</Pressable>
      ))}</View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{CARD_KEYS.map((k) => (
        <Pressable key={k} testID={`card-${k}`} accessibilityRole="button" onPress={() => open(k)} style={({ pressed }) => ({ ...box, flexBasis: wide ? '31%' : '100%', flexGrow: 1, minHeight: wide ? 128 : 76, flexDirection: 'row', alignItems: 'center', gap: 14, padding: wide ? 18 : 12, opacity: pressed ? 0.7 : 1 })}>
          <View aria-hidden style={{ width: 60, alignItems: 'center' }}>{art[k]}</View>
          <View style={{ flex: 1, gap: 2 }}><Head h={2} size={wide ? 24 : 21}>{z.cards[k][0]}</Head><Tx size={14} color={c.dim}>{z.cards[k][1]}</Tx><Tx testID={`state-${k}`} size={14} bold>{count(k)}</Tx></View><Tx aria-hidden bold size={20} color={c.hot}>›</Tx>
        </Pressable>
      ))}</View>
      <Pressable testID="card-game" accessibilityRole="button" onPress={() => open('game')} style={({ pressed }) => ({ ...box, borderColor: match ? c.hot : c.line, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 16, opacity: pressed ? 0.7 : 1 })}><View style={{ flex: 1 }}><Tx bold size={17}>{z.match}</Tx><Tx size={14} color={c.dim}>{match ? z.matchOn : z.matchNote}</Tx></View><Tx aria-hidden bold size={20} color={c.hot}>›</Tx></Pressable>
    </View>
  );
}
