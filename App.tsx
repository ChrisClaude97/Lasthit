import { SofiaSans_400Regular } from '@expo-google-fonts/sofia-sans/400Regular';
import { SofiaSans_700Bold } from '@expo-google-fonts/sofia-sans/700Bold';
import { SofiaSansExtraCondensed_800ExtraBold } from '@expo-google-fonts/sofia-sans-extra-condensed/800ExtraBold';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Data from './src/screens/Data';
import Draft from './src/screens/Draft';
import HeroScreen from './src/screens/Hero';
import Heroes from './src/screens/Heroes';
import Home from './src/screens/Home';
import MapScreen from './src/screens/MapScreen';
import { StoreProvider, useStore } from './src/store';
import { c, Tx } from './src/ui';

function Shell() {
  const { t } = useStore(), [tab, setTab] = useState(0), [stack, setStack] = useState<number[]>([]);
  const open = (id: number) => setStack((s) => (s[s.length - 1] === id ? s : [...s, id])), back = () => setStack((s) => s.slice(0, -1));
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => (stack.length ? (back(), true) : tab ? (setTab(0), true) : false));
    return () => sub.remove();
  }, [stack, tab]);
  const hero = stack[stack.length - 1];
  const pages = [<Home key="h" open={open} seeAll={() => setTab(1)} />, <Heroes key="l" open={open} />, <Draft key="r" open={open} />, <MapScreen key="m" />, <Data key="d" />];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        {pages.map((p, i) => <View key={i} style={{ flex: 1, display: hero || tab !== i ? 'none' : 'flex' }}>{p}</View>)}
        {hero ? <View style={{ flex: 1 }}><HeroScreen id={hero} back={back} open={open} /></View> : null}
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.line }}>
          {[t.home, t.heroes, t.draft, t.map, t.data].map((label, i) => (
            <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: tab === i }} onPress={() => { setStack([]); setTab(i); }} style={{ flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <View style={{ width: 28, height: 4, borderRadius: 2, backgroundColor: tab === i ? c.hot : 'transparent' }} />
              <Tx bold color={tab === i ? c.ink : c.dim}>{label}</Tx>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}
export default function App() {
  const [ready, failed] = useFonts({ SofiaSans_400Regular, SofiaSans_700Bold, SofiaSansExtraCondensed_800ExtraBold });
  return ready || failed ? <SafeAreaProvider><StoreProvider><StatusBar style="light" /><Shell /></StoreProvider></SafeAreaProvider> : <View style={{ flex: 1, backgroundColor: c.bg }} />;
}
