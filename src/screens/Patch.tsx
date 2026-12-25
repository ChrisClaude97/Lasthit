import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Page } from '../creators/parts';
import { Changes, Newcomer, ToGuide } from '../hero/Changes';
import { Portrait } from '../art';
import { Nothing, SearchBox, useHits, useQuery } from '../heroList';
import { blocks, variantsOf } from '../pick';
import { heroes, items, useStore } from '../store';
import { c, Card, Chip, day, Head, num, Row, s, Section, Tx, when } from '../ui';
import { goodText } from '../goodText';
import { useNav } from '../nav';
import { ENOUGH_RANKED } from '../config';
import type { Hero } from '../types';

const PARTS = ['builds', 'plan', 'lane', 'farm', 'obj', 'sight', 'change'] as const;
type Part = (typeof PARTS)[number];
/** How many heroes the list shows before somebody asks for the rest. */
export const FIRST = 10;
/** One hero of the list. It lives outside the page on purpose: inside, every time the page was drawn again the line was a new one, and a tap in progress was lost. */
function Line({ hero: h, n, on, press }: { hero: Hero; n: number; on: boolean; press: () => void }) {
  const { t } = useStore(), fresh = !n && !!h.fresh;
  return (
    <View>
      <Pressable testID="patch-hero" accessibilityRole="button" aria-expanded={on} onPress={press} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
        <Portrait hero={h} w={64} />
        <View style={{ flex: 1 }}><Tx bold numberOfLines={2}>{h.name}</Tx><Tx size={14} bold={fresh} color={fresh ? c.good : c.dim}>{n ? t.changesN(n) : fresh ? t.freshHero : t.noChanges}</Tx></View>
        <Tx size={22} color={c.dim}>{on ? '−' : '+'}</Tx>
      </Pressable>
      {on ? <View style={{ paddingBottom: 14, gap: 12 }}>{n ? <Changes hero={h} /> : fresh ? <Newcomer hero={h} /> : null}<ToGuide hero={h} /></View> : null}
    </View>
  );
}
/** What the newest patch is, what already uses its games, and what Valve changed on each hero. The person's own heroes go first. */
export default function PatchPage({ hero }: { hero?: number }) {
  const { t, lang, snap, status, notes, late, fav } = useStore(), [q, setQ] = useQuery(), [open, setOpen] = useState(hero ?? 0), [whole, setWhole] = useState(false), { live } = status, { go } = useNav();
  const table = useMemo(() => {
    const [rk, pro] = (['ranked', 'pro'] as const).map((side) => { const all = heroes.map((h) => ({ ...blocks(h, snap, items, side), change: variantsOf(snap, h.id, side) })); return (k: Part) => all.filter((b) => b[k]).length; });
    return PARTS.map((k, i) => ({ name: t.partNames[i], rk: rk(k), pro: pro(k) }));
  }, [snap, t]);
  const known = notes.patch === live.id, count = (id: number) => notes.heroes[id]?.length ?? 0, rows = known ? heroes : [], told = t.changesOf(rows.filter((h) => count(h.id)).length, heroes.length), mine = rows.filter((h) => fav.includes(h.id)), rest = rows.filter((h) => !fav.includes(h.id)).sort((a, b) => Number(b.id === hero) - Number(a.id === hero)), shown = whole ? rest : rest.slice(0, FIRST), { hits, line: close } = useHits(q, heroes.length);
  const line = (h: Hero) => <Line key={h.id} hero={h} n={count(h.id)} on={open === h.id} press={() => setOpen(open === h.id ? 0 : h.id)} />;
  return (
    <Page title={`${t.patch} ${live.latest}`}>
      {known ? <SearchBox id="patch-search" value={q} onChange={setQ} placeholder={t.search} /> : null}
      {/* While somebody searches there is one list, with their own heroes in it: the same hero never comes twice. */}
      {known && q.trim() ? <Section title={t.allChanges} note={t.valveText}><View testID="patch-hits" style={{ gap: 8 }}>{close}{hits.length ? <><Tx testID="count" size={14} color={c.dim}>{t.au.results(hits.length, heroes.length)}</Tx><Card style={{ gap: 0, paddingVertical: 4 }}>{hits.map(line)}</Card></> : <Nothing clear={() => setQ('')} />}</View></Section> : <>
      {mine.length ? <Section title={t.yourChanges} note={t.valveText}><Card style={{ gap: 0, paddingVertical: 4 }}>{[...mine].sort((a, b) => Number(b.id === hero) - Number(a.id === hero)).map(line)}</Card></Section> : null}
      <Card style={{ gap: 10 }}>
        {live.seen ? <Tx>{t.seenAt(when(live.seen, lang))}</Tx> : null}
        <Tx>{live.first ? t.firstPro(day(live.first, lang)) : t.noPro}</Tx>
        {late ? <Tx bold color={c.old}>{t.lateBar(live.latest, snap.patch.latest)}</Tx> : null}
        <Tx color={c.dim}>{late ? t.soFar(live.latest, num(live.pro, lang), num(live.ranked ?? 0, lang)) : t.usingNow(live.latest, num(snap.sources.pro.matches, lang), num(snap.sources.ranked.matches, lang))}</Tx>
        {status.wait ? <Tx color={c.dim}>{status.wait === 'facts' ? t.waitFacts : t.waitMatches(num(ENOUGH_RANKED, lang))}</Tx> : null}
        {status.soon?.length ? <Tx>{t.newHeroes(status.soon.map((x) => x.name).join(', '))}</Tx> : null}
      </Card>
      <Section title={t.partsTitle(snap.patch.latest)} note={t.partsNote(heroes.length)}>
        <Card testID="parts" style={{ gap: 0, paddingVertical: 8 }}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-end', paddingVertical: 8 }}><View style={{ flex: 1 }} />{[t.partsHigh, t.partsPro].map((x, i) => <Tx key={x} size={14} bold color={i ? c.dim : c.good} style={{ width: 96, textAlign: 'right' }}>{x}</Tx>)}</View>
          {table.map((r) => <View key={r.name} testID="part" accessible accessibilityLabel={`${r.name}. ${t.partsHigh}: ${t.ofHeroes(r.rk, heroes.length)}. ${t.partsPro}: ${t.ofHeroes(r.pro, heroes.length)}`} style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 44, borderTopWidth: 1, borderTopColor: c.line }}><Tx bold style={{ flex: 1 }}>{r.name}</Tx><Head size={24} style={{ width: 96, textAlign: 'right' }}>{r.rk}</Head><Head size={24} color={c.dim} style={{ width: 96, textAlign: 'right' }}>{r.pro}</Head></View>)}
        </Card>
        <Tx size={14} color={c.dim}>{t.partsWhy}</Tx>
      </Section>
      <Section title={t.fx.inPatch}>
        <Card testID="patch-innate" style={{ gap: 10 }}><Tx>{t.fx.inPatchNote}</Tx><Tx>{t.fx.facets}</Tx><Row><Chip label={goodText[lang].nt.see} onPress={() => go({ k: 'items', of: 'neutral' })} /><Chip label={goodText[lang].title} onPress={() => go({ k: 'items' })} /><Chip label={t.fx.seeGoals} onPress={() => go({ k: 'map', tab: 3 })} /></Row></Card>
      </Section>
      <Section title={mine.length ? t.otherChanges : t.allChanges} note={known ? `${told}${mine.length ? '' : ` ${t.valveText}`}` : undefined}>
        {known ? <>
          {rest.length > FIRST && !whole ? <Tx testID="patch-first" size={14} color={c.dim}>{t.pv.list.first(FIRST, rest.length)}</Tx> : null}
          <Card testID="patch-others" style={{ gap: 0, paddingVertical: 4 }}>{shown.map(line)}
            {rest.length > FIRST ? <Pressable testID="patch-more" accessibilityRole="button" aria-expanded={whole} onPress={() => setWhole(!whole)} style={({ pressed }) => ({ minHeight: 52, justifyContent: 'center', alignItems: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold color={c.hot}>{whole ? t.pv.list.less : t.pv.list.more(rest.length - FIRST)}</Tx></Pressable> : null}
          </Card></> : <Tx color={c.dim}>{t.noNotes}</Tx>}
      </Section></>}
    </Page>
  );
}
