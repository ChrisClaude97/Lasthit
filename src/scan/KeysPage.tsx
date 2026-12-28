import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { useStore } from '../store';
import { what } from '../timer';
import { c, Card, Chip, Row, Section, Tx } from '../ui';
import { ACTS, EMPTY, give, HANDS, KINDS, keyName, MORE, PAD, PAD_TIPS, pressed, RIVALS, sameKey, TIP_HANDS, usedByDota, withOver, type Act, type Hand, type TipHand } from './keys';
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
        style={({ pressed: p }) => ({ flex: 1, minHeight: 52, borderRadius: 12, borderWidth: 1.5, borderColor: hot ? c.hot : no ? c.bad : b ? c.line : 'transparent', backgroundColor: hot ? c.tint : c.raised, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, opacity: p ? 0.6 : 1 })}>
        {label ? <Tx size={13} color={c.dim} style={{ textAlign: 'center' }}>{label}</Tx> : null}<Tx size={b && !hot ? 16 : 14} bold={!!b || hot} color={hot ? c.hot : b ? c.ink : c.dim} style={{ textAlign: 'center' }}>{text}</Tx>
      </Pressable>
    );
  };
  const Below = <>{on ? <Row>{keys.b[on] ? <Chip label={k.clear} on={false} onPress={() => { setKeys(give(keys, on, null)); setOn(null); }} /> : null}<Chip label={k.cancel} on={false} onPress={() => setOn(null)} /></Row> : null}{note ? <Tx testID="key-note" bold size={14} color={c.all}>{note}</Tx> : null}</>;
  return { Cell, Below, setNote };
}
const Taken = ({ list }: { list: Act[] }) => { const { t, lang } = useStore(), { keys, bad } = useScan(); return <>{bad.map((a) => (keys.b[a] && list.includes(a) ? <Tx key={a} bold size={14} color={c.bad}>{t.ky.taken(keyName(keys.b[a]!, lang))}</Tx> : null))}</>; };
/** Each person's own keys, all in one place: rival by rival, what else can be marked, the row and the tips. A tap on one, then the key. */
export function KeysCard() {
  const { t } = useStore(), k = t.ky, { me } = useServer(), { keys, setKeys } = useScan(), { Cell, Below, setNote } = useChoose();
  const own = (list: Act[], name: (a: Act) => string) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map((a) => <View key={a} style={{ flexBasis: '30%', flexGrow: 1, minWidth: 100, flexDirection: 'row' }}><Cell a={a} label={name(a)} /></View>)}</View>;
  /** The number pad for everything. The other keys somebody chose for the row and the tips stay. */
  const pad = () => { const kept = Object.fromEntries([...HANDS, ...TIP_HANDS].flatMap((a) => (keys.b[a] && !Object.values(PAD).some((x) => sameKey(x, keys.b[a])) ? [[a, keys.b[a]]] : []))); setKeys(withOver(withOver({ ...keys, b: { ...kept, ...PAD } }), PAD_TIPS)); setNote(null); };
  return (
    <Section title={k.keys} note={me ? k.keysNote : k.keysGuest}>
      <Card testID="keys" style={{ gap: 10 }}>
        <Button tone="plain" label={k.usePad} onPress={pad} /><Tx size={14} color={c.dim}>{k.padNote}</Tx>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}><View style={{ width: 62 }} />{KINDS.map((x) => <Tx key={x} bold size={14} color={c.dim} style={{ flex: 1, textAlign: 'center' }}>{what(t, x)}</Tx>)}</View>
        {RIVALS.map((r) => <View key={r} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Tx bold size={15} style={{ width: 62 }}>{k.pos(r)}</Tx>{KINDS.map((x) => <Cell key={x} a={`${r}${x}`} />)}</View>)}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>{MORE.map((a) => <Cell key={a} a={a} label={k.act(a)} />)}</View>
        <Tx bold style={{ marginTop: 6 }}>{t.ov.keys}</Tx>{own(HANDS, (a) => t.ov.hands[a as Hand])}
        <Tx bold style={{ marginTop: 6 }}>{k.tipKeys}</Tx>{own(TIP_HANDS, (a) => k.tipHands[a as TipHand])}
        {Below}<Taken list={ACTS} />{Object.keys(keys.b).length ? <Button tone="plain" label={k.clearAll} onPress={() => setKeys({ ...keys, b: EMPTY.b })} /> : null}
        <View style={{ gap: 8, marginTop: 6 }}><Tx bold>{k.order}</Tx><Row><Chip label={k.byRole} on={!keys.bar} onPress={() => setKeys({ ...keys, bar: undefined })} /><Chip label={k.byBar} on={!!keys.bar} onPress={() => setKeys({ ...keys, bar: true })} /></Row><Tx size={14} color={c.dim}>{k.orderNote}</Tx></View>
      </Card>
    </Section>
  );
}
