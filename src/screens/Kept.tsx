import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { CONNECTED, useServer } from '../creators/api';
import { draftKey, FIRST_KEY, readDraft, type Draft } from '../creators/draft';
import { useNav, useShown } from '../nav';
import { Button } from '../creators/parts';
import { heroById, heroes, inDraft, items, NOBODY, useStore } from '../store';
import { say } from '../toast';
import { c, Card, day, Tx } from '../ui';

const Act = ({ label, onPress }: { label: string; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold color={c.hot}>{label}</Tx></Pressable>;
const Line = ({ text, children }: { text: string; children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 18, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 6 }}><Tx style={{ flexGrow: 1, flexShrink: 1, flexBasis: 180 }}>{text}</Tx><View style={{ flexDirection: 'row', gap: 18 }}>{children}</View></View>;
/** On the first page, everything this device remembers from other visits, in one place and with its way out: heroes, guides opened, the draft and the guide not published yet. With an account, its heroes are not of this device. Nothing at all when there is none. */
export default function Kept() {
  const { t, lang, foes, mates, me: mine, pos, was, fav, roles, recent, loaded, setDraft, forget, restore, rival, seat } = useStore(), { me } = useServer(), { go, section } = useNav(), shown = useShown(), w = t.cl.kept, k = t.ck.kept, [guide, setGuide] = useState<Draft | null>(null), [ask, setAsk] = useState(false), [gone, setGone] = useState<{ said: string; x: Parameters<typeof restore>[0] } | null>(null), user = me?.name, draft = { foes, mates, me: mine, pos, rival, seat, was };
  useEffect(() => {
    if (!shown || !CONNECTED) return; let off = false;
    (async () => { const facts = { heroes, items }, x = readDraft(await AsyncStorage.getItem(draftKey(user)), facts) ?? readDraft(await AsyncStorage.getItem(FIRST_KEY), facts); if (!off) setGuide(x); })().catch(() => {});
    return () => { off = true; };
  }, [shown, user]);
  /** The draft of today, or the one of another day that was put aside. */
  const now = inDraft({ foes, mates, pos, me: mine }), picked = now || inDraft(was), list = [...(!me && fav.length ? [k.fav(fav.length)] : []), ...(!me && roles.length ? [k.roles] : []), ...(recent.length ? [k.seen(recent.length)] : []), ...(picked ? [k.draft(picked)] : [])], all = list.length > 1 ? `${list.slice(0, -1).join(', ')} ${t.ck.and} ${list[list.length - 1]}` : list[0] ?? '';
  /** Only while nothing new was chosen: bringing it back then would delete that. */
  const undo = gone && !picked && (!gone.x.recent || !list.length) ? <View testID="kept-undo" style={{ gap: 8, borderLeftWidth: 3, borderLeftColor: c.old, paddingLeft: 12 }}><Tx size={15}>{t.cs.kept.gone(gone.said)}</Tx><View style={{ flexDirection: 'row' }}><Button label={t.cs.kept.undo} onPress={() => { restore(gone.x); setGone(null); say(t.cs.kept.back); }} /></View></View> : null;
  if (!loaded || (!list.length && !guide && !undo)) return null;
  return (
    <View testID="kept"><Card style={{ gap: 8 }}>
      <View style={{ gap: 2 }}><Tx bold size={18}>{w.title}</Tx><Tx size={14} color={c.dim}>{me ? w.whyIn : w.why}</Tx></View>
      {list.length ? <Tx testID="kept-all" size={15}>{k.has(all)}</Tx> : null}
      {picked ? <Line text={w.draft(picked)}><Act label={w.open} onPress={() => { /* Asked for by name: it opens as it was, not empty. */ setDraft(now || !was ? {} : { ...was, was: undefined }); section(3); }} /><Act label={w.drop} onPress={() => { setGone({ said: k.draft(picked), x: draft }); setDraft({ ...NOBODY, was: undefined }); }} /></Line> : null}
      {guide ? <Line text={w.guide(heroById.get(guide.hero)?.name ?? '', day(guide.at / 1000, lang))}><Act label={w.go} onPress={() => go({ k: 'write' })} /></Line> : null}
      {undo}
      {!list.length ? null : !ask ? <View style={{ flexDirection: 'row' }}><Button tone="plain" label={k.reset} onPress={() => setAsk(true)} /></View> : (
        <View testID="kept-ask" style={{ gap: 10, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 10 }}>
          <Tx bold>{[k.ask(all), ...(guide ? [k.guide] : []), ...(me ? [k.account] : [])].join(' ')}</Tx>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button label={k.yes} onPress={() => { setAsk(false); setGone({ said: all, x: { ...draft, recent, ...(me ? {} : { fav, roles }) } }); forget(!me); say(k.done); }} /><Button tone="plain" label={k.no} onPress={() => setAsk(false)} /></View>
        </View>
      )}
    </Card></View>
  );
}
