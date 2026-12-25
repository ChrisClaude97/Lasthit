import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { APP_NAME } from '../config';
import { CONNECTED, useLoad, useServer, type GuideCard } from '../creators/api';
import { GuideRow } from '../creators/parts';
import { Who } from '../Menu';
import LangSwitch from '../LangSwitch';
import { Nothing, playsOf, search, Results, SearchBox, useQuery } from '../heroList';
import { findParts } from '../sections';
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
import Mine, { NewGuides, NoNewGuides, useNewGuides } from './Mine';
import HeroOfTheWeek from './Week';
import { heroById, useStore } from '../store';
import { c, Card, Chip, day, Head, NoData, num, pct, Row, s, Section, Tx, Unseen, wrColor } from '../ui';
import { Stamp, useLast } from '../Stamp';
import { useSaid } from '../say';

/** The guide the owner picked. Nothing at all when there is none or no connection. */
function Featured() {
  const { t } = useStore(), { data } = useLoad<{ featured: GuideCard | null }>('/api/home');
  return data?.featured ? <Section title={t.cr.featured} note={t.cr.featuredNote}><GuideRow g={data.featured} /></Section> : null;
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
/** The three that win the most: the first three of the list in Heroes, where the whole meta lives. */
function Top({ rows, open }: { rows: ReturnType<typeof meta>['winners']; open: (id: number) => void }) {
  const { t, lang, snap } = useStore();
  return (
    <View testID="top" style={[s.card, { gap: 4 }]}>
      {rows.slice(0, 3).map((r) => {
        const h = heroById.get(r.id)!, plays = playsOf(t, snap, r.id), pos = pickPos(snap, r.id);
        return (
          <Pressable key={r.id} testID="top-hero" accessibilityRole="button" accessibilityLabel={t.pl.name.hero(h.name, '', pct(r.wr!, lang), num(r.n, lang), plays)} onPress={() => open(r.id)} style={({ pressed }) => [s.line, { minHeight: 54 }, pressed && { opacity: 0.6 }]}>
            <Portrait hero={h} w={60} />
            <View style={{ flex: 1, gap: 3 }}><Tx bold numberOfLines={2}>{h.name}</Tx>{pos ? <Positions list={pos.v.map((p) => p.pos)} size={13} /> : <Tx testID="no-role" size={13} color={c.dim}>{t.pv.noPos}</Tx>}<Tx size={13} color={c.dim}>{t.ro.games(num(r.n, lang))}</Tx></View>
            <Head size={24} color={wrColor(r.wr!)}>{pct(r.wr!, lang)}</Head>
          </Pressable>
        );
      })}
    </View>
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
export default function Home({ open, seeAll }: { open: (id: number) => void; seeAll: () => void }) {
  useTitle('');
  const { snap, t, lang, fav, recent, oldApp, status } = useStore(), { me } = useServer(), { go } = useNav(), [q, setQ] = useQuery(), m = meta(snap), wide = useWide(), last = useLast(), panel = useSaid(t.pn.title), guides = useNewGuides();
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 32 }}><Cols>
      <Full style={{ gap: 14 }}>
        <Unseen>{t.ct.homeTitle}</Unseen>
        {wide ? null : <View style={s.between}><Head size={42} style={{ flex: 1 }}>{APP_NAME}</Head><InstallButton /><Who /></View>}
        <View style={{ gap: 4 }}>
          <Tx size={14} color={c.dim}>{`${t.ck.data(snap.patch.latest)} ${last} (${t.ct.clock}). ${t.madeOf}`}</Tx>
          <View style={[s.between, { gap: 14 }]}>
            <Pressable accessibilityRole="button" onPress={() => go({ k: 'patch' })} style={{ minHeight: 44, justifyContent: 'center', flex: 1 }}><Tx size={15} bold color={c.hot}>{t.whatChanged(status.live.latest)}</Tx></Pressable>
            {wide ? null : <><Pressable accessibilityRole="button" onPress={() => go({ k: 'settings' })} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={15} bold color={c.hot}>{t.me.settings}</Tx></Pressable><LangSwitch /></>}
          </View>
        </View>
        {oldApp ? <Tx size={14} bold>{t.oldApp}</Tx> : null}
        <SearchBox id="home-search" value={q} onChange={setQ} placeholder={t.searchAll} />
      </Full>
      {q ? <Found q={q} onOpen={open} clear={() => setQ('')} /> : (
        <>
          {/* The owner's order: their heroes with what changed on them, new guides of who they follow, the hero of the week and the three that win the most. Everything else comes after.
              Without new guides that place is of the hero of the week, and one line below the main blocks says there are none. */}
          <Mine shelf={<Shelf title={t.me.yourHeroes} ids={fav} why={me ? t.cl.favWhy : t.cl.favGuest} open={open} edit={() => go({ k: 'picks' })} />} />
          {guides.length ? <NewGuides list={guides} /> : null}
          <HeroOfTheWeek open={open} />
          <Section title={t.best} note={t.bestNote} stamp={<Stamp />}>
            {m.winners.length ? <Top rows={m.winners} open={open} /> : <NoData title={`${t.best}: ${t.noData}`} />}
            <Pressable testID="see-meta" accessibilityRole="button" onPress={seeAll} style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, backgroundColor: c.hot, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1 })}>
              <Tx bold size={17} color="#2A0B04">{t.seeAll}</Tx>
            </Pressable>
          </Section>
          <LearnCard />
          <Pressable testID="panel-card" accessibilityRole="button" {...panel.button} onPress={() => go({ k: 'panel' })} style={({ pressed }) => [s.card, { gap: 4, borderLeftWidth: 4, borderLeftColor: c.hot }, pressed && { opacity: 0.7 }]}><Head h={2} size={26}>{t.pn.title}</Head><Tx size={14} {...panel.lines}>{t.pn.card}</Tx><Tx testID="not-live" size={13} color={c.dim} {...panel.lines}>{t.ck.panel(last)}</Tx></Pressable>
          {CONNECTED && !guides.length ? <NoNewGuides /> : null}
          {wide ? null : <Row>
            <Chip label={goodText[lang].title} onPress={() => go({ k: 'items' })} /><Chip label={t.gr.learn} onPress={() => go({ k: 'learn' })} /><Chip label={t.me.compare} onPress={() => go({ k: 'compare', a: fav[0] ?? m.picked[0].id, b: fav[1], from: fav[0] ? 'mine' : 'first' })} />
            <Chip label={t.gr.news} onPress={() => go({ k: 'news' })} />{CONNECTED ? <Chip label={t.gr.invite} onPress={() => go({ k: 'invite' })} /> : null}<Chip label={t.cl.words.title} onPress={() => go({ k: 'learn', card: 'words' })} />
          </Row>}
          <Kept /><AskCard /><SummaryCard /><InstallCard />
          <Shelf title={t.recent} ids={recent} why={t.cl.recentWhy} open={open} />
          {CONNECTED ? <Featured /> : null}
          <Full><Footer /></Full>
        </>
      )}
    </Cols></ScrollView>
  );
}
