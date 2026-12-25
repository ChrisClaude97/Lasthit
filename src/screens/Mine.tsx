import { useEffect, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useLoad, useServer, type GuideCard } from '../creators/api';
import { Button, GuideRow } from '../creators/parts';
import { Bones, Portrait } from '../art';
import { useNav } from '../nav';
import { heroById, useStore } from '../store';
import type { Hero, Note } from '../types';
import { c, Card, NoData, s, Section, Tx } from '../ui';
import { Full, useWide } from '../wide';

const DAYS = 14;
/** `say`: the whole words for a screen reader, when there is only room for one. */
const Link = ({ label, say, onPress }: { label: string; say?: string; onPress: () => void }) => <Pressable accessibilityRole="button" accessibilityLabel={say} onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{label}</Tx></Pressable>;

/** What Valve changed on their heroes. Tapping one opens its changes, not the front of the page. */
function MyChanges() {
  const what = (n: Note, h: Hero) => n.name?.[lang] ?? h.ab.find((a) => a.key === n.on)?.[lang] ?? (n.on === 'talent' ? t.talents : null);
  const { t, lang, fav, notes, status } = useStore(), { go } = useNav(), id = status.live.id, known = notes.patch === id, rows = fav.filter((x) => heroById.has(x) && notes.heroes[x]?.length);
  return (
    <Section title={t.me.changes} note={known && rows.length ? t.me.changesNote(status.live.latest) : undefined}>
      {!known ? <NoData title={t.me.noNotes(status.live.latest)} /> : !rows.length ? <NoData title={t.me.noChanges(status.live.latest)} /> : (
        <Card style={{ gap: 2, paddingVertical: 8 }}>
          {rows.slice(0, 5).map((x) => {
            const list = notes.heroes[x], h = heroById.get(x)!, say = (n: Note) => `${what(n, h) ? `${what(n, h)}: ` : ''}${n[lang]}`, one = list.find((n) => say(n).length <= 90) ?? list[0];
            return (
              <Pressable key={x} testID="my-change" accessibilityRole="button" accessibilityLabel={t.pl.name.changes(h.name, list.length)} onPress={() => go({ k: 'patch', hero: x })} style={({ pressed }) => [s.line, { paddingVertical: 8 }, pressed && { opacity: 0.6 }]}>
                <Portrait hero={h} w={64} />
                <View style={{ flex: 1 }}><Tx bold numberOfLines={2}>{h.name}</Tx><Tx size={14} color={c.dim}>{say(one)}</Tx></View>
                <Tx size={14} bold color={c.hot}>{t.changesN(list.length)}</Tx>
              </Pressable>
            );
          })}
          <Link label={t.me.seeAllChanges} onPress={() => go({ k: 'patch' })} />
        </Card>
      )}
    </Section>
  );
}
/** New guides, only from the creators they follow: the server is who filters. Empty for a guest, for who follows nobody and while the answer comes. */
export function useNewGuides() {
  const { me } = useServer(), { data } = useLoad<{ list: GuideCard[] }>(me ? '/api/guides?following=1&sort=new' : null), since = Date.now() / 1000 - DAYS * 86400;
  return me ? data?.list.filter((g) => g.at >= since).slice(0, 3) ?? [] : [];
}
/** With guides, the second thing of the front page. */
export function NewGuides({ list }: { list: GuideCard[] }) {
  const { t } = useStore();
  return <View testID="new-guides"><Section title={t.me.newGuides} note={t.me.newGuidesNote}><View style={{ gap: 10 }}>{list.map((g) => <GuideRow key={g.id} g={g} />)}</View></Section></View>;
}
/** Without any, one line further down: the best place of the page is not for saying that there is nothing. */
export function NoNewGuides() {
  const { t } = useStore(), { section } = useNav();
  return <View testID="no-new-guides" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tx size={14} color={c.dim} numberOfLines={1} style={{ flex: 1 }}>{t.me.newNone}</Tx><Link label={t.me.see} say={t.me.seeCreators} onPress={() => section(2)} /></View>;
}
/** The part of the data the list reads is still on its way. */
const Wait = ({ title }: { title: string }) => { const { t, stuck } = useStore(); return <Section title={title}><Tx color={c.dim}>{stuck ? t.say.loadFail : t.say.loadingAll}</Tx>{stuck ? null : <View style={{ gap: 12 }}><Bones n={2} /></View>}</Section>; };
/** The first thing on the home screen: the person's own heroes, and right with them what the patch changed on each. `shelf`: their pictures. */
export default function Mine({ shelf }: { shelf: ReactNode }) {
  const { t, fav, loaded, full, needAll } = useStore(), { go } = useNav(), wide = useWide();
  useEffect(() => { if (loaded && fav.length && !full) needAll(); }, [loaded, fav.length, full, needAll]);
  if (!loaded) return null;
  if (!fav.length) return <Full testID="my-heroes"><Section title={t.me.yourHeroes}><Card style={{ gap: 10 }}><Tx>{t.me.chooseCard}</Tx><View style={{ alignItems: 'flex-start' }}><Button label={t.me.editHeroes} onPress={() => go({ k: 'picks' })} /></View></Card></Section></Full>;
  const half = wide ? { flex: 1, minWidth: 0 } : null;
  return <Full testID="my-heroes" style={wide ? { flexDirection: 'row', gap: 36, alignItems: 'flex-start' } : { gap: 24 }}><View style={half}>{shelf}</View><View style={half}>{full ? <MyChanges /> : <Wait title={t.me.changes} />}</View></Full>;
}
