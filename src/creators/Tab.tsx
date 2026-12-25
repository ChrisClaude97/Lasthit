import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { HeroLine, SearchBox, useHits } from '../heroList';
import LangSwitch from '../LangSwitch';
import { useTitle } from '../address';
import { useNav, useShown } from '../nav';
import { useStore } from '../store';
import { c, Card, Chip, Head, NoData, Row, s, Section, Tx } from '../ui';
import { Cols, Full, useWide } from '../wide';
import { CONNECTED, useLoad, useServer, type GuideCard, type Person } from './api';
import { DataGuides, Deal, Example } from './Welcome';
import { Avatar, Button, GuideRow, Icon, PATHS, PersonRow, Status } from './parts';

type Ranking = { top: Person[]; week: GuideCard[]; fresh: Person[] };
/** Bell and account, on top of the section. */
function Corner() {
  const { t } = useStore(), { me, unread } = useServer(), { go } = useNav();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {me ? <Pressable accessibilityRole="button" accessibilityLabel={`${t.cr.notices}${unread ? `: ${unread}` : ''}`} onPress={() => go({ k: 'notices' })} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={PATHS.bell} size={26} />{unread ? <View style={{ position: 'absolute', top: 6, right: 5, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.hot, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}><Tx size={12} bold color="#2A0B04" style={{ lineHeight: 16 }}>{unread > 99 ? '99' : unread}</Tx></View> : null}
      </Pressable> : null}
      <Pressable accessibilityRole="button" accessibilityLabel={t.cr.account} onPress={() => go({ k: 'account' })} style={{ minWidth: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>{me ? <Avatar by={me} size={36} /> : <Icon d={PATHS.person} size={28} />}</Pressable>
    </View>
  );
}
/** `none`: nobody has published yet, so there is nobody to find. */
function Found({ q, none }: { q: string; none: boolean }) {
  const { t } = useStore(), { go } = useNav(), [asked, setAsked] = useState(q), { hits: hero, line } = useHits(q, 5);
  useEffect(() => { const x = setTimeout(() => setAsked(q), 300); return () => clearTimeout(x); }, [q]);
  const { data, error, load } = useLoad<{ list: Person[] }>(!none && asked.trim().length > 1 ? `/api/search?q=${encodeURIComponent(asked.trim())}` : null);
  return (
    <>
      {hero.length ? <Section title={t.cr.heroesFound} note={none ? t.cl.meanwhile.found : undefined}>{line}<View>{hero.map((h) => <HeroLine key={h.id} hero={h} onPress={() => go({ k: 'guides', hero: h.id })} />)}</View></Section> : null}
      {none ? <Section title={t.cr.peopleFound}><Tx testID="nobody-yet" color={c.dim}>{t.cl.meanwhile.nobody}</Tx></Section> : asked.trim().length > 1 ? <Section title={t.cr.peopleFound}>{data ? (data.list.length ? <View>{data.list.map((p) => <PersonRow key={p.name} p={p} />)}</View> : <Tx color={c.dim}>{t.cr.nobody}</Tx>) : <Status error={error} retry={load} />}</Section> : null}
    </>
  );
}
/** Nobody has published yet. It says so, tells how it works and lets anybody try it, without an account and without made-up guides. */
function First() {
  const { t } = useStore(), { me } = useServer(), { go } = useNav(), wide = useWide();
  return (
    <Full><Section title={t.cr.emptyTitle} note={t.cr.emptyWhy}>
      <Card testID="first-guide" style={{ gap: wide ? 22 : 16, padding: wide ? 24 : 16 }}>
        <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 28 : 16 }}>{t.cr.steps.map(([a, d], i) => <View key={a} style={{ flexDirection: 'row', gap: 12, ...(wide ? { flex: 1 } : null) }}><Head size={26} color={c.hot} style={{ width: 20 }}>{i + 1}</Head><View style={{ flex: 1, gap: 2 }}><Tx bold>{a}</Tx><Tx size={15} color={c.dim}>{d}</Tx></View></View>)}</View>
        <View style={wide ? { width: 320 } : null}><Button label={me ? t.cr.publish : t.cr.tryIt} onPress={() => go({ k: 'write' })} /></View>{me ? null : <Tx testID="needs-account" size={14} color={c.dim}>{t.au.maker.needs}</Tx>}
      </Card>
    </Section></Full>
  );
}
export default function CreatorsTab() {
  const shown = useShown(), wide = useWide();
  const { t } = useStore(), { me } = useServer(), { go } = useNav(), [q, setQ] = useState(''), [by, setBy] = useState<keyof Ranking>('top'), [seen, setSeen] = useState(shown);
  useEffect(() => { if (shown) setSeen(true); }, [shown]); useTitle(t.cr.title);
  const { data: rank, error, load } = useLoad<Ranking>(seen ? '/api/ranking' : null), home = useLoad<{ featured: GuideCard | null }>(seen ? '/api/home' : null);
  const list = rank?.[by] ?? [], empty = !!rank && !rank.top.length && !rank.week.length && !rank.fresh.length && !!home.data && !home.data.featured;
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 32 }}><Cols whole>
      <Full style={{ gap: 12 }}>
        <View style={s.between}><Head h={1} size={36} style={{ flex: 1 }}>{t.cr.title}</Head>{CONNECTED ? <Corner /> : null}{wide ? null : <LangSwitch />}</View>
        <Tx size={15} color={c.dim}>{t.cr.intro}</Tx>
        <SearchBox id="creator-search" value={q} onChange={setQ} placeholder={empty ? t.search : t.cr.search} />
      </Full>
      {q ? <Found q={q} none={empty} /> : !rank ? <Status error={error} retry={() => { load(); home.load(); }} /> : (
        <>
          {empty ? <><First /><DataGuides /><Full><Example /></Full><Deal /></> : null}
          {home.data?.featured ? <Section title={t.cr.featured}><GuideRow g={home.data.featured} /></Section> : null}
          {empty && !me ? null : <View style={{ gap: 10 }}>{empty ? null : <><Button label={t.cr.publish} onPress={() => go({ k: 'write' })} />{me ? null : <Tx testID="needs-account" size={14} color={c.dim}>{t.au.maker.needs}</Tx>}</>}{me ? <Button tone="plain" label={t.cr.following} onPress={() => go({ k: 'following' })} /> : null}{me?.owner ? <Button tone="plain" label={t.gr.board} onPress={() => go({ k: 'owner' })} /> : null}</View>}
          {empty ? null : <Section title={t.cr.ranking} note={{ top: t.cr.topNote, week: t.cr.weekNote, fresh: t.cr.freshNote }[by]}>
            <Row>{(['top', 'week', 'fresh'] as const).map((k) => <Chip key={k} label={t.cr[k]} on={by === k} onPress={() => setBy(k)} />)}</Row>
            {!list.length ? <NoData title={t.cr.rankEmpty} /> : by === 'week' ? <View style={{ gap: 12 }}>{rank.week.map((g) => <GuideRow key={g.id} g={g} />)}</View>
              : <Card style={{ gap: 0, paddingVertical: 6 }}>{(list as Person[]).map((p) => <PersonRow key={p.name} p={p} />)}</Card>}
          </Section>}
          {empty ? null : <Deal short />}
        </>
      )}
      {empty ? null : <Button tone="plain" label={t.gr.readRules} onPress={() => go({ k: 'legal', doc: 'rules' })} />}<Tx size={14} color={c.dim}>{t.legal}</Tx>
    </Cols></ScrollView>
  );
}
