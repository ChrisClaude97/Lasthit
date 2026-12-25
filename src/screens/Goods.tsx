import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useView, viewAt } from '../address';
import { Page } from '../creators/parts';
import { byPrice, findGoods, type Good, type Kind } from '../goods';
import { fromWhere, GoodArt, GoodFacts, GoodLine, mmss, priceOf, useGoods, useTiers, Whom } from '../goodFacts';
import { goodText } from '../goodText';
import { DidYouMean, SearchBox, useQuery } from '../heroList';
import { useNav } from '../nav';
import { GROUPS, isGroup } from '../routes';
import { items, useStore } from '../store';
import { c, Card, Chip, Head, NoData, Row, s, Section, Tx } from '../ui';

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
      <Card><GoodFacts x={x} /></Card>
      <Tx size={13} color={c.dim}>{w.note(notes.teach?.v ?? '')}</Tx>
      <Row><Chip label={w.back} onPress={() => go({ k: 'items' })} />{x.kind === 'neutral' || x.kind === 'extra' ? <Chip label={w.nt.see} onPress={() => go({ k: 'items', of: 'neutral' })} /> : null}</Row>
    </Page>
  );
}
function List({ start, lost }: { start?: Group; lost: boolean }) {
  const { lang, t, notes, snap } = useStore(), w = goodText[lang], { all } = useGoods(), [q, setQ] = useQuery(), [group, setGroup] = useState<Group>(() => { const was = viewAt('/items').slice(1); return start ?? (isGroup(was) ? was : 'all'); });
  /** The dearest ones the game itself leaves in English, as an example. */
  const same = useMemo(() => all.filter((x) => x.kind === 'up' && x.n.es === x.n.en).sort((a, b) => (b.c ?? 0) - (a.c ?? 0)).slice(0, 3).map((x) => x.n.es).join(', '), [all]);
  useView('/items', group === 'all' ? '' : `/${group}`);
  const found = useMemo(() => findGoods(q, all), [q, all]), rows = useMemo(() => {
    const kinds: Kind[] = group === 'all' ? ['use', 'one', 'up', 'part'] : [group as Kind], l = all.filter((x) => kinds.includes(x.kind)); return group === 'drop' ? l : [...l].sort(byPrice(lang));
  }, [all, group, lang]);
  // Without Valve's file of this patch there is nothing to say, and it says so.
  const there = !!notes.teach && (Object.keys(items).length > 0);
  return (
    <Page wide="read" title={w.title}>
      {lost ? <NoData title={w.lost} /> : null}
      <Tx color={c.dim}>{`${w.note(notes.teach?.v ?? snap.patch.latest)}${lang === 'es' && same.length ? ` ${t.ex.goods.sameNote(same)}` : ''}`}</Tx>
      <SearchBox id="items-search" value={q} onChange={setQ} placeholder={w.search} />
      {there ? q.trim() ? (
        <View style={{ gap: 10 }}>
          {found.close && found.list.length ? <DidYouMean list={found.list.slice(0, 5).map((x) => x.n[lang])} /> : null}
          {found.list.length ? <><Tx testID="count" size={14} color={c.dim}>{w.count(found.list.length)}</Tx><Card style={{ gap: 0, paddingVertical: 4 }}>{found.list.map((x, i) => <GoodLine key={x.k} x={x} first={!i} />)}</Card></> : <Tx color={c.dim}>{w.none(q.trim())}</Tx>}
        </View>
      ) : (
        <>
          <Row>{GROUPS.map((k) => <Chip key={k} label={w.kinds[k]} on={group === k} onPress={() => setGroup(k)} />)}</Row>
          {group === 'neutral' ? <Neutral /> : <View style={{ gap: 10 }}><Tx testID="count" size={14} color={c.dim}>{w.count(rows.length)}</Tx><Card style={{ gap: 0, paddingVertical: 4 }}>{rows.map((x, i) => <GoodLine key={x.k} x={x} first={!i} />)}</Card></View>}
        </>
      ) : <NoData title={t.noData} />}
    </Page>
  );
}
/** Neutral items by tier: from which minute, what each one costs, the items and the enchantments. */
export function Neutral() {
  const { lang, notes, t: said } = useStore(), w = goodText[lang].nt, x = notes.neutral, { by } = useGoods(); if (!x?.tiers.length) return <NoData title={said.noData} />;
  const [first] = x.tiers;
  return (
    <View testID="neutral" style={{ gap: 24 }}>
      <Section title={w.how}>
        <Card style={{ gap: 10 }}>{w.steps(first.cost, first.pick[0], first.pick[1]).map((p, i) => <View key={i} style={{ flexDirection: 'row', gap: 12 }}><Head size={24} color={c.hot} style={{ minWidth: 16 }}>{i + 1}</Head><Tx style={{ flex: 1 }}>{p}</Tx></View>)}<Tx size={14} color={c.dim}>{w.free(mmss(x.free))}</Tx></Card>
        <Tx size={14} color={c.dim}>{w.picks}</Tx>
      </Section>
      {x.tiers.map((t, i) => (
        <Section key={t.at} title={w.tier(i + 1, mmss(t.at))} note={w.costs(t.cost, t.again)}>
          <Card style={{ gap: 14 }}>
            {t.items.map((g) => { const y = by.get(g.k)!; return <View key={g.k} style={{ flexDirection: 'row', gap: 12 }}><GoodArt x={y} w={48} /><View style={{ flex: 1, gap: 2 }}><Tx bold>{g.n[lang]}</Tx>{g.d ? <Tx size={14}>{g.d[lang].replace(/\n+/g, ' ')}</Tx> : null}</View></View>; })}
          </Card>
          <Card style={{ gap: 12 }}>
            <Tx bold size={14} color={c.dim}>{w.extras}</Tx>
            {t.extra.map((e) => <View key={e.k} style={{ gap: 1 }}><Tx bold size={15}>{e.n[lang]}</Tx><Tx size={14}>{e.d[lang].replace(/\n+/g, ', ')}</Tx><Whom who={e.who} /></View>)}
          </Card>
        </Section>
      ))}
    </View>
  );
}
