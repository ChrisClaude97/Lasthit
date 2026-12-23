import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { HeroLine, match, SearchBox, useQuery } from '../heroList';
import { pickPos } from '../pick';
import { bracketMatches, inBracket, rate } from '../stats';
import type { Hero } from '../types';
import { Attribute, PosChip, Portrait } from '../art';
import { useNav } from '../nav';
import { heroById, heroes, previous, useStore } from '../store';
import { c, Chip, Head, Row, s, Tx } from '../ui';
import { BRACKETS } from './Home';
import { Stamp } from '../Stamp';

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <View style={{ gap: 6 }}><Tx size={14} bold color={c.dim}>{label}</Tx><Row>{children}</Row></View>
);
export default function Heroes({ open }: { open: (id: number) => void }) {
  const { snap, t, status, fav } = useStore(), { go } = useNav(), [q, setQ] = useQuery(), [pos, setPos] = useState(0), [attr, setAttr] = useState(''), [cx, setCx] = useState(0);
  const [b, setB] = useState('all'), [sort, setSort] = useState<'wr' | 'pick' | 'name'>('wr'), [more, setMore] = useState(false);
  const active = (attr ? 1 : 0) + (cx ? 1 : 0) + (b !== 'all' ? 1 : 0) + (sort !== 'wr' ? 1 : 0);
  const { list, hidden } = useMemo(() => {
    let rows = heroes.filter((h) => match(h, q) && (!attr || h.attr === attr) && (!cx || h.cx === cx)), hidden = 0;
    if (pos) rows = rows.filter((h) => { const p = pickPos(snap, previous, h.id)?.v; if (!p) { hidden++; return false; } return p.some((x) => x.pos === pos); });
    const score = (id: number) => { const x = inBracket(snap.heroes[id], b); return sort === 'wr' ? rate(x, 200) ?? -1 : x[0]; };
    return { hidden, list: sort === 'name' ? rows : [...rows].sort((x, y) => score(y.id) - score(x.id)) };
  }, [q, pos, attr, cx, b, sort, snap]);
  return (
    <FlatList data={list} keyExtractor={(h) => String(h.id)} keyboardShouldPersistTaps="handled" initialNumToRender={12} contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
      renderItem={({ item }) => <HeroLine hero={item} bracket={b} onPress={() => open(item.id)} />}
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.line }} />}
      ListHeaderComponent={
        <View style={{ gap: 12, paddingBottom: 12 }}>
          <View style={s.between}>
            <Head size={36}>{t.heroes}</Head>
            <Pressable accessibilityRole="button" onPress={() => go({ k: 'compare', a: fav.find((x) => heroById.has(x)) ?? list[0]?.id ?? heroes[0].id })} style={{ minHeight: 44, justifyContent: 'center', marginLeft: 'auto', paddingHorizontal: 4 }}><Tx bold color={c.hot}>{t.me.compare}</Tx></Pressable>
            <Pressable accessibilityRole="button" aria-expanded={more} onPress={() => setMore(!more)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
              <Tx bold color={c.hot}>{active ? `${t.filters} (${active})` : t.filters}</Tx>
            </Pressable>
          </View>
          <SearchBox id="list-search" value={q} onChange={setQ} placeholder={t.search} />
          <Row>{[0, 1, 2, 3, 4, 5].map((p) => <PosChip key={p} p={p} on={pos === p} onPress={() => setPos(p)} />)}</Row>
          {more ? (
            <View style={s.card}>
              <Group label={t.sort}>{(['wr', 'pick', 'name'] as const).map((x) => <Chip key={x} label={x === 'wr' ? t.byWr : x === 'pick' ? t.byPick : t.byName} on={sort === x} onPress={() => setSort(x)} />)}</Group>
              <Group label={t.rank}>{BRACKETS.map((x) => <Chip key={x} label={x === 'all' ? t.all : t.brackets[Number(x)]} on={x === b} onPress={() => setB(x)} />)}</Group>
              <Group label={t.attribute}>{(['', 'str', 'agi', 'int', 'all'] as const).map((x) => <Chip key={x} label={x ? t.attr[x] : t.all} icon={x ? <Attribute attr={x} /> : undefined} on={attr === x} onPress={() => setAttr(x)} />)}</Group>
              <Group label={t.complexity}>{[0, 1, 2, 3].map((x) => <Chip key={x} label={x ? t.cx[x] : t.all} on={cx === x} onPress={() => setCx(x)} />)}</Group>
            </View>
          ) : null}
          {status.soon?.map((h) => <View key={h.id} style={[s.card, { flexDirection: 'row', alignItems: 'center' }]}><Portrait hero={{ ...h, attr: 'all' } as Hero} w={96} /><View style={{ flex: 1, gap: 2 }}><Tx bold size={17}>{h.name}</Tx><Tx size={14} bold color={c.all}>{`${t.soonTag}, ${t.patch} ${status.live.id}`}</Tx><Tx color={c.dim}>{t.noData}</Tx></View></View>)}
          <View style={{ gap: 2 }}><Stamp n={b === 'all' ? undefined : bracketMatches(snap, b)} of={b === 'all' ? undefined : t.stampIn(t.brackets[Number(b)])} /><Tx size={13} color={c.dim}>{t.posFrom(snap.patch.id)}</Tx></View>
          {pos && hidden ? <Tx size={14} color={c.dim}>{t.hiddenRole(hidden)}</Tx> : null}
        </View>
      }
      ListEmptyComponent={<Tx color={c.dim}>{t.none}</Tx>} />
  );
}
