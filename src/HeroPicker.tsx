import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { DidYouMean, Nothing, search, SearchBox, useQuery } from './heroList';
import { total } from './stats';
import { heroById, heroes, useStore } from './store';
import type { Hero, Snapshot } from './types';
import { Portrait, PosChip } from './art';
import { MIN } from './config';
import { c, num, Tx } from './ui';

/** Heroes to start from: who pros play most in those positions, or who gets picked most at 7,000 MMR or more. Always with the count behind it. */
export function ideas(snap: Snapshot, roles: number[], max = 12): { id: number; n: number }[] {
  const count = (h: Hero) => (roles.length ? (snap.heroes[h.id]?.pos ?? []).filter((p) => roles.includes(p[0])).reduce((a, p) => a + p[1], 0) : total(snap.heroes[h.id]?.br)[0]);
  return heroes.map((h) => ({ id: h.id, n: count(h) })).filter((x) => x.n >= MIN.position).sort((a, b) => b.n - a.n).slice(0, max);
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
function Tile({ hero, sub }: { hero: Hero; sub?: string }) {
  const { fav, toggleFav } = useStore(), on = fav.includes(hero.id);
  return (
    <Pressable accessibilityRole="checkbox" aria-checked={on} accessibilityLabel={hero.name} onPress={() => toggleFav(hero.id)} style={({ pressed }) => ({ width: '31.5%', gap: 5, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ borderRadius: 12, borderWidth: 3, borderColor: on ? c.hot : 'transparent', overflow: 'hidden', alignItems: 'center' }}>
        <Portrait hero={hero} w={104} r={8} />
        {on ? <View style={{ position: 'absolute', right: 4, top: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: c.hot, alignItems: 'center', justifyContent: 'center' }}><Tx size={15} bold color="#2A0B04" style={{ lineHeight: 20 }}>✓</Tx></View> : null}
      </View>
      <Tx size={14} bold={on} numberOfLines={2} style={{ textAlign: "center" }}>{hero.name}</Tx>
      {sub ? <Tx size={13} color={c.dim} style={{ textAlign: 'center', marginTop: -4 }}>{sub}</Tx> : null}
    </Pressable>
  );
}
const Grid = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: '2.7%', rowGap: 14 }}>{children}</View>;
/** Search, the ones already chosen, and suggestions with their games. */
export function HeroPicker({ id }: { id: string }) {
  const { t, lang, snap, roles, fav } = useStore(), [q, setQ] = useQuery(), list = useMemo(() => ideas(snap, roles), [snap, roles]);
  const mine = fav.map((x) => heroById.get(x)).filter((h) => !!h), join = roles.map((p) => t.posName[p]), names = join.length > 1 ? `${join.slice(0, -1).join(', ')} ${t.and} ${join[join.length - 1]}` : join[0];
  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 2 }}><Tx bold size={18}>{t.me.heroesQ}</Tx><Tx size={14} color={c.dim}>{fav.length ? t.me.chosen(fav.length) : t.me.noHeroes}</Tx></View>
      <SearchBox id={id} value={q} onChange={setQ} placeholder={t.search} />
      {q ? (() => { const x = search(q), hits = x.list.slice(0, 9); return hits.length ? <View style={{ gap: 10 }}>{x.close ? <DidYouMean list={hits.map((h) => h.name)} /> : null}<Grid>{hits.map((h) => <Tile key={h.id} hero={h} />)}</Grid></View> : <Nothing clear={() => setQ('')} />; })() : (
        <>
          {mine.length ? <Grid>{mine.map((h) => <Tile key={h.id} hero={h} />)}</Grid> : null}
          <View style={{ gap: 10 }}>
            <Tx size={14} bold color={c.dim}>{`${roles.length ? t.me.ideas(names) : t.me.ideasAll}. ${t.patch} ${snap.patch.latest}`}</Tx>
            <Grid>{list.filter((x) => !fav.includes(x.id)).map((x) => <Tile key={x.id} hero={heroById.get(x.id)!} sub={t.me.ideaN(num(x.n, lang))} />)}</Grid>
          </View>
        </>
      )}
    </View>
  );
}
