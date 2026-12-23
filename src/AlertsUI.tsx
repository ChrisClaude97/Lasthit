import { Platform, Pressable, Switch, View } from 'react-native';
import { useAlerts } from './alerts';
import { Button } from './creators/parts';
import { KINDS, type Kind } from './notify';
import { useNav } from './nav';
import { FIRST_INSTALL, phone } from './phone';
import { useStore } from './store';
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
        <Head size={30}>{t.push.askTitle}</Head><Tx size={17}>{ask.why === 'follow' ? t.push.askFollow(ask.name ?? '') : t.push.askFav}</Tx><Tx size={14} color={c.dim}>{t.push.askRules}</Tx>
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
export function AlertsSettings() {
  const { t } = useStore(), a = useAlerts(), { go } = useNav(), p = t.push, q = a.choice.quiet;
  if (FIRST_INSTALL) return <Section title={p.title} note={p.intro}><Card style={{ gap: 10 }}><Tx testID="push-install">{p.firstInstall}</Tx><Button label={t.gr.put.see} onPress={() => go({ k: 'install' })} /></Card></Section>;
  if (!a.available) return <Section title={p.title}><Tx color={c.dim}>{Platform.OS === 'web' ? p.browser : p.notYet}</Tx></Section>;
  const flip = (k: Kind) => (v: boolean) => { if (a.on) a.set({ [k]: v }); else if (v) a.allow(k); };
  const Step = ({ i, w }: { i: 0 | 1; w: string }) => {
    const move = (d: number) => { const next: [number, number] = [...q!]; next[i] = (next[i] + d + 24) % 24; if (next[0] !== next[1]) a.set({ quiet: next }); };
    const Key = ({ d, label }: { d: number; label: string }) => <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => move(d)} style={({ pressed }) => ({ width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx size={22} bold style={{ lineHeight: 28 }}>{d < 0 ? '−' : '+'}</Tx></Pressable>;
    return <View style={s.between}><Tx>{w}</Tx><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Key d={-1} label={p.earlier(w)} /><Head size={24} accessibilityRole="none" style={{ width: 62, textAlign: 'center' }}>{hour(q![i])}</Head><Key d={1} label={p.later(w)} /></View></View>;
  };
  return (
    <Section title={p.title} note={p.intro}>
      {a.may === 'no' ? <Card style={{ gap: 10 }}><Tx>{phone?.settings ? p.blocked : p.blockedWeb}</Tx>{phone?.settings ? <Button tone="plain" label={p.openPhone} onPress={() => phone?.settings?.()} /> : null}</Card> : (
        <>
          <Card style={{ gap: 16 }}>
            {KINDS.map((k) => (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, gap: 2 }}><Tx bold>{p.kinds[k].name}</Tx><Tx size={14} color={c.dim}>{p.kinds[k].what}</Tx><Tx size={14} color={c.dim}>{`${p.example}: «${p.kinds[k].ex}»`}</Tx></View>
                <Toggle label={p.kinds[k].name} on={a.on && a.choice[k]} onChange={flip(k)} />
              </View>
            ))}
            {a.on ? null : <Button label={p.turnOn} onPress={() => a.allow()} />}
          </Card>
          {a.on ? (
            <Card style={{ gap: 12 }}>
              <View style={s.between}><View style={{ flex: 1, paddingRight: 12, gap: 2 }}><Tx bold>{p.night}</Tx><Tx size={14} color={c.dim}>{q ? p.nightWhat(hour(q[0]), hour(q[1])) : p.nightOff}</Tx></View><Toggle label={p.night} on={!!q} onChange={(v) => a.set({ quiet: v ? [22, 8] : null })} /></View>
              {q ? <><Step i={0} w={p.from} /><Step i={1} w={p.to} /></> : null}
            </Card>
          ) : null}
          {a.failed ? <Tx size={14} color={c.bad}>{p.failed}</Tx> : null}
          <Tx size={14} color={c.dim}>{p.privacy}</Tx>
        </>
      )}
    </Section>
  );
}
