import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { APP_NAME } from '../config';
import { CONNECTED, useLoad, useServer, type GuideCard } from '../creators/api';
import { Avatar, GuideRow, Icon, INK, PATHS } from '../creators/parts';
import LangSwitch from '../LangSwitch';
import { Results, SearchBox, useQuery } from '../heroList';
import { meta } from '../stats';
import { useNav } from '../nav';
import { InstallCard } from './Install';
import { Portrait } from '../art';
import { AskCard } from '../AlertsUI';
import SummaryCard from '../me/HomeCard';
import { Footer } from './Legal';
import { LearnCard } from './Learn';
import Mine from './Mine';
import HeroOfTheWeek from './Week';
import { heroById, useStore } from '../store';
import { c, Chip, day, Head, num, pct, Row, s, Section, Tx, wrColor } from '../ui';
import { Stamp } from '../Stamp';

export const BRACKETS = ['all', '1', '2', '3', '4', '5', '6', '7'];
/** The guide the owner picked. Nothing at all when there is none or no connection. */
function Featured() {
  const { t } = useStore(), { data } = useLoad<{ featured: GuideCard | null }>('/api/home');
  return data?.featured ? <Section title={t.cr.featured} note={t.cr.featuredNote}><GuideRow g={data.featured} /></Section> : null;
}
/** Their profile, or the way in, always on top. While the server wakes up it goes by how they were the last time on this device. */
function Who() {
  const { t, door } = useStore(), { me, state } = useServer(), { go } = useNav(), inside = !!me || (state !== 'ok' && door === 'in'); if (!CONNECTED) return null;
  return (
    <Pressable testID="who" accessibilityRole="button" onPress={() => go({ k: 'account' })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: 23, paddingLeft: 9, paddingRight: 16, backgroundColor: inside ? c.raised : c.hot, opacity: pressed ? 0.7 : 1 })}>
      {me ? <View style={{ borderRadius: 15, borderWidth: 1, borderColor: c.dim }}><Avatar by={me} size={28} /></View> : <Icon d={PATHS.person} size={24} color={inside ? c.ink : INK} />}<Tx bold color={inside ? c.ink : INK}>{inside ? t.cr.account : t.cr.signIn}</Tx>
    </Pressable>
  );
}
export default function Home({ open, seeAll }: { open: (id: number) => void; seeAll: () => void }) {
  const { snap, t, lang, fav, recent, oldApp, status } = useStore(), { go } = useNav(), [q, setQ] = useQuery(), [b, setB] = useState('all'), m = meta(snap, b);
  const Shelf = ({ title, ids }: { title: string; ids: number[] }) => ids.length ? (
    <Section title={title}>
      <Row>
        {ids.map((id) => {
          const h = heroById.get(id);
          return h ? (
            <Pressable key={id} accessibilityRole="button" onPress={() => open(id)} style={{ width: 104, alignItems: 'center', gap: 6 }}>
              <Portrait hero={h} w={104} /><Tx size={13} numberOfLines={2} style={{ textAlign: 'center' }}>{h.name}</Tx>
            </Pressable>
          ) : null;
        })}
      </Row>
    </Section>
  ) : null;
  const Top = ({ title, rows, show }: { title: string; rows: typeof m.picked; show: 'wr' | 'pick' }) => {
    const five = rows.slice(0, 5), most = Math.max(...five.map((r) => r.pick), 0.01);
    return (
      <View style={{ gap: 4 }}>
        <Tx bold color={c.dim}>{title}</Tx>
        {five.map((r) => {
          const h = heroById.get(r.id)!;
          return (
            <Pressable key={r.id} accessibilityRole="button" onPress={() => open(r.id)} style={({ pressed }) => [s.line, { minHeight: 54 }, pressed && { opacity: 0.6 }]}>
              <Portrait hero={h} w={60} />
              <View style={{ flex: 1, gap: 3 }}>
                <Tx bold numberOfLines={1}>{h.name}</Tx><Tx size={13} color={c.dim}>{`${num(r.n, lang)} ${t.games}`}</Tx>
                {show === 'pick' ? <View style={{ height: 4, borderRadius: 2, backgroundColor: c.raised }}><View style={{ height: 4, borderRadius: 2, backgroundColor: c.hot, width: `${(100 * r.pick) / most}%` }} /></View> : null}
              </View>
              <Head size={24} color={show === 'wr' ? wrColor(r.wr!) : c.ink}>{pct(show === 'wr' ? r.wr! : r.pick, lang)}</Head>
            </Pressable>
          );
        })}
      </View>
    );
  };
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 24, paddingBottom: 32 }}>
      <View style={{ gap: 14 }}>
        <View style={s.between}><Head size={42}>{APP_NAME}</Head><Who /></View>
        <View style={{ gap: 4 }}>
          <Tx size={14} color={c.dim}>{`${t.patch} ${snap.patch.latest}. ${t.updated}: ${day(snap.generatedAt, lang)}`}</Tx>
          <View style={[s.between, { gap: 14 }]}>
            <Pressable accessibilityRole="button" onPress={() => go({ k: 'patch' })} style={{ minHeight: 44, justifyContent: 'center', flex: 1 }}><Tx size={15} bold color={c.hot}>{t.whatChanged(status.live.latest)}</Tx></Pressable>
            <Pressable accessibilityRole="button" onPress={() => go({ k: 'settings' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={15} bold color={c.hot}>{t.me.settings}</Tx></Pressable>
            <LangSwitch />
          </View>
        </View>
        {oldApp ? <Tx size={14} bold>{t.oldApp}</Tx> : null}
        <SearchBox id="home-search" value={q} onChange={setQ} placeholder={t.search} />
      </View>
      {q ? <Results q={q} onOpen={open} /> : (
        <>
          <Row>
            <Chip label={t.gr.timers} onPress={() => go({ k: 'timers' })} /><Chip label={t.gr.learn} onPress={() => go({ k: 'learn' })} /><Chip label={t.me.compare} onPress={() => go({ k: 'compare', a: fav[0] ?? m.picked[0].id, b: fav[1] })} />
            <Chip label={t.gr.news} onPress={() => go({ k: 'news' })} />{CONNECTED ? <Chip label={t.gr.invite} onPress={() => go({ k: 'invite' })} /> : null}
          </Row>
          <AskCard /><InstallCard /><SummaryCard />
          <Mine open={open} />
          <HeroOfTheWeek open={open} />
          <LearnCard />
          <Shelf title={t.me.yourHeroes} ids={fav} />
          <Shelf title={t.recent} ids={recent} />
          {CONNECTED ? <Featured /> : null}
          <Section title={t.meta} stamp={<Stamp n={b === 'all' ? undefined : m.matches} of={b === 'all' ? undefined : t.stampIn(t.brackets[Number(b)])} />}>
            <Row>{BRACKETS.map((x) => <Chip key={x} label={x === 'all' ? t.all : t.brackets[Number(x)]} on={x === b} onPress={() => setB(x)} />)}</Row>
            <View style={[s.card, { gap: 20 }]}>
              <Top title={t.best} rows={m.winners} show="wr" />
              <Top title={t.picked} rows={m.picked} show="pick" />
              <Tx size={13} color={c.dim}>{t.bestNote}</Tx>
            </View>
            <Pressable accessibilityRole="button" onPress={seeAll} style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, backgroundColor: c.hot, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
              <Tx bold size={17} color="#2A0B04">{t.seeAll}</Tx>
            </Pressable>
          </Section>
          <Footer />
        </>
      )}
    </ScrollView>
  );
}
