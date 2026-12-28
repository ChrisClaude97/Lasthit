import { Pressable, ScrollView, View } from 'react-native';
import { APP_NAME } from './config';
import { CONNECTED, useServer } from './creators/api';
import { Avatar, Icon, INK, PATHS } from './creators/parts';
import { InstallButton } from './screens/Install';
import LangSwitch from './LangSwitch';
import { goodText } from './goodText';
import { useNav, type Page } from './nav';
import { heroes, useStore } from './store';
import { c, Head, Tx } from './ui';

const ICONS = {
  home: 'M4 11.5 12 4l8 7.5V20h-5.5v-5.5h-5V20H4Z', heroes: 'M12 3.5 19.5 6v6c0 4.5-3.2 7.3-7.5 8.5C7.7 19.3 4.5 16.5 4.5 12V6Z', guides: 'M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3ZM8.5 9H15M8.5 12.5H15',
  draft: 'M4 6.5h7v11H4ZM13 6.5h7v11h-7Z', map: 'M12 21s6.5-6.2 6.5-11a6.5 6.5 0 0 0-13 0C5.5 14.8 12 21 12 21ZM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Z', data: 'M5 20v-7M12 20V5M19 20v-10', panel: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.5V12l3.2 2',
  items: 'M5 8.5h14V20H5ZM9 8.5V6a3 3 0 0 1 6 0v2.5M5 13h14',
  compare: 'M8 4v16M16 4v16M4.5 8 8 4.5 11.5 8M12.5 16l3.5 3.5 3.5-3.5', learn: 'M9 18h6M10 21h4M12 3.5a6 6 0 0 0-3.5 10.9V16h7v-1.6A6 6 0 0 0 12 3.5Z', news: 'M5 5h14v14H5ZM8.5 9h7M8.5 12h7M8.5 15h4', settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM9 19.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Z',
};
/** Compare opened from the menu: with their first two heroes, or with the first one of the list. */
export function useCompare(): Page { const { fav, snap } = useStore(), known = fav.filter((x) => snap.heroes[x]); return { k: 'compare', a: known[0] ?? heroes[0].id, b: known[1], from: known.length ? 'mine' : 'first' }; }
/** What is not a section: the same list in the menu of a computer and in the one of the live panel, so nothing is missing in one of them. */
export function useMore(): [keyof typeof ICONS, string, Page][] {
  const { t, lang } = useStore(), compare = useCompare();
  return [['panel', t.pn.title, { k: 'panel' }], ['compare', t.me.compare, compare], ['items', goodText[lang].title, { k: 'items' }], ['learn', t.gr.learn, { k: 'learn' }], ['news', t.gr.news, { k: 'news' }], ['settings', t.me.settings, { k: 'settings' }]];
}
/** Their profile, or the way in. While the server wakes up it goes by how they were the last time on this device. */
export function Who({ small }: { small?: boolean }) {
  const { t, door } = useStore(), { me, state } = useServer(), { go } = useNav(), inside = !!me || (state !== 'ok' && door === 'in'); if (!CONNECTED) return null;
  return (
    <Pressable testID="who" accessibilityRole="button" onPress={() => go({ k: 'account' })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: small ? 6 : 8, height: small ? 44 : 46, borderRadius: 23, paddingLeft: small ? 8 : 9, paddingRight: small ? 12 : 16, backgroundColor: inside ? c.raised : c.hot, opacity: pressed ? 0.7 : 1 })}>
      {me ? <View style={{ borderRadius: 15, borderWidth: 1, borderColor: c.dim }}><Avatar by={me} size={small ? 24 : 28} /></View> : <Icon d={PATHS.person} size={small ? 20 : 24} color={inside ? c.ink : INK} />}<Tx bold size={small ? 14 : undefined} numberOfLines={1} color={inside ? c.ink : INK}>{inside ? t.cr.account : t.cr.signIn}</Tx>
    </Pressable>
  );
}
/** The menu of a computer's screen, always in sight on the left: the same sections as on a phone, and what phones open from Home. */
export default function Menu({ lit, top, tab, open }: { /** The section lit. */ lit: number; top?: Page; tab: (i: number) => void; open: (p: Page) => void }) {
  const { t } = useStore(), { me, guides } = useServer(), more = useMore();
  const apart = more.some(([k]) => k === top?.k) || ['account', 'manage', 'install'].includes(top?.k ?? '');
  const Item = ({ icon, label, on, press, role }: { icon: keyof typeof ICONS; label: string; on: boolean; press: () => void; role?: 'tab' }) => (
    <Pressable accessibilityRole={role ?? 'button'} aria-selected={role ? on : undefined} aria-current={!role && on ? 'page' : undefined} onPress={press}
      style={(s) => ({ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 44, borderRadius: 12, paddingHorizontal: 14, backgroundColor: on ? c.raised : (s as { hovered?: boolean }).hovered ? c.card : 'transparent', opacity: s.pressed ? 0.7 : 1 })}>
      <Icon d={ICONS[icon]} size={21} color={on ? c.hot : c.dim} /><Tx bold fixed size={16} color={on ? c.ink : c.dim}>{label}</Tx>
    </Pressable>
  );
  // The language is next to the name and the account at the bottom, both outside the part that moves: on a low screen they were below the edge and nobody saw them.
  return (
    <View testID="menu" style={{ width: 236, flexGrow: 0, flexShrink: 0, borderRightWidth: 1, borderRightColor: c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 22, paddingRight: 12, paddingTop: 14, paddingBottom: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${APP_NAME}, ${t.home}`} onPress={() => tab(0)}><Head size={34}>{APP_NAME}</Head></Pressable><LangSwitch />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 14, paddingTop: 6, gap: 14 }}>
        <View accessibilityRole="tablist" style={{ gap: 2 }}>{([['home', t.home], ['heroes', t.heroes], ['guides', t.cr.tab], ['draft', t.draft], ['map', t.map], ['data', t.data]] as const).map(([k, label], i) => (k === 'guides' && !guides ? null : <Item key={k} role="tab" icon={k} label={label} on={!apart && lit === i} press={() => tab(i)} />))}</View>
        <View style={{ gap: 2, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>{more.map(([k, label, p]) => <Item key={k} icon={k} label={label} on={top?.k === k} press={() => open(p)} />)}{CONNECTED && !guides ? <Item icon="guides" label={t.cr.soon} on={!top && lit === 2} press={() => tab(2)} /> : null}</View>
        <InstallButton label />
      </ScrollView>
      {CONNECTED ? <View style={{ padding: 12, borderTopWidth: 1, borderTopColor: c.line }}><Pressable testID="menu-account" accessibilityRole="button" onPress={() => open({ k: 'account' })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: 24, paddingHorizontal: 10, backgroundColor: me ? c.raised : c.hot, opacity: pressed ? 0.7 : 1 })}>{me ? <Avatar by={me} size={30} /> : <Icon d={PATHS.person} size={24} color={INK} />}<Tx bold numberOfLines={1} color={me ? c.ink : INK} style={{ flexShrink: 1 }}>{me ? me.name : t.cr.signIn}</Tx></Pressable></View> : null}
    </View>
  );
}
