import { useState } from 'react';
import { View } from 'react-native';
import { Button } from '../creators/parts';
import { drafts } from '../draftText';
import { Duel } from '../screens/Compare';
import { heroById, useStore } from '../store';
import { Section } from '../ui';
import { Whole } from '../Whole';

/** Comparing two heroes without leaving Selection: the one they would pick against the first enemy, or their first two options. Any of the two changes with a tap. */
export function OneOnOne({ mine, foes, pos }: { /** Their hero, or the ones suggested, best first. */ mine: number[]; foes: number[]; pos: number }) {
  const { lang } = useStore(), w = drafts[lang].oneOnOne, [open, setOpen] = useState(false), [own, setOwn] = useState<{ a?: number; b?: number }>({}), a = own.a ?? mine[0], b = own.b ?? [...foes, ...mine].find((x) => x !== a), A = heroById.get(a), B = b ? heroById.get(b) : undefined;
  if (!A) return null;
  return (
    <Section title={w.title}>
      <View testID="one-on-one" style={{ gap: 14, maxWidth: 900 }}>
        <Button tone="plain" label={open ? w.close : B ? w.open(A.name, B.name) : w.pick} onPress={() => setOpen(!open)} />
        {open ? <Whole><Duel a={a} b={b} pos={pos} list={[...new Set([...mine, ...foes])]} put={(x) => setOwn({ a, b, ...x })} /></Whole> : null}
      </View>
    </Section>
  );
}
