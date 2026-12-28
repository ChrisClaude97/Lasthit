import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { useStore } from '../store';
import { what } from '../timer';
import { c, Card, Chip, Head, Row, Section, Tx } from '../ui';
import { ForWindows } from './Auto';
import { ACTS, EMPTY, give, HANDS, KINDS, keyName, MORE, PAD, pressed, RIVALS, sameKey, TIP_HANDS, usedByDota, type Act } from './keys';
import { useScan } from './scan';

/** Choosing a key: a tap on what it does, then the key. */
function useChoose() {
  const { t, lang } = useStore(), k = t.ky, { keys, setKeys, bad, listen } = useScan(), [on, setOn] = useState<Act | null>(null), [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!on) { listen(null); return; }
    listen((e) => {
      if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(e.key)) return true; if (e.key === 'Escape') { setOn(null); return true; }
      const b = pressed(e); if (!b) { setNote(k.cant); return true; } if (b.shift && b.code.startsWith('Numpad')) { setNote(k.shiftPad); return true; }
      setKeys(give(keys, on, b)); setNote(usedByDota(b) ? k.dota(keyName(b, lang)) : null); setOn(null); return true;
    });
    return () => listen(null);
  }, [on, keys, listen, setKeys, k, lang]);
  const Cell = ({ a, label }: { a: Act; label?: string }) => {
    const b = keys.b[a], hot = on === a, no = bad.includes(a), text = hot ? k.press : b ? keyName(b, lang) : k.none;
    return (
      <Pressable testID={`key-${a}`} accessibilityRole="button" accessibilityLabel={k.a11y(k.act(a), text)} aria-pressed={hot} onPress={() => { setNote(null); setOn(hot ? null : a); }}
        style={({ pressed: p }) => ({ flex: 1, minHeight: 52, borderRadius: 12, borderWidth: 1.5, borderColor: hot ? c.hot : no ? c.bad : b ? c.line : 'transparent', backgroundColor: hot ? '#3A1A10' : c.raised, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, opacity: p ? 0.6 : 1 })}>
        {label ? <Tx size={13} color={c.dim} style={{ textAlign: 'center' }}>{label}</Tx> : null}<Tx size={b && !hot ? 16 : 14} bold={!!b || hot} color={hot ? c.hot : b ? c.ink : c.dim} style={{ textAlign: 'center' }}>{text}</Tx>
      </Pressable>
    );
  };
  const Below = <>{on ? <Row>{keys.b[on] ? <Chip label={k.clear} on={false} onPress={() => { setKeys(give(keys, on, null)); setOn(null); }} /> : null}<Chip label={k.cancel} on={false} onPress={() => setOn(null)} /></Row> : null}{note ? <Tx testID="key-note" bold size={14} color={c.all}>{note}</Tx> : null}</>;
  return { Cell, Below, setNote };
}
const Taken = ({ list }: { list: Act[] }) => { const { t, lang } = useStore(), { keys, bad } = useScan(); return <>{bad.map((a) => (keys.b[a] && list.includes(a) ? <Tx key={a} bold size={14} color={c.bad}>{t.ky.taken(keyName(keys.b[a]!, lang))}</Tx> : null))}</>; };
/** Some of the keys on their own, for another page. */
export function KeyCells<A extends Act>({ list, names }: { list: A[]; names: (a: A) => string }) {
  const { Cell, Below } = useChoose(); return <><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map((a) => <View key={a} style={{ flexBasis: '30%', flexGrow: 1, minWidth: 100, flexDirection: 'row' }}>{Cell({ a, label: names(a) })}</View>)}</View>{Below}<Taken list={list} /></>;
}
/** Each person's own keys: rival by rival, and what else can be marked. A tap on one, then the key. */
export function KeysPage() {
  const { t } = useStore(), k = t.ky, { me } = useServer(), { keys, setKeys } = useScan(), { Cell, Below, setNote } = useChoose();
  return (
    <View testID="keys" style={{ gap: 22 }}>
      <ForWindows />
      <Section title={k.keys} note={me ? k.keysNote : k.keysGuest}>
        <Card style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}><View style={{ width: 62 }} />{KINDS.map((x) => <Tx key={x} bold size={14} color={c.dim} style={{ flex: 1, textAlign: 'center' }}>{what(t, x)}</Tx>)}</View>
          {RIVALS.map((r) => <View key={r} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Tx bold size={15} style={{ width: 62 }}>{k.pos(r)}</Tx>{KINDS.map((x) => <Cell key={x} a={`${r}${x}`} />)}</View>)}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>{MORE.map((a) => <Cell key={a} a={a} label={k.act(a)} />)}</View>
          {Below}<Taken list={ACTS} />
        </Card>
        <Card style={{ gap: 10 }}><Button tone="plain" label={k.usePad} onPress={() => { setKeys({ ...keys, b: { ...Object.fromEntries([...HANDS, ...TIP_HANDS].flatMap((a) => (keys.b[a] && !Object.values(PAD).some((x) => sameKey(x, keys.b[a])) ? [[a, keys.b[a]]] : []))), ...PAD } }); setNote(null); }} /><Tx size={14} color={c.dim}>{k.padNote}</Tx>{Object.keys(keys.b).length ? <Button tone="plain" label={k.clearAll} onPress={() => setKeys({ ...keys, b: EMPTY.b })} /> : null}</Card>
      </Section>
      <Card style={{ gap: 10 }}><Head h={2} size={22}>{k.order}</Head><Row><Chip label={k.byRole} on={!keys.bar} onPress={() => setKeys({ ...keys, bar: undefined })} /><Chip label={k.byBar} on={!!keys.bar} onPress={() => setKeys({ ...keys, bar: true })} /></Row><Tx size={14} color={c.dim}>{k.orderNote}</Tx></Card>
    </View>
  );
}
