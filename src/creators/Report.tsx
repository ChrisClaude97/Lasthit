import { useState } from 'react';
import { View } from 'react-native';
import { useStore } from '../store';
import { c, Card, Chip, Tx } from '../ui';
import { useServer } from './api';
import { Button, Fail, useSend } from './parts';

/** Reports a guide, a comment or a person. Always a person who decides. */
export default function Report({ kind, id, example }: { kind: 'guide' | 'comment' | 'user'; id: number | string; /** Only shows how it works: what it says at the end. Nothing is sent. */ example?: string }) {
  const { t } = useStore(), { call } = useServer(), { run, busy, fail } = useSend(), [open, setOpen] = useState(false), [done, setDone] = useState(false);
  if (done) return <Tx testID="reported" size={14} bold accessibilityLiveRegion="polite">{example ?? t.cr.reportThanks}</Tx>;
  if (!open) return <Button tone="plain" label={t.cr.report[kind]} onPress={() => setOpen(true)} />;
  const send = async (reason: string) => { if (example) return setDone(true); if (await run(() => call('POST', '/api/report', { kind, ref: id, reason }))) setDone(true); };
  return (
    <Card style={{ gap: 10 }}>
      <Tx size={14} color={c.dim}>{t.cr.report[kind]}</Tx><Tx bold>{t.cr.reportWhy}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, opacity: busy ? 0.6 : 1 }}>{Object.entries(t.cr.reasons).map(([k, label]) => <Chip key={k} label={label} onPress={() => { if (!busy) send(k); }} />)}</View>
      <Fail text={fail?.text} /><Button tone="plain" label={t.cr.cancel} onPress={() => setOpen(false)} />
    </Card>
  );
}
