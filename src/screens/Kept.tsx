import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { CONNECTED, useServer } from '../creators/api';
import { draftKey, FIRST_KEY, readDraft, type Draft } from '../creators/draft';
import { useNav, useShown } from '../nav';
import { heroById, heroes, items, useStore } from '../store';
import { c, Card, day, Tx } from '../ui';

const Act = ({ label, onPress }: { label: string; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold color={c.hot}>{label}</Tx></Pressable>;
const Line = ({ text, children }: { text: string; children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 18, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 6 }}><Tx style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180 }}>{text}</Tx><View style={{ flexDirection: 'row', gap: 18 }}>{children}</View></View>;
/** On the first page, what this device keeps from other visits and nowhere else: without an account their heroes, and always the draft and the guide not published yet. Nothing at all when there is none. */
export default function Kept() {
  const { t, lang, fav, foes, mates, me: mine, loaded, setDraft } = useStore(), { me, state } = useServer(), { go, section } = useNav(), shown = useShown(), w = t.cl.kept, [guide, setGuide] = useState<Draft | null>(null), user = me?.name;
  useEffect(() => {
    if (!shown || !CONNECTED) return; let off = false;
    (async () => { const facts = { heroes, items }, x = readDraft(await AsyncStorage.getItem(draftKey(user)), facts) ?? readDraft(await AsyncStorage.getItem(FIRST_KEY), facts); if (!off) setGuide(x); })().catch(() => {});
    return () => { off = true; };
  }, [shown, user]);
  const list = me || state === 'wait' ? [] : fav.flatMap((id) => heroById.get(id)?.name ?? []), picked = foes.length + mates.length + (mine ? 1 : 0); if (!loaded || (!list.length && !picked && !guide)) return null;
  return (
    <View testID="kept"><Card style={{ gap: 8 }}>
      <View style={{ gap: 2 }}><Tx bold size={18}>{w.title}</Tx><Tx size={14} color={c.dim}>{me ? w.whyIn : w.why}</Tx></View>
      {list.length ? <Line text={w.fav(list.length, `${list.slice(0, 4).join(', ')}${list.length > 4 ? w.more(list.length - 4) : ''}`)}><Act label={w.change} onPress={() => go({ k: 'picks' })} /></Line> : null}
      {picked ? <Line text={w.draft(picked)}><Act label={w.open} onPress={() => section(3)} /><Act label={w.drop} onPress={() => setDraft({ foes: [], mates: [], me: undefined, rival: [], pos: 0 })} /></Line> : null}
      {guide ? <Line text={w.guide(heroById.get(guide.hero)?.name ?? '', day(guide.at / 1000, lang))}><Act label={w.go} onPress={() => go({ k: 'write' })} /></Line> : null}
    </Card></View>
  );
}
