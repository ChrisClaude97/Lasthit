import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { WINDOWS_V } from '../config';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { useNav } from '../nav';
import { host, lastLook } from '../scan/eye';
import { useScan } from '../scan/scan';
import { useStore } from '../store';
import { mmss, useMatch } from '../timer';
import { clockOf } from '../timings';
import { say } from '../toast';
import { c, Card, Head, Tx } from '../ui';
import { useOver } from './Over';
import { older } from './ready';

/** Fine, waiting for the match, or something to put right. */
type Is = 'ok' | 'wait' | 'bad';
/** Whether LastHit works on this computer, one line for each thing it needs, and what to do about the ones that fail. In the program's own window only. */
export function Works() {
  const { t, lang, foes } = useStore(), w = t.ov.works, r = t.ov.ready, { me } = useServer(), { what, full, game, o, put, hid, unhide, test } = useOver(), { found, why, fail, lost, recheck } = useScan(), { match, setup } = useMatch(), { go } = useNav(), [, again] = useState(0);
  useEffect(() => { const id = setInterval(() => again((n) => n + 1), 2000); return () => clearInterval(id); }, []);
  const at = lastLook(), ago = at ? Math.round((Date.now() - at) / 1000) : null, on = !!game?.on, seen = found?.ids.filter(Boolean).length ?? 0, fresh = ago !== null && ago < 60, old = !!host && older(host.v, WINDOWS_V);
  const rows: [k: keyof typeof w.t, is: Is, note: string][] = [
    ['program', old ? 'bad' : 'ok', old ? w.old(host?.v ?? '', WINDOWS_V) : w.last(host?.v ?? '')],
    ['game', on ? 'ok' : 'bad', on ? w.size(game!.w, game!.h) : r.why.game],
    ['session', me ? 'ok' : 'bad', me ? me.name : r.why.account],
    ['overlay', !me || !o.on || hid ? 'bad' : full ? 'wait' : 'ok', !o.on ? r.why.off : hid ? r.why.hidden : full ? r.full : me ? w.ready : w.after],
    ['screen', why === 'black' ? 'bad' : fail ? 'bad' : fresh ? 'ok' : 'wait', why === 'black' ? r.why.black : fail ? w.failed : ago === null ? w.never : w.ago(ago)],
    ['match', match && found && !lost ? 'ok' : 'wait', match && found ? (lost ? t.ov.lostHere : w.match(seen, mmss(clockOf(match, Date.now())))) : r.why.match],
    ['voice', setup.voice ? 'ok' : 'wait', setup.voice ? w.voiceOn : w.voiceOff],
    ['steam', me?.dota ? 'ok' : 'wait', me?.dota ? w.steamOn : w.steamOff],
  ];
  const bad = rows.filter((x) => x[1] === 'bad').length, hue: Record<Is, string> = { ok: c.good, wait: c.all, bad: c.bad }, sign: Record<Is, string> = { ok: '\u2713', wait: '\u2026', bad: '\u00D7' };
  return (
    <Card testID="over-ready" style={{ gap: 10, borderLeftWidth: 4, borderLeftColor: bad ? c.bad : c.good }}>
      <View style={{ gap: 2 }}><Head h={2} size={24}>{w.title}</Head><Tx testID="over-ready-t" bold color={bad ? c.bad : c.good}>{bad ? w.left(bad) : what ? r.t[what] : what === null ? r.on : w.checking}</Tx></View>
      {rows.map(([k, is, note]) => (
        <View key={k} testID={`works-${k}`} accessibilityLabel={`${w.t[k]}: ${w.is[is]}. ${note}`} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
          <View aria-hidden style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: hue[is], alignItems: 'center', justifyContent: 'center' }}><Tx fixed bold size={14} color={hue[is]} style={{ lineHeight: 18 }}>{sign[is]}</Tx></View>
          <View style={{ flex: 1 }}><Tx bold>{w.t[k]}</Tx><Tx size={14} color={is === 'bad' ? c.ink : c.dim}>{note}</Tx></View>
        </View>
      ))}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Button label={w.try} onPress={() => { if (on) { test(); say(w.tried); } else say(r.why.game); }} /><Button tone="plain" label={w.again} onPress={() => { recheck(); again((n) => n + 1); say(w.done); }} />
        {!me ? <Button tone="plain" label={t.me.enter} onPress={() => go({ k: 'account' })} /> : !o.on ? <Button tone="plain" label={r.turnOn} onPress={() => put({ on: true })} /> : hid ? <Button tone="plain" label={r.unhide} onPress={unhide} /> : null}
      </View>
    </Card>
  );
}
