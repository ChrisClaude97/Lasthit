import AsyncStorage from '@react-native-async-storage/async-storage';
import { Component, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { API_URL, APP_NAME } from './config';
import { FIRST_KEY, ROOT } from './creators/draft';
import { strings } from './i18n';
import { language } from './language';
import { host } from './scan/eye';
import { c, Head, Tx } from './ui';

const told = new Set<string>();
/** In LastHit for Windows nothing is told until the person turns it on there (owner, Dec 28 2026). */
export const TOLD = 'lh.reports'; let may = !host;
if (host) AsyncStorage.getItem(TOLD).then((v) => { may = v === '1'; }).catch(() => {});
export const setTold = (on: boolean) => { may = on; AsyncStorage.setItem(TOLD, on ? '1' : '0').catch(() => {}); };
/** Tells our server that a screen failed: which one, the message and the place in our code. Nothing about the person, and at most five per visit. */
export function report(page: string, e: unknown) {
  const x = e as Error | undefined, message = String(x?.message ?? e ?? '').slice(0, 300), where = String(x?.stack ?? '').split('\n').slice(0, 6).join('\n').replace(/https?:\/\/[^\s)]*\//g, '').slice(0, 900);
  if (!may || !API_URL || !message || told.has(message) || told.size >= 5) return; told.add(message);
  fetch(`${API_URL.replace(/\/$/, '')}/api/crash`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ page, message, where, on: Platform.OS }) }).catch(() => { /* Without a connection there is nobody to tell. */ });
}
/** The website shows a page with the menu while the app arrives. This takes it away. */
export const here = () => (globalThis as { LASTHIT_ON?: () => void }).LASTHIT_ON?.();
/** Failures outside of drawing a screen: they break one action, not the page. */
export function watchErrors() {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
  // A script of another site or a browser extension says only "Script error": that is not ours.
  window.addEventListener('error', (e) => { if (e.error) report('window', e.error); });
  window.addEventListener('unhandledrejection', (e) => { if (e.reason instanceof Error) report('promise', e.reason); });
}
const dropDrafts = async () => { const keys = await AsyncStorage.getAllKeys(); await AsyncStorage.multiRemove(keys.filter((k) => k === FIRST_KEY || k.startsWith(ROOT))); };
const Tap = ({ label, main, onPress }: { label: string; main?: boolean; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, paddingHorizontal: 22, backgroundColor: main ? c.hot : c.raised, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}><Tx bold color={main ? c.onHot : c.ink}>{label}</Tx></Pressable>;
interface Props { /** Which page, for the report. */ page: string; /** Leaves the broken page. */ back?: () => void; /** The page where guides are written. */ drafts?: boolean; children: ReactNode }
/** When a screen fails, only that screen: what happened in plain words, and the ways out. Never a blank page. */
export class Safe extends Component<Props, { broke: boolean }> {
  state = { broke: false };
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidCatch(e: unknown) { here(); report(this.props.page, e); }
  again = () => { if (typeof location !== 'undefined' && Platform.OS === 'web') location.reload(); else this.setState({ broke: false }); };
  render() {
    if (!this.state.broke) return this.props.children;
    const t = strings[language].say, { back, drafts } = this.props;
    return (
      <ScrollView testID="broke" style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
        <Tx bold color={c.dim}>{APP_NAME}</Tx><Head h={1} size={34}>{t.broke}</Head><Tx size={18}>{may ? `${t.brokeText} ${t.brokeTold}` : t.brokeText}</Tx>
        <View style={{ gap: 10 }}><Tap main label={t.reload} onPress={this.again} />{back ? <Tap label={t.goBack} onPress={back} /> : null}</View>
        {drafts ? <View style={{ gap: 10, marginTop: 14 }}><Tx size={15} color={c.dim}>{t.dropDraftNote}</Tx><Tap label={t.dropDraft} onPress={() => { dropDrafts().catch(() => {}).finally(this.again); }} /></View> : null}
      </ScrollView>
    );
  }
}
