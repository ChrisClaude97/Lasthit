import { Pressable, ScrollView, View } from 'react-native';
import { APP_NAME } from '../config';
import { HeroPicker, Roles } from '../HeroPicker';
import LangSwitch from '../LangSwitch';
import { useStore } from '../store';
import { c, Head, s, Tx } from '../ui';

/** The first thing a new person sees. Everything here can be skipped. */
export default function Welcome() {
  const { t, fav, roles, finishSetup } = useStore(), some = fav.length + roles.length > 0;
  return (
    <View testID="welcome" style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 26, paddingBottom: 32 }}>
        <View style={{ gap: 14 }}>
          <View style={s.between}><Head size={42} style={{ flex: 1 }}>{APP_NAME}</Head><LangSwitch />
            <Pressable testID="skip" accessibilityRole="button" onPress={finishSetup} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingLeft: 10, opacity: pressed ? 0.6 : 1 })}><Tx bold color={c.hot}>{t.me.skipTop}</Tx></Pressable></View>
          <View style={{ gap: 4 }}><Head size={30}>{t.me.welcome}</Head><Tx color={c.dim}>{t.me.welcomeNote}</Tx></View>
        </View>
        <Roles /><HeroPicker id="welcome-search" />
        <Tx size={14} color={c.dim}>{t.legal}</Tx>
      </ScrollView>
      <View style={{ padding: 12, borderTopWidth: 1, borderTopColor: c.line }}>
        <Pressable accessibilityRole="button" onPress={finishSetup} style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, backgroundColor: some ? c.hot : c.raised, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
          <Tx bold size={17} color={some ? '#2A0B04' : c.ink}>{some ? t.me.done : t.me.skip}</Tx>
        </Pressable>
      </View>
    </View>
  );
}
