import { Pressable, View } from 'react-native';
import { useStore } from './store';
import type { Lang } from './types';
import { c, Tx } from './ui';

const NAMES: [Lang, string, string][] = [['es', 'ES', 'Español'], ['en', 'EN', 'English']];
/** Changes every text in the app at once and is remembered on the phone. */
export default function LangSwitch() {
  const { lang, setLang, t } = useStore();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={t.lang} style={{ flexDirection: 'row', borderRadius: 22, borderWidth: 1, borderColor: c.line, overflow: 'hidden' }}>
      {NAMES.map(([code, short, name]) => {
        const on = code === lang;
        return (
          <Pressable key={code} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={name} onPress={() => setLang(code)}
            style={{ minWidth: 48, minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : 'transparent' }}>
            <Tx bold size={15} color={on ? c.bg : c.ink}>{short}</Tx>
          </Pressable>
        );
      })}
    </View>
  );
}
