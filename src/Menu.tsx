import { Pressable, ScrollView, View } from 'react-native';
import { APP_NAME } from './config';
import { CONNECTED, useServer } from './creators/api';
import { Avatar, Icon, PATHS } from './creators/parts';
import { InstallButton } from './screens/Install';
import LangSwitch from './LangSwitch';
import { goodText } from './goodText';
import type { Page } from './nav';
import { heroes, useStore } from './store';
import { c, Head, Tx } from './ui';

const ICONS = {
  home: 'M4 11.5 12 4l8 7.5V20h-5.5v-5.5h-5V20H4Z', heroes: 'M12 3.5 19.5 6v6c0 4.5-3.2 7.3-7.5 8.5C7.7 19.3 4.5 16.5 4.5 12V6Z', guides: 'M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3ZM8.5 9H15M8.5 12.5H15',
  draft: 'M4 6.5h7v11H4ZM13 6.5h7v11h-7Z', map: 'M12 21s6.5-6.2 6.5-11a6.5 6.5 0 0 0-13 0C5.5 14.8 12 21 12 21ZM12 12.3a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Z', data: 'M5 20v-7M12 20V5M19 20v-10', panel: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.5V12l3.2 2',
  items: 'M5 8.5h14V20H5ZM9 8.5V6a3 3 0 0 1 6 0v2.5M5 13h14',
  compare: 'M8 4v16M16 4v16M4.5 8 8 4.5 11.5 8M12.5 16l3.5 3.5 3.5-3.5', learn: 'M9 18h6M10 21h4M12 3.5a6 6 0 0 0-3.5 10.9V16h7v-1.6A6 6 0 0 0 12 3.5Z', news: 'M5 5h14v14H5ZM8.5 9h7M8.5 12h7M8.5 15h4', settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4ZM9 19.2a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4Z',
};
/** The menu of a computer's screen, always in sight on the left: the same sections as on a phone, and what phones open from Home. */
export default function Menu({ lit, top, tab, open }: { /** The section lit. */ lit: number; top?: Page; tab: (i: number) => void; open: (p: Page) => void }) {
  const { t, lang, fav, snap } = useStore(), { me } = useServer();
  const more: [keyof typeof ICONS, string, Page][] = [['panel', t.pn.title, { k: 'panel' }], ['compare', t.me.compare, { k: 'compare', a: fav.find((x) => snap.heroes[x]) ?? heroes[0].id, b: fav.filter((x) => snap.heroes[x])[1], from: fav.some((x) => snap.heroes[x]) ? 'mine' : 'first' }], ['items', goodText[lang].title, { k: 'items' }], ['learn', t.gr.learn, { k: 'learn' }], ['news', t.gr.news, { k: 'news' }], ['settings', t.me.settings, { k: 'settings' }]];
  const apart = more.some(([k]) => k === top?.k) || ['account', 'manage', 'install'].includes(top?.k ?? '');
  const Item = ({ icon, label, on, press, role }: { icon: keyof typeof ICONS; label: string; on: boolean; press: () => void; role?: 'tab' }) => (
    <Pressable accessibilityRole={role ?? 'button'} aria-selected={role ? on : undefined} aria-current={!role && on ? 'page' : undefined} onPress={press}
      style={(s) => ({ flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 46, borderRadius: 12, paddingHorizontal: 14, backgroundColor: on ? c.raised : (s as { hovered?: boolean }).hovered ? c.card : 'transparent', opacity: s.pressed ? 0.7 : 1 })}>
      <Icon d={ICONS[icon]} size={21} color={on ? c.hot : c.dim} /><Tx bold size={16} color={on ? c.ink : c.dim}>{label}</Tx>
    </Pressable>
  );
  return (
    <ScrollView testID="menu" style={{ width: 236, flexGrow: 0, flexShrink: 0, borderRightWidth: 1, borderRightColor: c.line }} contentContainerStyle={{ padding: 14, paddingTop: 18, gap: 18, minHeight: '100%' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${APP_NAME}, ${t.home}`} onPress={() => tab(0)} style={{ paddingHorizontal: 14 }}><Head size={40}>{APP_NAME}</Head></Pressable>
      <View accessibilityRole="tablist" style={{ gap: 3 }}>{([['home', t.home], ['heroes', t.heroes], ['guides', t.cr.tab], ['draft', t.draft], ['map', t.map], ['data', t.data]] as const).map(([k, label], i) => <Item key={k} role="tab" icon={k} label={label} on={!apart && lit === i} press={() => tab(i)} />)}</View>
      <View style={{ gap: 3, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 16 }}>{more.map(([k, label, p]) => <Item key={k} icon={k} label={label} on={top?.k === k} press={() => open(p)} />)}</View>
      <View style={{ flex: 1 }} />
      <View style={{ gap: 12 }}>
        <InstallButton label />
        {CONNECTED ? <Pressable testID="menu-account" accessibilityRole="button" onPress={() => open({ k: 'account' })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: 24, paddingHorizontal: 10, backgroundColor: me ? c.raised : c.hot, opacity: pressed ? 0.7 : 1 })}>{me ? <Avatar by={me} size={30} /> : <Icon d={PATHS.person} size={24} color="#2A0B04" />}<Tx bold numberOfLines={1} color={me ? c.ink : '#2A0B04'} style={{ flexShrink: 1 }}>{me ? me.name : t.cr.signIn}</Tx></Pressable> : null}
        <View style={{ flexDirection: 'row' }}><LangSwitch /></View>
      </View>
    </ScrollView>
  );
}
