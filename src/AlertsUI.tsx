import { Platform, Pressable, Switch, View } from 'react-native';
import { useAlerts } from './alerts';
import { Button } from './creators/parts';
import { useServer } from './creators/api';
import { KINDS } from './notify';
import { useNav } from './nav';
import { FIRST_INSTALL, phone } from './phone';
import { useStore } from './store';
import { say } from './toast';
import { c, Card, Head, s, Section, Tx } from './ui';

const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;
export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return <Switch accessibilityLabel={label} value={on} onValueChange={onChange} trackColor={{ true: c.hot, false: c.line }} thumbColor={c.ink} ios_backgroundColor={c.line} {...(Platform.OS === 'web' ? { activeThumbColor: c.ink } : {})} />;
}
/** Our question, over the page. It says what for, and how to turn it off. */
export function AskSheet() {
  const { t } = useStore(), { ask, allow, close } = useAlerts(); if (!ask) return null;
  return (
    <View testID="ask-alerts" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#04161ACC', justifyContent: 'flex-end' }}>
      <View accessibilityViewIsModal style={{ backgroundColor: c.raised, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 20, paddingBottom: 28, gap: 12 }}>
        <Head h={2} size={30}>{t.push.askTitle}</Head><Tx size={17}>{ask.why === 'follow' ? t.push.askFollow(ask.name ?? '') : t.push.askFav}</Tx><Tx size={14} color={c.dim}>{t.push.askRules}</Tx>
        <Button label={t.push.yes} onPress={() => allow()} /><Button tone="plain" label={t.push.no} onPress={close} />
      </View>
    </View>
  );
}
/** The same question for who chose heroes on the first open. It waits on the home screen and never comes back after "Not now". */
export function AskCard() {
  const { t } = useStore(), { card, allow, refuse } = useAlerts(); if (!card) return null;
  return <View testID="ask-card"><Card style={{ gap: 10 }}><Tx bold size={18}>{t.push.askTitle}</Tx><Tx>{t.push.askFav}</Tx><Tx size={14} color={c.dim}>{t.push.askRules}</Tx><View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}><Button label={t.push.yes} onPress={() => allow()} /><Button tone="plain" label={t.push.no} onPress={refuse} /></View></Card></View>;
}
/** What they want to get is the same everywhere and can always be chosen. Whether it arrives is up to each device, and that is said apart, on top. */
export function AlertsSettings() {
  const { t, lang } = useStore(), a = useAlerts(), { me } = useServer(), { go } = useNav(), p = t.push, q = a.choice.quiet, some = KINDS.some((k) => a.choice[k]);
  const step = (i: 0 | 1, w: string) => {
    const move = (d: number) => { const next: [number, number] = [...q!]; next[i] = (next[i] + d + 24) % 24; if (next[0] !== next[1]) a.set({ quiet: next }); };
    const key = (d: number, label: string) => <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => move(d)} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx size={22} bold style={{ lineHeight: 28 }}>{d < 0 ? '−' : '+'}</Tx></Pressable>;
    return <View style={s.between}><Tx>{w}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{key(-1, p.earlier(w))}<Head size={24} style={{ width: 62, textAlign: 'center' }}>{hour(q![i])}</Head>{key(1, p.later(w))}</View></View>;
  };
  // Nothing is on until they say yes: the first switch they turn on asks for the permission, and without it stays off. An account's choice also counts for its other devices.
  const turn = async (k: (typeof KINDS)[number], v: boolean) => { if (v && a.available && !a.on && (a.may !== 'no' || !me)) { if (await a.allow(k)) return; if (!me) return say(p.notAllowed, true); } a.set({ [k]: v }); };
  const device = FIRST_INSTALL ? <><Tx testID="push-install">{p.firstInstall}</Tx><Button label={t.gr.put.add} onPress={() => go({ k: 'install' })} /></>
    : !a.available ? <Tx>{Platform.OS === 'web' ? p.browser : p.notYet}</Tx>
      : a.may === 'no' ? <><Tx>{phone?.settings ? p.blocked : p.blockedWeb}</Tx>{phone?.settings ? <Button tone="plain" label={p.openPhone} onPress={() => phone?.settings?.()} /> : null}</>
        : a.on ? <><Tx testID="push-on" bold>{some ? p.isOn : p.isNone}</Tx><Button tone="plain" label={p.turnOff} onPress={a.off} /></>
          : <><Tx testID="push-off">{p.isOff}</Tx><Button label={p.turnOn} onPress={() => a.allow()} /></>;
  return (
    <Section title={p.title} note={p.intro}>
      <Card testID="push-device" style={{ gap: 10 }}>{device}</Card>
      <Card style={{ gap: 16 }}>
        <Tx bold size={18}>{p.what}</Tx>
        {KINDS.map((k) => (
          <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}><Tx bold>{p.kinds[k].name}</Tx><Tx size={14} color={c.dim}>{p.kinds[k].what}</Tx><Tx size={14} color={c.dim}>{`${p.example}: ${lang === 'es' ? `«${p.kinds[k].ex}»` : `“${p.kinds[k].ex}”`}`}</Tx></View>
            <Toggle label={p.kinds[k].name} on={a.choice[k]} onChange={(v) => turn(k, v)} />
          </View>
        ))}
        {/* With everything off there is nothing to silence, and a switch that shows as on would say otherwise. */}
        {some ? <View style={s.between}><View style={{ flex: 1, paddingRight: 12, gap: 2 }}><Tx bold>{p.night}</Tx><Tx size={14} color={c.dim}>{q ? p.nightWhat(hour(q[0]), hour(q[1])) : p.nightOff}</Tx></View><Toggle label={p.night} on={!!q} onChange={(v) => a.set({ quiet: v ? [22, 8] : null })} /></View> : null}
        {some && q ? <>{step(0, p.from)}{step(1, p.to)}</> : null}
        <Tx testID="push-saved" size={14} color={c.dim}>{me ? p.savedMe : p.savedHere}</Tx>
      </Card>
      {a.failed ? <Tx size={14} color={c.bad}>{p.failed}</Tx> : null}
      {a.available ? <Tx size={14} color={c.dim}>{p.privacy}</Tx> : null}
    </Section>
  );
}
