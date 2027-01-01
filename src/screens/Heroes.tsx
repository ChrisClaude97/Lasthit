import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { DidYouMean, HeroLine, Nothing, search, SearchBox, useQuery } from '../heroList';
import { pickPos, tagged, wonAt } from '../pick';
import { winners } from '../draft/options';
import { rate, thinRate, total } from '../stats';
import { Fresh, OldData } from '../Fresh';
import { MIN, THIN } from '../config';
import type { Hero } from '../types';
import { Attribute, PosPick, Portrait } from '../art';
import { fastText } from '../fastText';
import { useTitle, useView, viewAt } from '../address';
import { asQuery, fromQuery, useNav } from '../nav';
import { heroById, heroes, useStore } from '../store';
import { WrKey } from '../WrKey';
import { c, Chip, Head, num, Row, s, Tx } from '../ui';
import { RoleStamp, Stamp } from '../Stamp';
import { useCount } from '../wide';
import { pickText } from '../pickText';
import { scopeText } from '../scopeText';
import { useServer } from '../creators/api';
import MidwayCard from '../MidwayCard';

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={{ gap: 6 }}><Tx size={14} bold color={c.dim}>{label}</Tx><Row>{children}</Row></View>
);
/** A line of the list: the head of a block, or as many heroes as fit side by side. */
type Line = { k: 'big' | 'few'; n: number } | { k: 'row'; of: Hero[] };
export default function Heroes({ open }: { open: (id: number, pos?: number) => void }) {
  const { snap, t, lang, status, fav, roles } = useStore(), { me } = useServer(), { go } = useNav(), [q, setQ] = useQuery(), [was] = useState(() => fromQuery(viewAt('/heroes'))), one = (k: string, most: number) => { const n = Number(was(k)); return Number.isInteger(n) && n > 0 && n <= most ? n : 0; }, /** The position they tapped or the one of the address. Until then, the one of their profile. */ [picked, setPos] = useState<number | null>(() => one('pos', 5) || null), usual = roles[0] ?? 0, pos = picked ?? usual, [attr, setAttr] = useState(() => (['str', 'agi', 'int', 'all'].includes(was('attr')) ? was('attr') : '')), [cx, setCx] = useState(() => one('cx', 3));
  const [sort, setSort] = useState<'wr' | 'pick' | 'name'>(() => (was('sort') === 'pick' ? 'pick' : was('sort') === 'name' ? 'name' : 'wr')), [more, setMore] = useState(false), [how, setHow] = useState(false), cols = useCount();
  useView('/heroes', asQuery({ pos: pos || '', attr, cx: cx || '', sort: sort !== 'wr' && sort })); useTitle(t.heroes);
  /** Every filter that takes heroes off the list, the position too. The order isn't one: it takes nobody off. */
  const active = (pos ? 1 : 0) + (attr ? 1 : 0) + (cx ? 1 : 0), clear = () => { setPos(0); setAttr(''); setCx(0); };
  const { list, hidden, close } = useMemo(() => {
    const found = q.trim() ? search(q) : { list: heroes, close: false }, near = new Set(found.list);
    let rows = heroes.filter((h) => near.has(h) && (!attr || h.attr === attr) && (!cx || h.cx === cx)), hidden = 0;
    if (pos) rows = rows.filter((h) => { const p = pickPos(snap, h.id)?.v; if (!p) { hidden++; return false; } return p.some((x) => x.pos === pos); });
    // With a position, everything here is of that position: the order, the number and its games.
    // Without one, of all the positions. Either way the big samples go first: they are the first block, and the same first three as on the front page.
    const first = new Map(winners(snap, pos).map((x, i) => [x.id, -i])), of = (id: number) => (pos ? wonAt(snap, id, pos) ?? [0, 0] : total(snap.heroes[id]?.br));
    const score = (id: number) => (sort !== 'wr' ? of(id)[0] : first.get(id) ?? (pos ? of(id)[0] / 1e6 : rate(of(id), MIN.bracket) ?? -1) - 1e6);
    return { hidden, close: found.close, list: sort === 'name' ? rows : [...rows].sort((x, y) => score(y.id) - score(x.id)) };
  }, [q, pos, attr, cx, sort, snap]);
  /** Two blocks, so a high rate out of few games never stands next to the big samples without a word. By name there are none: that order doesn't look at any number. */
  const lines = useMemo((): Line[] => {
    const games = (id: number) => (pos ? wonAt(snap, id, pos)?.[0] ?? 0 : total(snap.heroes[id]?.br)[0]), pack = (l: Hero[]): Line[] => Array.from({ length: Math.ceil(l.length / cols) }, (_, i) => ({ k: 'row', of: l.slice(i * cols, (i + 1) * cols) }));
    if (sort === 'name' || q.trim()) return pack(list);
    const big = list.filter((h) => !thinRate(games(h.id))), few = list.filter((h) => thinRate(games(h.id)));
    return [...(big.length ? [{ k: 'big' as const, n: big.length }, ...pack(big)] : []), ...(few.length ? [{ k: 'few' as const, n: few.length }, ...pack(few)] : [])];
  }, [list, cols, sort, q, pos, snap]);
  /** With a position chosen, the line that counts its heroes also says how many are left with the other filters. */
  const w = t.ls.heroes, narrow = !!(attr || cx), typed = !!q.trim(), of = useMemo(() => (pos ? tagged(snap, pos).heroes : 0), [snap, pos]), left = pos && (narrow || typed) ? w.left(list.length, of, typed, narrow) : undefined;
  /** With the list filtered or searched, comparing starts with what is on it, in its position. Only with the whole list does it start with one of their heroes. */
  const compare = () => {
    const l = active || q.trim() ? list.slice(0, 7).map((h) => h.id) : [], own = fav.find((x) => heroById.has(x)), at = pos ? { pos } : {};
    go(l.length ? { k: 'draft', a: l[0], b: l[1], ...at, list: l } : { k: 'draft', a: own ?? list[0]?.id ?? heroes[0].id, ...at });
  };
  return (
    <FlatList key={cols} data={lines} keyExtractor={(x) => (x.k === 'row' ? x.of.map((h) => h.id).join() : x.k)} keyboardShouldPersistTaps="handled" initialNumToRender={12} contentContainerStyle={{ padding: cols > 1 ? 28 : 16, paddingBottom: 32 }}
      renderItem={({ item }) => {
        if (item.k !== 'row') { const g = w.order.groups, few = item.k === 'few', min = num(THIN.draft, lang), role = pos ? t.posName[pos] : ''; return <View testID={`block-${item.k}`} style={{ gap: 2, paddingTop: few ? 28 : 6, paddingBottom: 10, borderLeftWidth: 4, borderLeftColor: few ? c.warn : c.hot, paddingLeft: 12, marginBottom: 4 }}><Head h={2} size={26} color={few ? c.warn : c.ink}>{`${few ? g.few : g.big} (${item.n})`}</Head><Tx size={14}>{few ? g.fewWhy(min, role) : g.bigWhy(min, role)}</Tx></View>; }
        const one = (h: Hero) => <HeroLine key={h.id} hero={h} pos={pos} onPress={() => open(h.id, pos)} />;
        return <View style={{ borderBottomWidth: 1, borderBottomColor: c.line }}>{cols > 1 ? <View style={{ flexDirection: 'row', gap: 40 }}>{Array.from({ length: cols }, (_, i) => <View key={i} style={{ flex: 1 }}>{item.of[i] ? one(item.of[i]) : null}</View>)}</View> : one(item.of[0])}</View>;
      }}
      ListHeaderComponent={
        <View style={{ gap: 12, paddingBottom: 12 }}>
          <View style={s.between}>
            <Head h={1} size={36}>{t.heroes}</Head>
            <Pressable accessibilityRole="button" onPress={compare} style={{ minHeight: 44, justifyContent: 'center', marginLeft: 'auto', paddingHorizontal: 4 }}><Tx bold color={c.hot}>{t.me.compare}</Tx></Pressable>
            <Pressable accessibilityRole="button" aria-expanded={more} onPress={() => setMore(!more)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
              <Tx bold color={c.hot}>{active ? `${t.filters} (${active})` : t.filters}</Tx>
            </Pressable>
          </View>
          <SearchBox id="list-search" value={q} onChange={setQ} placeholder={t.search} />
          {q ? null : <MidwayCard />}
          <PosPick value={pos} any={t.all} onPick={setPos} />
          {/* Nobody tapped a position here: the list came filtered, so it says why and how to see them all. */}
          {picked === null && usual ? <View testID="saved-pos" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 10 }}><Tx size={14}>{(me ? scopeText[lang].savedMe : scopeText[lang].saved)(t.posName[usual])}</Tx><Pressable testID="saved-all" accessibilityRole="button" onPress={() => setPos(0)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx bold color={c.hot}>{scopeText[lang].all}</Tx></Pressable></View> : null}
          <Pressable testID="to-tiers" accessibilityRole="button" onPress={() => go({ k: 'tiers', ...(pos ? { pos } : {}) })} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Tx bold color={c.hot}>{pickText[lang].tier.link}</Tx></Pressable>
          {more ? (
            <View style={s.card}>
              <Group label={t.attribute}>{(['', 'str', 'agi', 'int', 'all'] as const).map((x) => <Chip key={x} label={x ? t.attr[x] : t.all} icon={x ? <Attribute attr={x} /> : undefined} on={attr === x} onPress={() => setAttr(x)} />)}</Group>
              <Group label={t.complexity}>{[0, 1, 2, 3].map((x) => <Chip key={x} label={x ? t.cx[x] : t.all} on={cx === x} onPress={() => setCx(x)} />)}</Group>
            </View>
          ) : null}
          {status.soon?.map((h) => <View key={h.id} style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}><Portrait hero={{ ...h, attr: 'all' } as Hero} w={96} /><View style={{ flex: 1, gap: 2 }}><Tx bold size={17}>{h.name}</Tx><Tx size={14} bold color={c.all}>{`${t.soonTag}, ${t.patch} ${status.live.latest}`}</Tx><Tx color={c.dim}>{t.noData}</Tx></View></View>)}
          {/* The whole meta lives here: the order is always in sight, not behind the filters. */}
          <View testID="meta" style={{ gap: 8 }}><Row>{(['wr', 'pick', 'name'] as const).map((x) => <Chip key={x} label={x === 'wr' ? t.best : x === 'pick' ? t.picked : t.byName} on={sort === x} onPress={() => setSort(x)} />)}</Row></View>
          {/* Every hero has its own number and its games on its line. What the list counts and how it goes opens with a tap: before, a page of text stood between the filters and the first hero. */}
          <View style={s.between}><Tx testID="count" bold accessibilityLiveRegion="polite">{t.au.results(list.length, heroes.length)}</Tx>{active ? <Pressable testID="clear" accessibilityRole="button" onPress={clear} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}><Tx bold color={c.hot}>{t.au.clear}</Tx></Pressable> : null}
            <Pressable testID="how-list" accessibilityRole="button" aria-expanded={how} onPress={() => setHow(!how)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4, marginLeft: 'auto' }}><Tx bold color={c.hot}>{`${fastText[lang].how} ${how ? '\u25B4' : '\u25BE'}`}</Tx></Pressable></View>
          {left ? <Tx testID="left" size={14}>{left}</Tx> : null}
          {how ? <View testID="list-how" style={{ gap: 2 }}><Tx testID="order" size={14}>{sort === 'wr' ? w.order.wr(num(THIN.draft, lang), !!pos) : sort === 'pick' ? w.order.pick(pos ? t.posName[pos] : '') : w.order.name()}</Tx>{pos ? <RoleStamp pos={pos} list left={left} /> : <Stamp />}{pos ? <Tx testID="role-list" size={14}>{w.only(t.posName[pos])}</Tx> : <Tx size={13} color={c.dim}>{t.pl.pickedShort}</Tx>}{pos ? null : <Tx size={13} color={c.dim}>{t.posFrom(snap.patch.latest)}</Tx>}</View> : null}
          <Fresh /><OldData />
          <WrKey />
          {close && list.length ? <DidYouMean list={list.map((h) => h.name)} /> : null}
          {pos && hidden ? <Tx size={14} color={c.dim}>{t.hiddenRole(hidden)}</Tx> : null}
        </View>
      }
      ListFooterComponent={list.length ? <Tx testID="list-end" size={14} color={c.dim} style={{ textAlign: 'center', paddingTop: 20 }}>{t.au.end(list.length, heroes.length)}</Tx> : undefined}
      ListEmptyComponent={<Nothing clear={() => { setQ(''); if (!q.trim()) clear(); }} label={q.trim() ? undefined : t.au.clear} />} />
  );
}
