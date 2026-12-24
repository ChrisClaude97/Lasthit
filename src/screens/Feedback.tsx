import { useState } from 'react';
import { View } from 'react-native';
import { Portrait } from '../art';
import { CONNECTED, useServer } from '../creators/api';
import { Button, Fail, Field, Page, useSend } from '../creators/parts';
import { useNav } from '../nav';
import { heroById, useStore } from '../store';
import { c, Card, Chip, Tx } from '../ui';

export interface About { hero?: number; tab?: number }
type Kind = 'error' | 'idea';
/** For the owner to read. It carries which page they were on and how old the numbers were, so nobody has to explain that. */
export default function Feedback({ kind: first, about = {} }: { kind: Kind; about?: About }) {
  const { t, lang, snap } = useStore(), { call } = useServer(), { run, busy, fail, errorOf } = useSend(), g = t.gr, [kind, setKind] = useState<Kind>(first), [text, setText] = useState(''), [email, setEmail] = useState(''), [done, setDone] = useState(false), hero = heroById.get(about.hero ?? 0);
  const send = async () => { if (await run(() => call('POST', '/api/feedback', { kind, text, lang, email: email.trim(), about: { ...about, patch: snap.patch.latest, data: snap.generatedAt } }), false)) { setDone(true); setText(''); } };
  return (
    <Page wide="read" title={g.fbTitle}>
      {hero ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Portrait hero={hero} w={72} /><Tx bold style={{ flex: 1 }}>{g.fbAbout(`${hero.name}${about.tab === undefined ? '' : `, ${t.tabs[about.tab]}`}`)}</Tx></View> : null}
      {!CONNECTED ? <Card><Tx>{g.fbOff}</Tx></Card> : done ? <Card style={{ gap: 12 }}><Tx testID="thanks" bold size={18}>{g.fbThanks}</Tx><Button tone="plain" label={g.fbAgain} onPress={() => setDone(false)} /></Card> : (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{(['error', 'idea'] as Kind[]).map((k) => <Chip key={k} label={g.fbKinds[k]} on={kind === k} onPress={() => setKind(k)} />)}</View>
          <Field label={g.fbAsk[kind]} value={text} onChangeText={setText} placeholder={g.fbHint[kind]} multiline maxLength={1000} note={g.fbNote} error={errorOf('text')} />
          <Field label={g.fbEmail} value={email} onChangeText={setEmail} note={g.fbEmailNote} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" inputMode="email" maxLength={254} error={errorOf('email')} />
          {fail && !fail.field ? <Fail text={fail.text} /> : null}<Button label={g.fbSend} busy={busy} disabled={text.trim().length < 5} onPress={send} />
        </>
      )}
    </Page>
  );
}
/** At the end of every tab of a guide. */
export function GuideFeedback({ hero, tab }: { hero: number; tab: number }) {
  const { t } = useStore(), { go } = useNav(); if (!CONNECTED) return null;
  return (
    <View style={{ gap: 10, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 18 }}>
      <Button tone="plain" label={t.gr.wrong} onPress={() => go({ k: 'feedback', kind: 'error', about: { hero, tab } })} /><Button tone="plain" label={t.gr.idea} onPress={() => go({ k: 'feedback', kind: 'idea', about: { hero, tab } })} />
    </View>
  );
}
