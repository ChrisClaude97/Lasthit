import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { find, SearchBox, useQuery } from './heroList';
import { before } from './pick';
import { inBracket } from './stats';
import { heroById, heroes, previous, useStore } from './store';
import type { Hero, Previous, Snapshot } from './types';
import { Portrait, PosChip } from './art';
import { MIN } from './config';
import { c, num, Tx } from './ui';

/** Heroes to start from: who pros play most in those positions, or who gets picked most in ranked. Always with the count behind it, from one patch. */
export function ideas(snap: Snapshot, prev: Previous | null, roles: number[], max = 12): { id: number; n: number; old: boolean }[] {
  if (!roles.length) return Object.entries(snap.heroes).map(([id, h]) => ({ id: Number(id), n: inBracket(h, 'all')[0], old: false })).sort((a, b) => b.n - a.n).slice(0, max);
  const count = (d: { pos?: [number, number, number][] } | undefined) => (d?.pos ?? []).filter((p) => roles.includes(p[0])).reduce((a, p) => a + p[1], 0);
  const list = heroes.map((h) => ({ id: h.id, n: count(snap.heroes[h.id]), old: false })).filter((x) => x.n >= MIN.position).sort((a, b) => b.n - a.n).slice(0, max);
  if (list.length >= 6) return list;
  return heroes.map((h) => ({ id: h.id, n: count(before(prev, snap, h.id)), old: true })).filter((x) => x.n >= MIN.position).sort((a, b) => b.n - a.n).slice(0, max);
}
export function Roles() {
  const { t, roles, setRoles } = useStore();
  return (
    <View style={{ gap: 8 }}>
      <Tx bold size={18}>{t.me.role}</Tx><Tx size={14} color={c.dim}>{t.me.roleNote}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[1, 2, 3, 4, 5].map((p) => <PosChip key={p} p={p} on={roles.includes(p)} onPress={() => setRoles(roles.includes(p) ? roles.filter((x) => x !== p) : [...roles, p])} />)}</View>
    </View>
  );
}
function Tile({ hero, sub, old }: { hero: Hero; sub?: string; old?: boolean }) {
  const { fav, toggleFav } = useStore(), on = fav.includes(hero.id);
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={hero.name} onPress={() => toggleFav(hero.id)} style={({ pressed }) => ({ width: '31.5%', gap: 5, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ borderRadius: 12, borderWidth: 3, borderColor: on ? c.hot : 'transparent', overflow: 'hidden', alignItems: 'center' }}>
        <Portrait hero={hero} w={104} r={8} />
        {on ? <View style={{ position: 'absolute', right: 4, top: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: c.hot, alignItems: 'center', justifyContent: 'center' }}><Tx size={15} bold color="#2A0B04" style={{ lineHeight: 20 }}>✓</Tx></View> : null}
      </View>
      <Tx size={14} bold={on} numberOfLines={1} style={{ textAlign: 'center' }}>{hero.name}</Tx>
      {sub ? <Tx size={13} color={old ? c.old : c.dim} style={{ textAlign: 'center', marginTop: -4 }}>{sub}</Tx> : null}
    </Pressable>
  );
}
const Grid = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: '2.7%', rowGap: 14 }}>{children}</View>;
/** Search, the ones already chosen, and suggestions with their games. */
export function HeroPicker({ id }: { id: string }) {
  const { t, lang, snap, roles, fav } = useStore(), [q, setQ] = useQuery(), list = useMemo(() => ideas(snap, previous, roles), [snap, roles]), old = list.some((x) => x.old);
  const mine = fav.map((x) => heroById.get(x)).filter((h) => !!h), join = roles.map((p) => t.posName[p]), names = join.length > 1 ? `${join.slice(0, -1).join(', ')} ${t.and} ${join[join.length - 1]}` : join[0];
  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 2 }}><Tx bold size={18}>{t.me.heroesQ}</Tx><Tx size={14} color={c.dim}>{fav.length ? t.me.chosen(fav.length) : t.me.noHeroes}</Tx></View>
      <SearchBox id={id} value={q} onChange={setQ} placeholder={t.search} />
      {q ? (() => { const hits = find(q).slice(0, 6); return hits.length ? <Grid>{hits.map((h) => <Tile key={h.id} hero={h} />)}</Grid> : <Tx color={c.dim}>{t.none}</Tx>; })() : (
        <>
          {mine.length ? <Grid>{mine.map((h) => <Tile key={h.id} hero={h} />)}</Grid> : null}
          <View style={{ gap: 10 }}>
            <Tx size={14} bold color={old ? c.old : c.dim}>{`${roles.length ? t.me.ideas(names) : t.me.ideasAll}. ${t.patch} ${old ? previous.patch : snap.patch.id}`}</Tx>
            <Grid>{list.filter((x) => !fav.includes(x.id)).map((x) => <Tile key={x.id} hero={heroById.get(x.id)!} sub={t.me.ideaN(num(x.n, lang))} old={x.old} />)}</Grid>
          </View>
        </>
      )}
    </View>
  );
}
