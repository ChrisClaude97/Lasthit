import { useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Page } from '../creators/parts';
import { Portrait } from '../art';
import { MIN } from '../config';
import { crafters } from '../crafters';
import { byPrice, extraKey, findGoods, type Good, type Kind } from '../goods';
import { fromWhere, GoodArt, GoodFacts, GoodLine, mmss, priceOf, useGoods, useTiers, Whom } from '../goodFacts';
import { goodText } from '../goodText';
import { DidYouMean, Nothing, SearchBox, useQuery } from '../heroList';
import { useNav } from '../nav';
import { GROUPS, isGroup } from '../routes';
import { tiersOf } from '../neutral';
import { heroById, heroes, items, useStore } from '../store';
import { c, Card, Chip, Head, NoData, num, pct, Row, s, Section, Tx } from '../ui';

type Group = (typeof GROUPS)[number];
/** Every item of the game, to look one up: the shop's, their pieces, the neutral ones and what Roshan and the Tormentor drop. With `of`, that item alone or that group. */
export default function Goods({ of }: { of?: string }) {
  const { by } = useGoods(), x = of && !isGroup(of) ? by.get(of) : undefined;
  return x ? <One x={x} /> : <List start={isGroup(of) ? of : undefined} lost={!!of && !isGroup(of)} />;
}
function One({ x }: { x: Good }) {
  const { lang, notes, t } = useStore(), { go } = useNav(), w = goodText[lang], from = fromWhere(x, lang, useTiers());
  return (
    <Page wide="read" title={x.n[lang]}>
      <View style={[s.between, { gap: 16 }]}><GoodArt x={x} w={92} /><View style={{ flex: 1, gap: 2 }}><Tx bold size={20}>{from ?? priceOf(x, lang)}</Tx>{lang === 'es' ? <Tx color={c.dim}>{x.n.en === x.n.es ? t.ex.goods.same : x.n.en}</Tx> : null}{x.who ? <Whom who={x.who} /> : null}</View></View>
      <Card><GoodFacts x={x} /></Card>{x.kind === 'neutral' ? <Who k={x.k} /> : null}
      <Tx size={13} color={c.dim}>{w.note(notes.teach?.v ?? '')}</Tx>
      <Row><Chip label={w.back} onPress={() => go({ k: 'items' })} />{x.kind === 'neutral' || x.kind === 'extra' ? <Chip label={w.nt.see} onPress={() => go({ k: 'items', of: 'neutral' })} /> : null}</Row>
    </Page>
  );
}
/** Which heroes craft a neutral item the most, in the position they do it in. */
function Who({ k }: { k: string }) {
  const { lang, snap, notes, t } = useStore(), { go } = useNav(), w = t.cs.items, list = useMemo(() => crafters(snap, heroes, tiersOf(notes), k), [snap, notes, k]);
  return (
    <Section title={w.who} note={list.length ? w.whoNote(MIN.neutral) : undefined}>
      {list.length ? <Card style={{ gap: 0, paddingVertical: 4 }}>{list.map((r, i) => { const h = heroById.get(r.id)!, say = `${t.posName[r.pos]}: ${w.whoRow(pct(r.k / r.n, lang, 0), num(r.k, lang), num(r.n, lang))}`; return (
        <Pressable key={`${r.id}.${r.pos}`} testID="who-takes" accessibilityRole="button" accessibilityLabel={`${h.name}, ${say}`} onPress={() => go({ k: 'hero', id: r.id, pos: r.pos })} style={({ pressed }) => [s.line, { minHeight: 60, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }, pressed && { opacity: 0.6 }]}><Portrait hero={h} w={56} /><View style={{ flex: 1 }}><Tx bold>{h.name}</Tx><Tx size={14} color={c.dim}>{say}</Tx></View></Pressable>); })}</Card> : <Tx size={14} color={c.dim}>{w.whoNone(MIN.neutral)}</Tx>}
    </Section>
  );
}
/** One item on the shelf: its picture, its name and its price, as in the shop. */
function Cell({ x, w }: { x: Good; w: number }) {
  const { lang } = useStore(), { go } = useNav(), price = x.kind === 'neutral' || x.kind === 'drop' ? '' : priceOf(x, lang);
  return (
    <Pressable testID="shelf-item" accessibilityRole="button" accessibilityLabel={price ? `${x.n[lang]}, ${price}` : x.n[lang]} onPress={() => go({ k: 'items', of: x.k })} style={({ pressed }) => ({ width: w, alignItems: 'center', gap: 3, paddingVertical: 6, opacity: pressed ? 0.6 : 1 })}>
      <GoodArt x={x} w={Math.min(64, w - 12)} /><Tx size={13} numberOfLines={3} style={{ textAlign: 'center', lineHeight: 16 }}>{x.n[lang]}</Tx>{x.c ? <Tx size={13} bold color={c.warn}>{num(x.c, lang)}</Tx> : null}
    </Pressable>
  );
}
/** One group of the shop with its name on top. */
function Shelf({ k, list }: { k: Exclude<Group, 'all'>; list: Good[] }) {
  const { lang } = useStore(), [box, setBox] = useState(0), across = Math.max(4, Math.floor(box / 104));
  return (
    <View testID={`shelf-${k}`} style={{ gap: 8 }}><Head size={22}>{goodText[lang].kinds[k]}</Head>
      <Card style={{ paddingHorizontal: 8, paddingVertical: 6 }}><View onLayout={(e) => setBox(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', minHeight: 100 }}>{box ? list.map((x) => <Cell key={x.k} x={x} w={Math.floor((box / across) * 100) / 100} />) : null}</View></Card>
    </View>
  );
}
function List({ start, lost }: { start?: Group; lost: boolean }) {
  const { lang, t, notes } = useStore(), { go } = useNav(), w = goodText[lang], { all } = useGoods(), [q, setQ] = useQuery(), group = start ?? 'all';
  const found = useMemo(() => findGoods(q, all), [q, all]), shelves = useMemo(() => GROUPS.flatMap((k) => (k === 'all' || (group !== 'all' && k !== group) ? [] : [{ k, list: all.filter((x) => x.kind === (k as Kind)).sort(k === 'drop' ? () => 0 : byPrice(lang)) }])).filter((x) => x.list.length), [all, group, lang]);
  // Without Valve's file of this patch there is nothing to say, and it says so.
  const there = !!notes.teach && (Object.keys(items).length > 0);
  return (
    <Page wide="own" title={group === 'all' ? w.title : w.kinds[group]}>
      {lost ? <NoData title={w.lost} /> : null}
      <SearchBox id="items-search" value={q} onChange={setQ} placeholder={w.search} />
      {there ? q.trim() ? (
        <View style={{ gap: 10 }}>
          {found.close && found.list.length ? <DidYouMean list={found.list.slice(0, 5).map((x) => x.n[lang])} /> : null}
          {found.list.length ? <Card style={{ gap: 0, paddingVertical: 4 }}>{found.list.map((x, i) => <GoodLine key={x.k} x={x} first={!i} />)}</Card> : <Nothing text={w.none(q.trim())} clear={() => setQ('')} />}
        </View>
      ) : (
        <>{group === 'neutral' ? <Neutral /> : shelves.map((x) => <Shelf key={x.k} k={x.k} list={x.list} />)}{group === 'all' ? null : <Row><Chip label={w.back} onPress={() => go({ k: 'items' })} /></Row>}</>
      ) : <NoData title={t.noData} />}
    </Page>
  );
}
/** A line that opens the page of its item. */
function Open({ k, name, children }: { k: string; name: string; children: ReactNode }) { const { go } = useNav(); return <Pressable testID="open-neutral" accessibilityRole="button" accessibilityLabel={name} onPress={() => go({ k: 'items', of: k })} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 48, opacity: pressed ? 0.6 : 1 })}>{children}</Pressable>; }
/** Neutral items by tier: from which minute, what each one costs, the items and the enchantments. */
export function Neutral() {
  const { lang, notes, t: said } = useStore(), w = goodText[lang].nt, x = notes.neutral, { by } = useGoods(); if (!x?.tiers.length) return <NoData title={said.noData} />;
  const [first] = x.tiers;
  return (
    <View testID="neutral" style={{ gap: 24 }}>
      <Section title={w.how}>
        <Card style={{ gap: 10 }}>{w.steps(first.cost, first.pick[0], first.pick[1]).map((p, i) => <View key={i} style={{ flexDirection: 'row', gap: 12 }}><Head size={24} color={c.hot} style={{ minWidth: 16 }}>{i + 1}</Head><Tx style={{ flex: 1 }}>{p}</Tx></View>)}<Tx size={14} color={c.dim}>{w.free(mmss(x.free))}</Tx></Card>
        <Tx size={14} color={c.dim}>{`${said.cs.items.open} ${w.picks}`}</Tx>
      </Section>
      {x.tiers.map((t, i) => (
        <Section key={t.at} title={w.tier(i + 1, mmss(t.at))} note={w.costs(t.cost, t.again)}>
          <Card style={{ gap: 14 }}>
            {t.items.map((g) => { const y = by.get(g.k)!; return <Open key={g.k} k={g.k} name={g.n[lang]}><GoodArt x={y} w={48} /><View style={{ flex: 1, gap: 2 }}><Tx bold>{g.n[lang]}</Tx>{g.d ? <Tx size={14}>{g.d[lang].replace(/\n+/g, ' ')}</Tx> : null}</View><Tx aria-hidden color={c.hot}>›</Tx></Open>; })}
          </Card>
          <Card style={{ gap: 12 }}>
            <Tx bold size={14} color={c.dim}>{w.extras}</Tx>
            {t.extra.map((e) => <Open key={e.k} k={extraKey(e.k, t.at)} name={e.n[lang]}><View style={{ flex: 1, gap: 1 }}><Tx bold size={15}>{e.n[lang]}</Tx><Tx size={14}>{e.d[lang].replace(/\n+/g, ', ')}</Tx><Whom who={e.who} /></View><Tx aria-hidden color={c.hot}>›</Tx></Open>)}
          </Card>
        </Section>
      ))}
    </View>
  );
}
