import { useState } from 'react';
import { Platform, View } from 'react-native';
import { AlertsSettings } from '../AlertsUI';
import { CONNECTED, useServer } from '../creators/api';
import { Button, Check, Page } from '../creators/parts';
import LangSwitch from '../LangSwitch';
import { useInstall } from '../install';
import { useNav } from '../nav';
import { useStore } from '../store';
import { paint, themeNow, type Theme } from '../look';
import { c, Chip, Row, s, Tx } from '../ui';

/** Dark or light. Dark is how everybody starts. */
function Colors() {
  const { lang } = useStore(), [on, set] = useState<Theme>(themeNow), w = lang === 'es' ? { t: 'Tema', dark: 'Oscuro', light: 'Claro' } : { t: 'Theme', dark: 'Dark', light: 'Light' };
  return <View testID="colors" style={s.between}><Tx bold size={18}>{w.t}</Tx><Row>{(['dark', 'light'] as const).map((k) => <Chip key={k} label={w[k]} on={on === k} onPress={() => { paint(k, true); set(k); }} />)}</Row></View>;
}

export default function Settings() {
  const { t, lang, both, setBoth } = useStore(), { go, section } = useNav(), how = useInstall(), { me, state } = useServer();
  return (
    <Page title={t.me.settings}>
      <View style={s.between}><Tx bold size={18}>{t.lang}</Tx><LangSwitch /></View>
      {Platform.OS === 'web' ? <Colors /> : null}
      {lang === 'es' ? <View testID="both-names" style={{ gap: 2 }}><Check label={t.cl.both} on={both} onPress={() => setBoth(!both)} /><Tx size={14} color={c.dim}>{t.cl.bothNote}</Tx></View> : null}
      <View style={{ gap: 10 }}>
        {CONNECTED ? <><Tx testID="sync-note" size={14} color={c.dim}>{me ? t.say.syncOn(me.name) : state === 'ok' ? t.say.syncOff : state === 'wait' ? t.say.syncWait : t.say.syncFail}</Tx><Button label={me ? t.cr.account : t.me.enter} onPress={() => go({ k: 'account' })} /></> : null}
        <Button tone="plain" label={t.cr.changeHeroes} onPress={() => go({ k: 'picks' })} />
      </View>
      <AlertsSettings />
      <View style={{ gap: 10 }}>
        {how ? <Button tone="plain" label={t.gr.put.title} onPress={() => go({ k: 'install' })} /> : null}{me?.steam ? <Button tone="plain" label={me.dota ? t.ten.title : t.ten.acc.connect} onPress={() => go({ k: 'summary' })} /> : null}
        <Button tone="plain" label={t.gr.news} onPress={() => go({ k: 'news' })} /><Button tone="plain" label={t.data} onPress={() => section(5)} />
        {CONNECTED ? <><Button tone="plain" label={t.gr.invite} onPress={() => go({ k: 'invite' })} /><Button tone="plain" label={t.gr.idea} onPress={() => go({ k: 'feedback', kind: 'idea' })} /></> : null}
        <Button tone="plain" label={t.gr.legal} onPress={() => go({ k: 'legal', doc: 'about' })} />
      </View>
    </Page>
  );
}
