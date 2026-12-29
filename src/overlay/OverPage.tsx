import { Linking, View } from 'react-native';
import { WINDOWS } from '../config';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { PlanCard } from '../creators/PlanUI';
import { doorText } from '../doorText';
import { useNav } from '../nav';
import { host, KEYBOARD } from '../scan/eye';
import { useScan } from '../scan/scan';
import { useStore } from '../store';
import { c, Card, Head, Tx } from '../ui';
import { Cols, Full } from '../wide';
import { Newer } from './Ready';
import { Works } from './Works';

/** Whether LastHit works on this computer and what is missing. The program is downloaded here and nowhere else. */
export function OverPage() {
  const { t, lang } = useStore(), w = t.ov, { state, stop } = useScan(), over = !!host?.over, { me } = useServer(), { go } = useNav(), q = doorText[lang].over, ready = !!host || (!!me && KEYBOARD);
  return (
    <Cols whole>
      <PlanCard only />
      {over ? <Full style={{ gap: 12 }}><Works /><Newer /></Full> : (
        <Card testID="over-steps" style={{ gap: 12 }}>
          <Head h={2} size={24}>{t.ky.win}</Head>{host ? <Tx testID="over-only" bold color={c.all}>{w.old(host.v)}</Tx> : <><Tx size={15}>{t.ky.winNote}</Tx>{w.steps.map((x, i) => <View key={x} style={{ flexDirection: 'row', gap: 10 }}><Tx bold color={c.hot}>{`${i + 1}`}</Tx><Tx size={15} style={{ flex: 1 }}>{x}</Tx></View>)}</>}
          {ready ? null : <View testID="over-door" style={{ gap: 10 }}><Tx bold>{me ? q.pc : q.need}</Tx>{me ? null : <Button label={q.enter} onPress={() => go({ k: 'account', act: true })} />}</View>}
          <Tx testID="over-valve" size={15} bold>{w.valve}</Tx>
          {WINDOWS && me ? <><Button label={t.ky.winGet} onPress={() => Linking.openURL(WINDOWS)} /><Tx size={14} color={c.dim}>{t.ky.winSafe}</Tx></> : null}
          {!host && state !== 'off' ? <><Tx testID="over-twice" size={14} bold color={c.all}>{w.twice}</Tx><Button tone="plain" label={w.stopHere} onPress={stop} /></> : null}
        </Card>
      )}
      <Card testID="over-notice" style={{ gap: 8 }}><Head h={2} size={22}>{w.notice}</Head><Tx size={15}>{w.safe}</Tx><Tx size={15}>{w.noticeText}</Tx>{over ? <Tx testID="over-valve" size={15} bold>{w.valve}</Tx> : null}</Card>
    </Cols>
  );
}
