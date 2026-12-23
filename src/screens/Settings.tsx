import { View } from 'react-native';
import { AlertsSettings } from '../AlertsUI';
import { Page } from '../creators/parts';
import { HeroPicker, Roles } from '../HeroPicker';
import LangSwitch from '../LangSwitch';
import { useStore } from '../store';
import { s, Tx } from '../ui';

export default function Settings() {
  const { t } = useStore();
  return (
    <Page title={t.me.settings}>
      <View style={s.between}><Tx bold size={18}>{t.lang}</Tx><LangSwitch /></View>
      <AlertsSettings />
      <Roles /><HeroPicker id="settings-search" />
    </Page>
  );
}
