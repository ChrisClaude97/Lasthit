import { View } from 'react-native';
import { AlertsSettings } from '../AlertsUI';
import { CONNECTED, useServer } from '../creators/api';
import { Button, Page } from '../creators/parts';
import { HeroPicker, Roles } from '../HeroPicker';
import LangSwitch from '../LangSwitch';
import { useInstall } from '../install';
import { useNav } from '../nav';
import { useStore } from '../store';
import { Card, s, Tx } from '../ui';

export default function Settings() {
  const { t } = useStore(), { go } = useNav(), how = useInstall(), { me, state } = useServer();
  return (
    <Page title={t.me.settings}>
      <View style={s.between}><Tx bold size={18}>{t.lang}</Tx><LangSwitch /></View>
      <AlertsSettings />
      <View style={{ gap: 10 }}>
        {how ? <Button tone="plain" label={t.gr.put.title} onPress={() => go({ k: 'install' })} /> : null}{CONNECTED ? <Button tone="plain" label={t.cr.account} onPress={() => go({ k: 'account' })} /> : null}{me?.steam ? <Button tone="plain" label={me.dota ? t.ten.title : t.ten.acc.connect} onPress={() => go({ k: 'summary' })} /> : null}
        <Button tone="plain" label={t.gr.news} onPress={() => go({ k: 'news' })} />
        {CONNECTED ? <><Button tone="plain" label={t.gr.invite} onPress={() => go({ k: 'invite' })} /><Button tone="plain" label={t.gr.idea} onPress={() => go({ k: 'feedback', kind: 'idea' })} /></> : null}
        <Button tone="plain" label={t.gr.legal} onPress={() => go({ k: 'legal', doc: 'about' })} />
      </View>
      {CONNECTED ? <Card style={{ gap: 6 }}><Tx testID="sync-note">{me ? t.say.syncOn(me.name) : state === 'ok' ? t.say.syncOff : state === 'wait' ? t.say.syncWait : t.say.syncFail}</Tx>{me || state !== 'ok' ? null : <Button tone="plain" label={t.cr.account} onPress={() => go({ k: 'account' })} />}</Card> : null}
      <Roles /><HeroPicker id="settings-search" />
    </Page>
  );
}
