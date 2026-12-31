import { Linking, View } from 'react-native';
import { WINDOWS, WINDOWS_V } from '../config';
import { Button } from '../creators/parts';
import { useNav } from '../nav';
import { host } from '../scan/eye';
import { useStore } from '../store';
import { c, Card, Tx } from '../ui';
import { useOver } from './Over';
import { freshShown, waiting } from './ready';

/** In the program's own window: whether the row is over the game and, if it isn't, the one thing to do about it. */
export function Ready({ wrong }: { /** Only when there is something to do. */ wrong?: boolean }) {
  const { t } = useStore(), w = t.ov.ready, { what, full, put, unhide } = useOver(), { go } = useNav(); const fine = what === null || (what !== undefined && waiting(what)); if (what === undefined || (wrong && fine)) return null; const color = what === null ? c.good : fine ? c.all : c.hot;
  return (
    <Card testID="over-ready" style={{ gap: 8, borderLeftWidth: 4, borderLeftColor: color }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View aria-hidden style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: color }} /><Tx testID="over-ready-t" bold size={17} style={{ flex: 1 }}>{what ? w.t[what] : w.on}</Tx></View>
      <Tx size={15}>{what ? w.why[what] : w.onWhy}</Tx>{full && what !== 'account' ? <Tx testID="over-full" size={14} color={c.dim}>{w.full}</Tx> : null}
      {what === 'account' ? <Button label={t.me.enter} onPress={() => go({ k: 'account' })} /> : what === 'off' ? <Button label={w.turnOn} onPress={() => put({ on: true })} /> : what === 'hidden' ? <Button label={w.unhide} onPress={unhide} /> : null}
    </Card>
  );
}
/** An older program than the one offered today. Said only with no match being followed: in a game, nothing about versions. */
export function Newer() {
  const { t } = useStore(), w = t.ov.ready, { what } = useOver(); if (!host || !freshShown(host.v, WINDOWS_V, what)) return null;
  return <Card testID="over-newer" style={{ gap: 8 }}><Tx bold>{w.fresh(WINDOWS_V)}</Tx><Tx size={14} color={c.dim}>{w.freshNote}</Tx><Button tone="plain" label={t.ky.winGet} onPress={() => Linking.openURL(WINDOWS)} /></Card>;
}
