import * as Clipboard from 'expo-clipboard';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, Linking, Platform, Pressable, ScrollView, Share, TextInput, View, type TextInputProps } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTitle } from '../address';
import { useNav } from '../nav';
import { APP_NAME } from '../config';
import LangSwitch from '../LangSwitch';
import { heroById, useStore } from '../store';
import { Portrait, Role, Waiting } from '../art';
import { say } from '../toast';
import { meta } from '../stats';
import { DESK, useTyped } from '../typed';
import { Cols, useWide } from '../wide';
import { c, Card, f, Head, NoData, num, s, Tx } from '../ui';
import { ApiError, CONNECTED, full, site, useServer, type By, type GuideCard, type Person } from './api';

export const INK = '#2A0B04', PLATFORM: Record<string, string> = { youtube: 'YouTube', twitch: 'Twitch', tiktok: 'TikTok' };
export const Icon = ({ d, size = 22, color = c.ink, fill }: { d: string; size?: number; color?: string; fill?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={d} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill={fill ? color : 'none'} /></Svg>
);
export const PATHS = {
  heart: 'M12 20.5S3.5 15.4 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.1-8.5 11.2-8.5 11.2Z', say: 'M4 5h16v11H10l-5 4v-4H4Z', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15ZM10 21h4', person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5', play: 'M8 5.5v13l11-6.5Z', share: 'M12 15V4M8 7.5 12 3.5l4 4M5 13v7h14v-7',
};
export const Verified = ({ size = 16 }: { size?: number }) => {
  const { t } = useStore();
  return <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel={t.cr.verified}><Circle cx={12} cy={12} r={11} fill={c.int} /><Path d="m7 12.5 3.4 3.4L17.2 9" stroke="#0A1D20" strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
  ;
};
/** The channel's own picture, or initials. Never an uploaded image. */
export function Avatar({ by, size = 40 }: { by: By; size?: number }) {
  const [bad, setBad] = useState(false), box = { width: size, height: size, borderRadius: size / 2 };
  return by.photo && !bad ? <Image source={{ uri: by.photo }} onError={() => setBad(true)} style={[box, { backgroundColor: c.raised }]} accessibilityLabel={by.name} />
    : <View style={[box, { backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }]}><Head size={0.5 * size} accessibilityRole="none">{by.name.slice(0, 2).toUpperCase()}</Head></View>;
}
export const Name = ({ by, size = 15, color, prefix = '' }: { by: By; size?: number; color?: string; prefix?: string }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 }}><Tx size={size} bold color={color} numberOfLines={1} style={{ flexShrink: 1 }}>{prefix + by.name}</Tx>{by.verified ? <Verified size={size} /> : null}</View>
);
/** Says from afar that this is one person's guide and not the app's data. */
export const Mark = ({ label, warn }: { label: string; warn?: boolean }) => (
  <View style={{ alignSelf: 'flex-start', borderRadius: 7, paddingHorizontal: 9, paddingVertical: 2, backgroundColor: warn ? c.old : 'transparent', borderWidth: 1, borderColor: warn ? c.old : c.all }}><Tx size={13} bold color={warn ? '#1B1238' : c.all}>{label}</Tx></View>
);
export function Thumb({ v, w = 112, big }: { v: { p: string; thumb: string | null }; w?: number; big?: boolean }) {
  const [bad, setBad] = useState(false);
  // No picture: a small one says where the video is instead of an empty box.
  if (!big && (!v.thumb || bad)) return <View style={{ width: w, minHeight: 34, borderRadius: 10, backgroundColor: c.raised, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' }}><Icon d={PATHS.play} size={13} fill /><Tx size={13} bold>{PLATFORM[v.p]}</Tx></View>;
  return (
    <View style={[{ aspectRatio: 16 / 9, borderRadius: 10, overflow: 'hidden', backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' }, big ? { width: '100%' } : { width: w }]}>
      {v.thumb && !bad ? <Image source={{ uri: full(v.thumb) }} onError={() => setBad(true)} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} /> : <Tx size={17} bold color={c.dim} style={{ position: 'absolute', bottom: 12 }}>{PLATFORM[v.p]}</Tx>}
      <View style={{ width: big ? 56 : 32, height: big ? 56 : 32, borderRadius: 28, backgroundColor: 'rgba(8,34,38,0.82)', alignItems: 'center', justifyContent: 'center' }}><Icon d={PATHS.play} size={big ? 28 : 16} fill /></View>
    </View>
  );
}
export function GuideRow({ g, extra }: { g: GuideCard; extra?: ReactNode }) {
  const { t, lang } = useStore(), { go } = useNav(), hero = heroById.get(g.hero), link = useLink(), url = `${site()}/g/${g.id}`;
  return (
    <Pressable testID="creator-guide" accessibilityRole="button" onPress={() => go({ k: 'guide', id: g.id })} style={({ pressed }) => [s.card, { padding: 13, gap: 9, borderLeftWidth: 3, borderLeftColor: c.all }, pressed && { opacity: 0.75 }]}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {hero ? <View style={{ gap: 6 }}><Portrait hero={hero} w={112} />{g.video ? <Thumb v={g.video} /> : null}</View> : g.video ? <Thumb v={g.video} /> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Tx bold size={17} numberOfLines={2}>{g.title}</Tx>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Role of={g.pos} size={14} /><Tx size={14} color={c.dim} numberOfLines={1} style={{ flexShrink: 1 }}>{`${hero?.name ?? ''}, ${t.posName[g.pos]}`}</Tx></View>
          <Name by={g.by} size={14} prefix={`${t.cr.by('')}`} />
        </View>
      </View>
      {g.old ? <Mark warn label={t.cr.maybeOld(g.patch)} /> : null}
      {g.state === 'review' ? <Tx size={14} bold color={c.all}>{t.cr.held}</Tx> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', columnGap: 16, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><Icon d={PATHS.heart} size={16} color={c.hot} /><Tx size={14} bold>{t.cr.likesN(num(g.likes, lang))}</Tx></View>{g.week ? <Tx size={14} bold color={c.good}>{t.cr.weekN(num(g.week, lang))}</Tx> : null}
        <Tx size={14} color={c.dim}>{t.cr.commentsN(num(g.comments, lang))}</Tx><Tx size={14} color={c.dim}>{t.cr.inLang[g.lang]}</Tx>
        <Pressable accessibilityRole="button" accessibilityLabel={`${t.cl.shareGuide}: ${g.title}`} onPress={() => link.give(t.cr.shareText(g.title, g.by.name), url)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}><Icon d={PATHS.share} size={16} color={c.hot} /><Tx size={14} bold color={c.hot}>{t.cr.share}</Tx></Pressable>
      </View>
      {link.done ? <Copied url={url} /> : null}
      {extra}
    </Pressable>
  );
}
export function PersonRow({ p }: { p: Person }) {
  const { t, lang } = useStore(), { go } = useNav();
  return (
    <Pressable accessibilityRole="button" onPress={() => go({ k: 'user', name: p.name })} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
      <Avatar by={p} size={46} /><View style={{ flex: 1 }}><Name by={p} size={17} /><Tx size={14} color={c.dim}>{`${t.cr.guidesN(num(p.guides, lang))}, ${t.cr.followersN(num(p.followers, lang))}`}</Tx></View>
      <Tx bold>{t.cr.likesN(num(p.likes, lang))}</Tx>
    </Pressable>
  );
}
export const Button = ({ label, onPress, busy, tone = 'main', disabled, icon }: { label: string; onPress: () => void; busy?: boolean; tone?: 'main' | 'plain' | 'bad'; disabled?: boolean; icon?: ReactNode }) => (
  <Pressable accessibilityRole="button" aria-disabled={!!(busy || disabled)} disabled={busy || disabled} onPress={onPress}
    style={({ pressed }) => ({ flexDirection: 'row', gap: 8, minHeight: tone === 'main' ? 52 : 46, borderRadius: 26, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : pressed || busy ? 0.7 : 1,
      backgroundColor: tone === 'main' ? c.hot : 'transparent', borderWidth: tone === 'main' ? 0 : 1, borderColor: tone === 'bad' ? c.bad : c.line })}>
    {icon}<Tx bold size={tone === 'main' ? 17 : 15} color={tone === 'main' ? INK : tone === 'bad' ? c.bad : c.ink}>{label}</Tx>
  </Pressable>
);
/** Asks once more before doing something that can't be undone. */
export function Twice({ label, onPress }: { label: string; onPress: () => void }) {
  const { t } = useStore(), [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return; const x = setTimeout(() => setSure(false), 5000); return () => clearTimeout(x); }, [sure]);
  return <Button tone="bad" label={sure ? t.cr.sure : label} onPress={() => (sure ? (setSure(false), onPress()) : setSure(true))} />;
}
export function Field({ label, note, error, ...p }: TextInputProps & { label: string; note?: string; error?: string | null }) {
  const box = useTyped(p);
  return (
    <View style={{ gap: 6 }}>
      <Tx bold>{label}</Tx>
      <TextInput ref={box} accessibilityLabel={label} placeholderTextColor={c.dim} {...DESK} {...p} style={[{ minHeight: p.multiline ? 150 : 50, borderRadius: 14, backgroundColor: c.raised, color: c.ink, paddingHorizontal: 15, paddingVertical: 12, fontSize: 16, lineHeight: 22, fontFamily: f.body, textAlignVertical: p.multiline ? 'top' : 'center', borderWidth: 1.5, borderColor: error ? c.bad : 'transparent' }, p.style]} />
      {error ? <Tx size={14} bold color={c.bad} accessibilityRole="alert">{error}</Tx> : note ? <Tx size={14} color={c.dim}>{note}</Tx> : null}
    </View>
  );
}
export const Check = ({ label, on, onPress, error }: { label: string; on: boolean; onPress: () => void; error?: string | null }) => (
  <Pressable accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={label} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46 }}>
    <View style={{ width: 26, height: 26, borderRadius: 7, borderWidth: 2, borderColor: error ? c.bad : on ? c.hot : c.dim, backgroundColor: on ? c.hot : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on ? <Icon d="m5 12.5 4.5 4.5L19 7.5" size={18} color={INK} /> : null}</View>
    <Tx style={{ flex: 1 }}>{label}</Tx>
  </Pressable>
);
/** On the first screen there is nowhere to go back to: the name of the app takes the place of the arrow, and the way in without an account goes at the end. */
export const FrontContext = createContext<{ skip: () => void; /** The icon to put it on the home screen. */ install: ReactNode } | null>(null);
/** Top bar and scroll of every page in this section. */
export function Page({ title, tabTitle, right, wide = 'cols', onBack, children }: { title: string; /** The name on the browser's tab, when the page's own title is not enough. */ tabTitle?: string; right?: ReactNode; /** Where the arrow goes when it isn't the page before. */ onBack?: () => void; /** On a computer's screen: in columns, one column to read or fill in, or as the page itself says. */ wide?: 'cols' | 'read' | 'own'; children: ReactNode }) {
  const { t } = useStore(), { back } = useNav(), front = useContext(FrontContext), big = useWide(); useTitle(front ? '' : tabTitle ?? title);
  if (front && big) return <Front title={title} {...front}>{children}</Front>;
  if (front) return (
    <ScrollView testID="front" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 22, paddingBottom: 40 }}>
      <View style={s.between}><Head size={42} accessibilityRole="none">{APP_NAME}</Head><LangSwitch /></View>
      {front.install}
      <Head size={32}>{title}</Head>
      {children}
      <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 18, gap: 10 }}><Tx color={c.dim}>{t.cr.gateFree}</Tx><Button tone="plain" label={t.cr.gateSkip} onPress={front.skip} /></View>
      <Tx size={14} color={c.dim}>{t.legal}</Tx>
    </ScrollView>
  );
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: 10, paddingHorizontal: 8, minHeight: 62, borderBottomWidth: 1, borderBottomColor: c.line, ...(big ? { paddingHorizontal: 14 } : {}) }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={onBack ?? back} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center' }}><Tx size={34} style={{ lineHeight: 38 }}>‹</Tx></Pressable>
        <Head size={26} numberOfLines={1} style={{ flex: 1 }}>{title}</Head>{right}
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={big ? { padding: 28, paddingBottom: 56 } : { padding: 16, paddingBottom: 48 }}>{wide === 'cols' ? <Cols>{children}</Cols> : <View style={[{ gap: 24 }, wide === 'read' && { width: '100%', maxWidth: 760 }]}>{children}</View>}</ScrollView>
    </View>
  );
}
/** The first screen on a computer: what LastHit is on the left, the way in on the right. */
function Front({ title, skip, install, children }: { title: string; skip: () => void; install: ReactNode; children: ReactNode }) {
  const { t, snap } = useStore(), some = useMemo(() => meta(snap).picked.slice(0, 12).map((x) => heroById.get(x.id)!), [snap]);
  return (
    <ScrollView testID="front" keyboardShouldPersistTaps="handled" contentContainerStyle={{ minHeight: '100%', padding: 48, gap: 40, justifyContent: 'center', alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 1240, flexDirection: 'row', gap: 72, alignItems: 'flex-start' }}>
        <View style={{ flex: 1.15, gap: 26 }}>
          <View style={s.between}><Head size={76} accessibilityRole="none">{APP_NAME}</Head><LangSwitch /></View>
          <Tx size={24} style={{ maxWidth: 560 }}>{t.cr.frontWhat(snap.patch.latest)}</Tx>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, maxWidth: 650 }}>{some.map((h) => <Portrait key={h.id} hero={h} w={98} />)}</View>
          <View style={{ gap: 9 }}>{t.cr.frontList.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.hot }} /><Tx size={18}>{x}</Tx></View>)}</View>
          <View style={{ gap: 10, alignItems: 'flex-start' }}><Tx color={c.dim}>{t.cr.gateFree}</Tx><Button tone="plain" label={t.cr.gateSkip} onPress={skip} />{install}</View>
        </View>
        <View style={{ flex: 1, maxWidth: 520, backgroundColor: c.card, borderRadius: 22, padding: 30, gap: 20 }}><Head size={36}>{title}</Head>{children}</View>
      </View>
      <Tx size={14} color={c.dim}>{t.legal}</Tx>
    </ScrollView>
  );
}
/** What to show while there is nothing to show: loading, no server or an error. */
export function Status({ error, retry }: { error: string | null; retry: () => void }) {
  const { t } = useStore(), [slow, setSlow] = useState(false), waiting = CONNECTED && !error;
  useEffect(() => { setSlow(false); if (!waiting) return; const x = setTimeout(() => setSlow(true), 5000); return () => clearTimeout(x); }, [waiting]);
  if (!CONNECTED || error === 'off') return <NoData title={t.cr.offTitle} why={t.cr.offText} />;
  if (!error) return (
    <View testID="loading" style={{ gap: 12 }}>
      <Tx size={14} color={c.dim}>{slow ? t.cr.waking : t.cr.loading}</Tx>
      {[0.72, 0.5].map((w) => <View key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Waiting style={{ width: 64, height: 36, borderRadius: 7 }} /><View style={{ flex: 1, gap: 8 }}><Waiting style={{ width: `${100 * w}%`, height: 14, borderRadius: 7 }} /><Waiting style={{ width: `${60 * w}%`, height: 11, borderRadius: 6 }} /></View></View>)}
    </View>
  );
  return <Card><Tx bold>{error === 'net' ? t.cr.noNet : t.cr.err[error] ?? t.cr.err.server}</Tx>{error === 'none' ? null : <Button tone="plain" label={t.cr.retry} onPress={retry} />}</Card>;
}
/** Runs something on the server and keeps its error in words. `field` says which box it belongs to. */
export function useSend() {
  const { t } = useStore(), { go } = useNav(), { me } = useServer(), [busy, setBusy] = useState(false), [fail, setFail] = useState<{ code: string; text: string; field?: string; at?: number; more: ApiError['more'] } | null>(null), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = async <T,>(fn: () => Promise<T>, member = true): Promise<T | undefined> => {
    if (member && !me) { go({ k: 'account', act: true }); return; }
    setBusy(true); setFail(null);
    try { return await fn(); } catch (e) {
      const x = e instanceof ApiError ? e : new ApiError('server');
      if (alive.current) setFail({ code: x.code, text: x.code === 'badCode' && x.more.left !== undefined ? t.cr.codeLeft(x.more.left) : x.code === 'wait' ? t.cr.waitSec(x.more.wait ?? 60) : t.cr.err[x.code] ?? t.cr.err.server, field: x.field, at: x.at, more: x.more });
      // Never in silence: what belongs to a box is said there, the rest where everybody sees it.
      if (!x.field && x.code !== 'wait') say(t.cr.err[x.code] ?? t.cr.err.server, true);
      if (x.code === 'login') go({ k: 'account', act: true });
    } finally { if (alive.current) setBusy(false); }
  };
  const errorOf = (field: string) => (fail?.field === field ? fail.text : null);
  return { run, busy, fail, setFail, errorOf };
}
export const Fail = ({ text }: { text?: string | null }) => (text ? <Tx bold color={c.bad} accessibilityRole="alert">{text}</Tx> : null);
export const copy = (text: string) => Clipboard.setStringAsync(text);
/** Copies and says so. */
export function useCopy() { const { t } = useStore(); return (text: string) => copy(text).then((ok) => { if (ok === false) throw new Error('no'); say(t.say.copied); return true; }).catch(() => { say(t.say.copyFail, true); return false; }); }
export function CopyButton({ label, text }: { label: string; text: string }) {
  const { t } = useStore(), [done, setDone] = useState(false), put = useCopy();
  return <Button tone="plain" label={done ? t.cr.copied : label} onPress={async () => { if (await put(text)) { setDone(true); setTimeout(() => setDone(false), 2500); } }} />;
}
export const canShare = () => typeof navigator === 'undefined' || typeof document === 'undefined' || typeof (navigator as any).share === 'function';
/** The phone's own share sheet. If it can't open, the link goes to the clipboard, and either way it is said. */
export function useShare() {
  const { t } = useStore();
  return async (message: string, url: string) => {
    try { const r = await Share.share({ message: `${message}\n${url}` }); if (r?.action !== Share.dismissedAction) say(t.say.shared); }
    catch (e) { if ((e as Error)?.name === 'AbortError' || /cancel|abort/i.test(String((e as Error)?.message))) return; await copy(url).then(() => say(t.say.shareFail), () => say(t.say.copyFail, true)); }
  };
}
/** The link of a page behind a small icon. It is always copied and that is always shown; on a phone its share sheet opens too. */
export function useLink() {
  const put = useCopy(), [done, setDone] = useState(false), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const give = async (message: string, url: string) => {
    const kept = put(url), phone = Platform.OS !== 'web' || (canShare() && matchMedia('(pointer: coarse)').matches), sheet = phone ? Share.share({ message: `${message}\n${url}` }).catch(() => {}) : null;
    clearTimeout(timer.current); if (await kept) setDone(true); await sheet; timer.current = setTimeout(() => setDone(false), 6000);
  };
  return { done, give };
}
/** Under the icon: the link that was just copied. */
export const Copied = ({ url }: { url: string }) => { const { t } = useStore(); return <View testID="copied" accessibilityLiveRegion="polite" style={{ backgroundColor: c.raised, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon d="m5 12.5 4.5 4.5L19 7.5" size={20} color={c.good} /><Tx style={{ flex: 1 }}><Tx bold>{t.say.copied}</Tx>{` ${url.replace(/^https?:\/\//, '')}`}</Tx></View>; };
/** Opens another site, or says that it couldn't. */
export function useOpenFail() { const { t } = useStore(); return () => say(t.say.openFail, true); }
export function useOpen() { const fail = useOpenFail(); return (url: string) => { Linking.openURL(url).catch(fail); }; }
