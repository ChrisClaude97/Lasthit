import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { APP_NAME } from '../config';
import { CONNECTED, useLoad, type GuideCard, useServer } from '../creators/api';
import { GuideRow } from '../creators/parts';
import { Who } from '../Menu';
import LangSwitch from '../LangSwitch';
import { Nothing, search, Results, SearchBox, useQuery } from '../heroList';
import { findParts } from '../sections';
import { GoodLine, useGoods } from '../goodFacts';
import { findGoods } from '../goods';
import { goodText } from '../goodText';
import { meta } from '../stats';
import { useTitle } from '../address';
import { useNav } from '../nav';
import { InstallCard } from './Install';
import { Cols, Full, useWide } from '../wide';
import { Portrait } from '../art';
import { AskCard } from '../AlertsUI';
import SummaryCard from '../me/HomeCard';
import { Footer } from './Legal';
import Kept from './Kept';
import { PickButton, Top, Week } from './First';
import { Fresh, OldData } from '../Fresh';
import { NewGuides, NoNewGuides, useNewGuides } from './Mine';
import HeroOfTheWeek from './Week';
import { heroById, useStore } from '../store';
import { c, Card, Chip, Head, Row, s, Section, Tx, Unseen } from '../ui';

/** The guide the owner picked. Nothing at all when there is none or no connection. */
function Featured() {
  const { t } = useStore(), { data } = useLoad<{ featured: GuideCard | null }>('/api/home');
  return data?.featured ? <Section title={t.cr.featured} note={t.cr.featuredNote}><GuideRow g={data.featured} /></Section> : null;
}
/** Heroes in a row. `why`: where the list comes from, so nobody wonders who chose them. */
function Shelf({ title, ids, why, open }: { title: string; ids: number[]; why: string; open: (id: number) => void }) {
  const { t } = useStore(), wide = useWide(), most = wide ? 16 : 9, [all, setAll] = useState(false), list = ids.flatMap((id) => heroById.get(id) ?? []); if (!list.length) return null;
  return (
    <Section title={title} note={why}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14, columnGap: wide ? 10 : '3.5%' }}>{(all ? list : list.slice(0, most)).map((h) => (
        <Pressable key={h.id} accessibilityRole="button" onPress={() => open(h.id)} style={{ width: wide ? 104 : '31%', alignItems: 'center', gap: 6 }}>
          <Portrait hero={h} w={wide ? 104 : 88} /><Tx size={13} style={{ textAlign: 'center' }}>{h.name}</Tx>
        </Pressable>
      ))}</View>
      {list.length > most && !all ? <Row><Chip label={t.cl.seeN(list.length)} onPress={() => setAll(true)} /></Row> : null}
    </Section>
  );
}
/** What somebody typed on the front page: heroes and items. A name written right wins over the closest names of the other list, so "blink" is the dagger and never Clinkz. */
function Found({ q, onOpen, clear }: { q: string; onOpen: (id: number) => void; clear: () => void }) {
  const { t, lang } = useStore(), { all } = useGoods(), w = goodText[lang], h = search(q), g = findGoods(q, all), goods = g.close && (!h.close || h.list.length) ? [] : g.list.slice(0, 8), only = goods.length && !g.close && h.close;
  // Sections are found by their name too. A name written right wins here as well: a guess of a section never stands over a hero or an item that is called like that.
  const { go, section } = useNav(), p = findParts(q, lang), exact = (!h.close && h.list.length) || (goods.length && !g.close), parts = p.close && exact ? [] : p.list, sure = parts.length && !p.close;
  const heroesToo = h.list.length && !only && !(h.close && sure), itemsToo = goods.length && !(g.close && sure);
  if (!heroesToo && !itemsToo && !parts.length) return <View testID="found" style={{ gap: 4 }}><Nothing text={t.pv.nothing(q.trim())} clear={clear} /><Tx testID="scope" size={14} color={c.dim}>{t.ls.find.scope}</Tx></View>;
  return (
    <View testID="found" style={{ gap: 22 }}>
      <Tx testID="scope" size={14} color={c.dim}>{`${t.ls.find.scope}${heroesToo ? '' : ` ${t.ls.find.noHero}`}`}</Tx>
      {parts.length ? <Section title={t.ls.find.parts}><Card style={{ gap: 0, paddingVertical: 4 }}>{parts.map((x, i) => <Pressable key={x.id} testID={`part-${x.id}`} accessibilityRole="button" onPress={() => { clear(); if (typeof x.to === 'number') section(x.to); else go(x.to); }} style={({ pressed }) => [s.line, { borderTopWidth: i ? 1 : 0, borderTopColor: c.line, minHeight: 60 }, pressed && { opacity: 0.6 }]}><View style={{ flex: 1 }}><Tx bold size={17}>{x.n[lang]}</Tx><Tx size={14} color={c.dim}>{x.what[lang]}</Tx></View></Pressable>)}</Card></Section> : null}
      {heroesToo ? <Section title={w.homeHeroes}><Results q={q} onOpen={onOpen} clear={clear} /></Section> : null}
      {itemsToo ? <Section title={w.homeItems} note={t.ls.find.items}><Card style={{ gap: 0, paddingVertical: 4 }}>{goods.map((x, i) => <GoodLine key={x.k} x={x} first={!i} />)}</Card></Section> : null}
    </View>
  );
}
export default function Home({ open, seeAll }: { open: (id: number, pos?: number) => void; seeAll: () => void }) {
  useTitle('');
  const { snap, t, lang, fav, recent, oldApp, status } = useStore(), { go, section } = useNav(), { guides: some } = useServer(), [q, setQ] = useQuery(), m = meta(snap), wide = useWide(), guides = useNewGuides();
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 32 }}><Cols>
      <Full style={{ gap: 14 }}>
        <Unseen>{t.ct.homeTitle}</Unseen>
        {wide ? null : <View style={[s.between, { gap: 8 }]}><Head size={32} style={{ flex: 1 }}>{APP_NAME}</Head><LangSwitch /><Who small /></View>}
        <SearchBox id="home-search" value={q} onChange={setQ} placeholder={t.searchAll} />
        {oldApp ? <Tx size={14} bold>{t.oldApp}</Tx> : null}
        {/* The owner's order: their heroes with what changed on them, then who wins the most in their position with the hero of the week, and the way to Selection. */}
        {q ? null : <><View testID="first" style={wide ? { flexDirection: 'row', gap: 36, alignItems: 'flex-start' } : { gap: 22 }}>
          <View style={wide ? { flex: 1, gap: 18 } : { gap: 14 }}><Week open={open} /></View>
          <View style={wide ? { flex: 1, gap: 18 } : { gap: 14 }}><Top open={open} seeAll={seeAll} /><HeroOfTheWeek open={open} /></View>
        </View><PickButton /></>}
      </Full>
      {q ? <Found q={q} onOpen={open} clear={() => setQ('')} /> : (
        <>
          <Full style={{ gap: 4 }}>
            <OldData /><Fresh />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 20 }}>
              <Pressable testID="how" accessibilityRole="button" onPress={() => section(5)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={15} bold color={c.hot}>{t.data}</Tx></Pressable>
              <Pressable accessibilityRole="button" onPress={() => go({ k: 'patch' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={15} bold color={c.hot}>{t.whatChanged(status.live.latest)}</Tx></Pressable>
              {wide ? null : <Pressable accessibilityRole="button" onPress={() => go({ k: 'settings' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={15} bold color={c.hot}>{t.me.settings}</Tx></Pressable>}
              {wide ? null : <Pressable testID="learn-link" accessibilityRole="button" onPress={() => go({ k: 'learn' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={15} bold color={c.hot}>{t.gr.learn}</Tx></Pressable>}
            </View>
          </Full>
          {/* New guides of who they follow. Without any, one line says so. */}
          {guides.length ? <NewGuides list={guides} /> : null}
          {CONNECTED && some && !guides.length ? <NoNewGuides /> : null}
          {wide ? null : <Row>
            <Chip label="Midway of Madness" onPress={() => go({ k: 'midway' })} />
            <Chip label={goodText[lang].title} onPress={() => go({ k: 'items' })} />
            <Chip label={t.gr.news} onPress={() => go({ k: 'news' })} />{CONNECTED ? <Chip label={t.gr.invite} onPress={() => go({ k: 'invite' })} /> : null}{some ? null : <Chip label={t.cr.soon} onPress={() => section(2)} />}
          </Row>}
          <Kept /><AskCard /><SummaryCard /><InstallCard />
          <Shelf title={t.recent} ids={recent.filter((x) => !fav.includes(x))} why={t.cl.recentWhy} open={open} />
          {CONNECTED ? <Featured /> : null}
          <Full><Footer /></Full>
        </>
      )}
    </Cols></ScrollView>
  );
}
