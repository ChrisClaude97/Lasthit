import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { Pressable, View } from 'react-native';
import { useAlerts } from '../alerts';
import { site } from '../creators/api';
import { withLang } from '../language';
import { Button, CopyButton, Icon, Page, PATHS } from '../creators/parts';
import type { Strings } from '../i18n';
import { already, install, IPHONE, useInstall, type How } from '../install';
import { useNav } from '../nav';
import { useStore } from '../store';
import { say } from '../toast';
import { c, Card, Chip, Head, Tx } from '../ui';

const LOOKS: Partial<Record<How, string[]>> = {
  iphone: [PATHS.share, 'M5 4.5h14v15H5ZM12 8.5v7M8.5 12h7', 'm5 12.5 4.5 4.5L19 7.5'], android: ['M12 5.2v.1M12 12v.1M12 18.8v.1', 'M7 3h10v18H7ZM12 7.5v6M9.5 11l2.5 2.5 2.5-2.5', 'm5 12.5 4.5 4.5L19 7.5'],
};
const DOWN = 'M7 3h10v18H7ZM12 7.5v6.5M9.2 11.3 12 14l2.8-2.7';
const stepsOf = (x: Strings['gr']['put'], how: How | null) => (how === 'iphone' ? x.iphone : how === 'android' ? x.android : how === 'computer' ? x.computer : how === 'inside' ? x.inside : []);
/** Each step with the drawing of what they have to tap. */
type Kind = 'iphone' | 'android' | 'computer';
/** The kind of device this is, whatever its browser can do by itself. */
const kindOf = (how: How | null): Kind => (how === 'iphone' || how === 'android' || how === 'computer' ? how : IPHONE ? 'iphone' : typeof navigator !== 'undefined' && /Android/.test(navigator.userAgent) ? 'android' : 'computer');
const Steps = ({ how }: { how: How }) => { const { t } = useStore(), look = LOOKS[how]; return <View style={{ gap: 16 }}>{stepsOf(t.gr.put, how).map((s, i) => <View key={s} testID="step" style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>{look ? <View style={{ width: 48, height: 48, borderRadius: 13, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><Icon d={look[i]} size={26} color={c.hot} /></View> : <Head size={34} color={c.hot} style={{ width: 24 }}>{i + 1}</Head>}<Tx size={17} style={{ flex: 1 }}>{s}</Tx></View>)}</View>; };
let shown = false; const ears = new Set<() => void>(), sheet = (on: boolean) => { shown = on; ears.forEach((f) => f()); };
/** The browser's own question. */
const ask = (oops: string) => { sheet(false); install().catch(() => say(oops, true)); };
/** What gets installed and how to take it off, in words: "Install" alone doesn't say it. */
const What = ({ how }: { how: How }) => { const { t } = useStore(), w = t.ct.put, phone = how === 'iphone' || how === 'android' || (how === 'ask' && /Android/.test(navigator.userAgent)); return (
  <View testID="install-what" style={{ gap: 8 }}>
    <Tx bold>{w.whatTitle}</Tx>{w.what.map((x) => <View key={x} style={{ flexDirection: 'row', gap: 9 }}><Icon d="m5 12.5 4.5 4.5L19 7.5" size={18} color={c.good} /><Tx size={15} style={{ flex: 1 }}>{x}</Tx></View>)}
    <Tx size={14} color={c.dim}>{phone ? w.offPhone : w.offComputer}</Tx>
  </View>); };
/** The icon to put LastHit on the home screen. Gone once it is there. */
export function InstallButton({ label }: { label?: boolean }) {
  const { t } = useStore(), how = useInstall(), w = t.ct.put; if (!how) return null;
  return (
    <Pressable testID="install-icon" accessibilityRole="button" accessibilityLabel={w.title} onPress={() => sheet(true)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, minHeight: 46, minWidth: 46, borderRadius: 23, borderWidth: 1.5, borderColor: c.hot, paddingHorizontal: label ? 16 : 0, opacity: pressed ? 0.6 : 1 })}>
      <Icon d={DOWN} size={24} color={c.hot} />{label ? <Tx bold size={14} style={{ flexShrink: 1 }}>{w.title}</Tx> : null}
    </Pressable>
  );
}
/** Over whatever they were seeing, so they don't lose their place. */
export function InstallSheet() {
  const { t } = useStore(), on = useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => shown, () => false), how = useInstall(), x = t.gr.put; if (!on || !how) return null;
  return (
    <View testID="install-sheet" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'flex-end', alignItems: 'center' }}>
      <Pressable accessibilityLabel={x.close} onPress={() => sheet(false)} style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#050A1ECC' }} />
      <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 560, backgroundColor: c.raised, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 28, gap: 18 }}>
        <Head h={2} size={30}>{t.ct.put.title}</Head><What how={how} />{how === 'ask' ? <Button label={t.ct.put.go} onPress={() => ask(t.say.oops)} /> : <Steps how={how} />}
        {how === 'inside' ? <CopyButton label={t.cr.copyLink} text={withLang(site())} /> : how === 'computer' || how === 'ask' ? null : <Button label={x.ready} onPress={() => { already(); sheet(false); }} />}
        <Button tone="plain" label={x.close} onPress={() => sheet(false)} />{how === 'iphone' ? <Tx size={14} color={c.dim}>{x.again}</Tx> : null}
      </View>
    </View>
  );
}
/** The steps for this browser, one by one. It says which device it took this one for, and the steps of the others are one tap away: a guess can be wrong, and the phone may be the other one. */
export default function Install() {
  const { t } = useStore(), { back } = useNav(), how = useInstall(), x = t.gr.put, w = t.cs.put, own = kindOf(how), [kind, setKind] = useState<Kind>(own), other = kind !== own;
  return (
    <Page wide="read" title={t.ct.put.title}>
      <Tx size={18}>{x.why}</Tx><Card><What how={other || !how ? kind : how} /></Card>
      <View testID="which" style={{ gap: 8 }}><Tx bold>{w.which}</Tx><Tx size={14} color={c.dim}>{how === null ? w.here : w.guess(w.kinds[own])}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['iphone', 'android', 'computer'] as const).map((k) => <Chip key={k} label={w.kinds[k]} on={kind === k} onPress={() => setKind(k)} />)}</View></View>
      {other ? <Card style={{ gap: 14 }}><Tx size={14} color={c.dim}>{w.other}</Tx><Steps how={kind} />{kind === 'iphone' ? <Tx size={14} color={c.dim}>{x.again}</Tx> : null}</Card> : how === null ? <Card><Tx testID="installed" bold>{x.done}</Tx></Card> : how === 'ask' ? <Button label={t.ct.put.go} onPress={() => ask(t.say.oops)} /> : (
        <>
          <Card><Steps how={how} /></Card>
          {how === 'inside' ? <CopyButton label={t.cr.copyLink} text={withLang(site())} /> : how === 'computer' ? null : <Button tone="plain" label={x.ready} onPress={() => { already(); back(); }} />}
          {how === 'iphone' ? <Tx size={14} color={c.dim}>{x.again}</Tx> : null}
        </>
      )}
    </Page>
  );
}
const KEY = 'lh.install', REST = 14 * 86_400_000;
/** On the home screen of the website, only on phones, and never on top of another question. "Not now" rests for two weeks. */
export function InstallCard() {
  const { t } = useStore(), how = useInstall(), { card } = useAlerts(), [until, setUntil] = useState<number | null>(null), x = t.gr.put;
  useEffect(() => { AsyncStorage.getItem(KEY).catch(() => null).then((v) => setUntil(Number(v ?? 0))); }, []);
  if (!how || how === 'computer' || card || until === null || Date.now() < until) return null;
  const later = () => { const at = Date.now() + REST; setUntil(at); AsyncStorage.setItem(KEY, String(at)).catch(() => {}); };
  return <View testID="install-card"><Card style={{ gap: 10 }}><Tx bold size={18}>{t.ct.put.title}</Tx><Tx>{`${t.ct.put.hint} ${x.why}`}</Tx><View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}><Button label={t.ct.put.short} onPress={() => sheet(true)} /><Button tone="plain" label={x.later} onPress={later} /></View></Card></View>;
}
