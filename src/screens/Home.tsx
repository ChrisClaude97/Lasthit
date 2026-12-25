import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { APP_NAME } from '../config';
import { CONNECTED, useLoad, useServer, type GuideCard } from '../creators/api';
import { Avatar, GuideRow, Icon, INK, PATHS } from '../creators/parts';
import LangSwitch from '../LangSwitch';
import { playsOf, search, Results, SearchBox, useQuery } from '../heroList';
import { GoodLine, useGoods } from '../goodFacts';
import { findGoods } from '../goods';
import { goodText } from '../goodText';
import { meta } from '../stats';
import { useTitle } from '../address';
import { useNav } from '../nav';
import { InstallButton, InstallCard } from './Install';
import { Cols, Full, useWide } from '../wide';
import { Portrait, Positions } from '../art';
import { pickPos } from '../pick';
import { AskCard } from '../AlertsUI';
import SummaryCard from '../me/HomeCard';
import { Footer } from './Legal';
import { LearnCard } from './Learn';
import Kept from './Kept';
import Mine from './Mine';
import HeroOfTheWeek from './Week';
import { heroById, useStore } from '../store';
import { c, Card, Chip, day, Head, NoData, num, pct, Row, s, Section, Tx, Unseen, wrColor } from '../ui';
import { Stamp, useCut } from '../Stamp';
import { useSaid } from '../say';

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
/** Heroes in a row. `why`: where the list comes from, so nobody wonders who chose them. */
function Shelf({ title, ids, why, open, edit }: { title: string; ids: number[]; why: string; open: (id: number) => void; edit?: () => void }) {
  const { t } = useStore(), wide = useWide(), most = wide ? 16 : 9, [all, setAll] = useState(false), list = ids.flatMap((id) => heroById.get(id) ?? []); if (!list.length) return null;
  return (
    <Section title={title} note={why}>
      <View testID="shelf" style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, columnGap: wide ? 10 : '3.5%' }}>{(all ? list : list.slice(0, most)).map((h) => (
        <Pressable key={h.id} accessibilityRole="button" onPress={() => open(h.id)} style={{ width: wide ? 104 : '31%', alignItems: 'center', gap: 6 }}>
          <Portrait hero={h} w={wide ? 104 : 88} /><Tx size={13} style={{ textAlign: 'center' }}>{h.name}</Tx>
        </Pressable>
      ))}</View>
      {list.length > most && !all ? <Row><Chip label={t.cl.seeN(list.length)} onPress={() => setAll(true)} /></Row> : null}
      {edit ? <Pressable accessibilityRole="button" onPress={edit} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{t.me.editHeroes}</Tx></Pressable> : null}
    </Section>
  );
}
function Top({ title, rows, show, open }: { title: string; rows: ReturnType<typeof meta>['picked']; show: 'wr' | 'pick'; open: (id: number) => void }) {
  const { t, lang, snap } = useStore(), five = rows.slice(0, 5), most = Math.max(...five.map((r) => r.pick), 0.01);
  return (
    <View style={{ gap: 4 }}>
      <Tx bold color={c.dim}>{title}</Tx>
      {five.map((r) => {
        const h = heroById.get(r.id)!, plays = playsOf(t, snap, r.id), pos = pickPos(snap, r.id);
        return (
          <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={show === 'wr' ? t.pl.name.hero(h.name, '', pct(r.wr!, lang), num(r.n, lang), plays) : t.pl.name.pick(h.name, pct(r.pick, lang), num(r.n, lang), plays)} onPress={() => open(r.id)} style={({ pressed }) => [s.line, { minHeight: 54 }, pressed && { opacity: 0.6 }]}>
            <Portrait hero={h} w={60} />
            <View style={{ flex: 1, gap: 3 }}>
              <Tx bold numberOfLines={2}>{h.name}</Tx>{pos ? <Positions list={pos.v.map((p) => p.pos)} size={13} /> : <Tx testID="no-role" size={13} color={c.dim}>{t.pv.noPos}</Tx>}<Tx size={13} color={c.dim}>{t.ro.games(num(r.n, lang))}</Tx>
              {show === 'pick' ? <View style={{ height: 4, borderRadius: 2, backgroundColor: c.raised }}><View style={{ height: 4, borderRadius: 2, backgroundColor: c.hot, width: `${(100 * r.pick) / most}%` }} /></View> : null}
            </View>
            <Head size={24} color={show === 'wr' ? wrColor(r.wr!) : c.ink}>{pct(show === 'wr' ? r.wr! : r.pick, lang)}</Head>
          </Pressable>
        );
      })}
    </View>
  );
}
/** What somebody typed on the front page: heroes and items. A name written right wins over the closest names of the other list, so "blink" is the dagger and never Clinkz. */
function Found({ q, onOpen }: { q: string; onOpen: (id: number) => void }) {
  const { t, lang } = useStore(), { all } = useGoods(), w = goodText[lang], h = search(q), g = findGoods(q, all), goods = g.close && (!h.close || h.list.length) ? [] : g.list.slice(0, 8), only = goods.length && !g.close && h.close;
  if (!goods.length) return <Results q={q} onOpen={onOpen} none={t.pv.nothing(q.trim())} />;
  const list = <Section title={w.homeItems}><Card style={{ gap: 0, paddingVertical: 4 }}>{goods.map((x, i) => <GoodLine key={x.k} x={x} first={!i} />)}</Card></Section>;
  return only || !h.list.length ? <View testID="found" style={{ gap: 12 }}><Tx color={c.dim}>{w.noHero}</Tx>{list}</View> : <View testID="found" style={{ gap: 22 }}><Section title={w.homeHeroes}><Results q={q} onOpen={onOpen} /></Section>{list}</View>;
}
export default function Home({ open, seeAll }: { open: (id: number) => void; seeAll: () => void }) {
  useTitle('');
  const { snap, t, lang, fav, recent, oldApp, status } = useStore(), { me } = useServer(), { go } = useNav(), [q, setQ] = useQuery(), m = meta(snap), wide = useWide(), cut = useCut(), panel = useSaid(t.pn.title);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 32 }}><Cols>
      <Full style={{ gap: 14 }}>
        <Unseen>{t.ct.homeTitle}</Unseen>
        {wide ? null : <View style={s.between}><Head size={42} style={{ flex: 1 }}>{APP_NAME}</Head><InstallButton /><Who /></View>}
        <View style={{ gap: 4 }}>
          <Tx size={14} color={c.dim}>{`${t.patch} ${snap.patch.latest}. ${cut} (${t.ct.clock}). ${t.madeOf}`}</Tx>
          <View style={[s.between, { gap: 14 }]}>
            <Pressable accessibilityRole="button" onPress={() => go({ k: 'patch' })} style={{ minHeight: 44, justifyContent: 'center', flex: 1 }}><Tx size={15} bold color={c.hot}>{t.whatChanged(status.live.latest)}</Tx></Pressable>
            {wide ? null : <><Pressable accessibilityRole="button" onPress={() => go({ k: 'settings' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={15} bold color={c.hot}>{t.me.settings}</Tx></Pressable><LangSwitch /></>}
          </View>
        </View>
        {oldApp ? <Tx size={14} bold>{t.oldApp}</Tx> : null}
        <SearchBox id="home-search" value={q} onChange={setQ} placeholder={t.searchAll} />
      </Full>
      {q ? <Found q={q} onOpen={open} /> : (
        <>
          {wide ? null : <Row>
            <Chip label={goodText[lang].title} onPress={() => go({ k: 'items' })} /><Chip label={t.gr.learn} onPress={() => go({ k: 'learn' })} /><Chip label={t.me.compare} onPress={() => go({ k: 'compare', a: fav[0] ?? m.picked[0].id, b: fav[1], from: fav[0] ? 'mine' : 'first' })} />
            <Chip label={t.gr.news} onPress={() => go({ k: 'news' })} />{CONNECTED ? <Chip label={t.gr.invite} onPress={() => go({ k: 'invite' })} /> : null}<Chip label={t.cl.words.title} onPress={() => go({ k: 'learn', card: 'words' })} />
          </Row>}
          <Pressable testID="panel-card" accessibilityRole="button" {...panel.button} onPress={() => go({ k: 'panel' })} style={({ pressed }) => [s.card, { gap: 4, borderLeftWidth: 4, borderLeftColor: c.hot }, pressed && { opacity: 0.7 }]}><Head h={2} size={26}>{t.pn.title}</Head><Tx size={14} {...panel.lines}>{t.pn.card}</Tx></Pressable>
          <AskCard /><InstallCard /><SummaryCard />
          <Kept />
          <Mine open={open} />
          <HeroOfTheWeek open={open} />
          <LearnCard />
          <Shelf title={t.me.yourHeroes} ids={fav} why={me ? t.cl.favWhy : t.cl.favGuest} open={open} edit={() => go({ k: 'picks' })} />
          <Shelf title={t.recent} ids={recent} why={t.cl.recentWhy} open={open} />
          {CONNECTED ? <Featured /> : null}
          <Section title={t.meta} stamp={<Stamp />}>
            <View style={[s.card, { gap: 20 }]}>
              {m.winners.length ? <Top title={t.best} rows={m.winners} show="wr" open={open} /> : <NoData title={`${t.best}: ${t.noData.toLowerCase()}`} />}
              <Top title={t.picked} rows={m.picked} show="pick" open={open} />
              <Tx size={13} color={c.dim}>{t.bestNote}</Tx>
            </View>
            <Pressable accessibilityRole="button" onPress={seeAll} style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, backgroundColor: c.hot, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
              <Tx bold size={17} color="#2A0B04">{t.seeAll}</Tx>
            </Pressable>
          </Section>
          <Full><Footer /></Full>
        </>
      )}
    </Cols></ScrollView>
  );
}
