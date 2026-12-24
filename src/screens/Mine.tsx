import { useEffect, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { CONNECTED, useLoad, type GuideCard } from '../creators/api';
import { GuideRow, Status } from '../creators/parts';
import { Bones, Portrait } from '../art';
import { useNav } from '../nav';
import { rising } from '../stats';
import { heroById, useStore } from '../store';
import type { Hero, Note } from '../types';
import { c, Card, day, Head, NoData, num, pct, pts, s, Section, Tx } from '../ui';
import { Stamp } from '../Stamp';

const DAYS = 14, at = (d: string) => Date.parse(`${d}T12:00:00`) / 1000;
const Link = ({ label, onPress }: { label: string; onPress: () => void }) => <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{label}</Tx></Pressable>;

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
function MyGuides() {
  const { t, fav } = useStore(), { data, error, load } = useLoad<{ list: GuideCard[] }>(`/api/guides?heroes=${[...fav].sort((a, b) => a - b).slice(0, 40).join(',')}&sort=new`), since = Date.now() / 1000 - DAYS * 86400;
  const list = data?.list.filter((g) => g.at >= since).slice(0, 3);
  return (
    <Section title={t.me.newGuides} note={list?.length ? t.me.newGuidesNote : undefined}>
      {list?.length ? <View style={{ gap: 10 }}>{list.map((g) => <GuideRow key={g.id} g={g} />)}</View> : list ? <NoData title={t.me.noGuides} /> : <Status error={error} retry={load} />}
    </Section>
  );
}
function Rising({ open }: { open: (id: number) => void }) {
  const { t, lang, snap, fav } = useStore(), list = useMemo(() => rising(snap, fav.filter((x) => heroById.has(x))), [snap, fav]);
  return (
    <Section title={t.me.rose} note={list?.length ? t.me.roseNote : undefined} stamp={list?.length ? <Stamp /> : undefined}>
      {!list ? <NoData title={t.me.roseWait} /> : !list.length ? <NoData title={t.me.roseNone} /> : (
        <Card style={{ gap: 2, paddingVertical: 8 }}>
          {list.slice(0, 5).map(({ id, tr, on }) => {
            const h = heroById.get(id); if (!h) return null;
            return (
              <Pressable key={id} testID="my-rise" accessibilityRole="button" onPress={() => open(id)} style={({ pressed }) => [s.line, { alignItems: 'flex-start', paddingVertical: 8 }, pressed && { opacity: 0.6 }]}>
                <Portrait hero={h} w={64} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Tx bold numberOfLines={2}>{h.name}</Tx>
                  {on.slice(0, 3).map((e) => { const x = heroById.get(e.id)!; return <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Portrait hero={x} w={28} r={4} /><Tx size={14} style={{ flex: 1 }}>{t.me.beats(x.name, pct(e.wr, lang), num(e.n, lang), pts(e.lift, lang).slice(1))}</Tx></View>; })}
                  <Tx size={13} color={c.dim}>{t.me.roseLine(pct(tr.a[1] / tr.a[0], lang), num(tr.a[0], lang), pct(tr.b[1] / tr.b[0], lang), num(tr.b[0], lang), day(at(tr.cut), lang))}</Tx>
                </View>
                <Head size={24} color={c.bad}>{pts(tr.delta, lang)}</Head>
              </Pressable>
            );
          })}
        </Card>
      )}
    </Section>
  );
}
/** The part of the data these lists read is still on its way. */
const Wait = ({ title }: { title: string }) => { const { t, stuck } = useStore(); return <Section title={title}><Tx color={c.dim}>{stuck ? t.say.loadFail : t.say.loadingAll}</Tx>{stuck ? null : <View style={{ gap: 12 }}><Bones n={2} /></View>}</Section>; };
/** The first thing on the home screen: patch changes, new guides and counters on the rise, all for the person's own heroes. */
export default function Mine({ open }: { open: (id: number) => void }) {
  const { t, fav, loaded, full, needAll } = useStore(), { go } = useNav();
  useEffect(() => { if (loaded && fav.length && !full) needAll(); }, [loaded, fav.length, full, needAll]);
  if (!loaded) return null;
  if (!fav.length) return <Card><Tx>{t.me.chooseCard}</Tx><Link label={t.me.editHeroes} onPress={() => go({ k: 'picks' })} /></Card>;
  return <>{full ? <MyChanges /> : <Wait title={t.me.changes} />}{CONNECTED ? <MyGuides /> : null}{full ? <Rising open={open} /> : <Wait title={t.me.rose} />}</>;
}
