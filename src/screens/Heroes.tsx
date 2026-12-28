import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { DidYouMean, HeroLine, Nothing, search, SearchBox, useQuery } from '../heroList';
import { pickPos, tagged, wonAt } from '../pick';
import { winners } from '../draft/options';
import { meta, rate, total } from '../stats';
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

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={{ gap: 6 }}><Tx size={14} bold color={c.dim}>{label}</Tx><Row>{children}</Row></View>
);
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
    // Without one, the same order as the three on the front page: the ones hardly anybody picks go last.
    const first = new Map((pos ? winners(snap, pos) : meta(snap).winners).map((x, i) => [x.id, -i])), of = (id: number) => (pos ? wonAt(snap, id, pos) ?? [0, 0] : total(snap.heroes[id]?.br));
    const score = (id: number) => (sort !== 'wr' ? of(id)[0] : first.get(id) ?? (pos ? of(id)[0] / 1e6 : rate(of(id), MIN.bracket) ?? -1) - 1e6);
    return { hidden, close: found.close, list: sort === 'name' ? rows : [...rows].sort((x, y) => score(y.id) - score(x.id)) };
  }, [q, pos, attr, cx, sort, snap]);
  /** With a position chosen, the line that counts its heroes also says how many are left with the other filters. */
  const w = t.ls.heroes, narrow = !!(attr || cx), typed = !!q.trim(), of = useMemo(() => (pos ? tagged(snap, pos).heroes : 0), [snap, pos]), left = pos && (narrow || typed) ? w.left(list.length, of, typed, narrow) : undefined;
  /** With the list filtered or searched, comparing starts with what is on it, in its position. Only with the whole list does it start with one of their heroes. */
  const compare = () => {
    const l = active || q.trim() ? list.slice(0, 7).map((h) => h.id) : [], own = fav.find((x) => heroById.has(x)), at = pos ? { pos } : {};
    go(l.length ? { k: 'compare', a: l[0], from: 'list', ...at, list: l } : { k: 'compare', a: own ?? list[0]?.id ?? heroes[0].id, from: own ? 'mine' : 'first', ...at });
  };
  return (
    <FlatList key={cols} numColumns={cols} columnWrapperStyle={cols > 1 ? { gap: 40 } : undefined} data={list} keyExtractor={(h) => String(h.id)} keyboardShouldPersistTaps="handled" initialNumToRender={12} contentContainerStyle={{ padding: cols > 1 ? 28 : 16, paddingBottom: 32 }}
      renderItem={({ item }) => (cols > 1 ? <View style={{ flex: 1, maxWidth: `${100 / cols}%` }}><HeroLine hero={item} pos={pos} onPress={() => open(item.id, pos)} /></View> : <HeroLine hero={item} pos={pos} onPress={() => open(item.id, pos)} />)}
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.line }} />}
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
          {how ? <View testID="list-how" style={{ gap: 2 }}><Tx testID="order" size={14}>{sort === 'wr' ? w.order.wr(pos ? num(THIN.draft, lang) : '') : sort === 'pick' ? w.order.pick(pos ? t.posName[pos] : '') : w.order.name()}</Tx>{pos ? <RoleStamp pos={pos} list left={left} /> : <Stamp />}{pos ? <Tx testID="role-list" size={14}>{w.only(t.posName[pos])}</Tx> : <Tx size={13} color={c.dim}>{t.pl.pickedShort}</Tx>}{pos ? null : <Tx size={13} color={c.dim}>{t.posFrom(snap.patch.latest)}</Tx>}</View> : null}
          <WrKey />
          {close && list.length ? <DidYouMean list={list.map((h) => h.name)} /> : null}
          {pos && hidden ? <Tx size={14} color={c.dim}>{t.hiddenRole(hidden)}</Tx> : null}
        </View>
      }
      ListFooterComponent={list.length ? <Tx testID="list-end" size={14} color={c.dim} style={{ textAlign: 'center', paddingTop: 20 }}>{t.au.end(list.length, heroes.length)}</Tx> : undefined}
      ListEmptyComponent={<Nothing clear={() => { setQ(''); if (!q.trim()) clear(); }} label={q.trim() ? undefined : t.au.clear} />} />
  );
}
