import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useAlerts } from '../alerts';
import { site } from '../creators/api';
import { Button, CopyButton, Page } from '../creators/parts';
import { already, install, useInstall } from '../install';
import { useNav } from '../nav';
import { useStore } from '../store';
import { say } from '../toast';
import { c, Card, Head, Tx } from '../ui';

/** The steps for this browser, one by one. */
export default function Install() {
  const { t } = useStore(), { back } = useNav(), how = useInstall(), x = t.gr.put, steps = how === 'iphone' ? x.iphone : how === 'android' ? x.android : how === 'computer' ? x.computer : how === 'inside' ? x.inside : [];
  return (
    <Page title={x.title}>
      <Tx size={18}>{x.why}</Tx>
      {how === null ? <Card><Tx testID="installed" bold>{x.done}</Tx></Card> : how === 'ask' ? <Button label={x.now} onPress={() => { install().catch(() => say(t.say.oops, true)); }} /> : (
        <>
          <Card style={{ gap: 16 }}>{steps.map((s, i) => <View key={s} testID="step" style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}><Head size={34} accessibilityRole="none" color={c.hot} style={{ width: 24 }}>{i + 1}</Head><Tx style={{ flex: 1 }}>{s}</Tx></View>)}</Card>
          {how === 'inside' ? <CopyButton label={t.cr.copyLink} text={site()} /> : how === 'computer' ? null : <Button tone="plain" label={x.ready} onPress={() => { already(); back(); }} />}
          {how === 'iphone' ? <Tx size={14} color={c.dim}>{x.again}</Tx> : null}
        </>
      )}
    </Page>
  );
}
const KEY = 'lh.install', REST = 14 * 86_400_000;
/** On the home screen of the website, only on phones, and never on top of another question. "Not now" rests for two weeks. */
export function InstallCard() {
  const { t } = useStore(), { go } = useNav(), how = useInstall(), { card } = useAlerts(), [until, setUntil] = useState<number | null>(null), x = t.gr.put;
  useEffect(() => { AsyncStorage.getItem(KEY).catch(() => null).then((v) => setUntil(Number(v ?? 0))); }, []);
  if (!how || how === 'computer' || card || until === null || Date.now() < until) return null;
  const later = () => { const at = Date.now() + REST; setUntil(at); AsyncStorage.setItem(KEY, String(at)).catch(() => {}); };
  return <View testID="install-card"><Card style={{ gap: 10 }}><Tx bold size={18}>{x.title}</Tx><Tx>{x.why}</Tx><View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>{how === 'ask' ? <Button label={x.now} onPress={() => { install().catch(() => {}); }} /> : <Button label={x.see} onPress={() => go({ k: 'install' })} />}<Button tone="plain" label={x.later} onPress={later} /></View></Card></View>;
}
