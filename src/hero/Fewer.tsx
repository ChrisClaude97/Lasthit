import { Pressable, View } from 'react-native';
import { MIN } from '../config';
import { Portrait } from '../art';
import { edges, met } from '../stats';
import { heroById, heroes, useStore } from '../store';
import type { Hero, Snapshot } from '../types';
import { c, Card, NoData, num, pct, s, Section, Tx } from '../ui';

/** Enemies (or allies) of a hero that don't reach the games a verdict needs, the ones closest to it first. */
export function short(snap: Snapshot, id: number, kind: 'vs' | 'al') {
  const have = new Set(edges(snap, id, kind).map((e) => e.id)); return heroes.filter((h) => h.id !== id && !have.has(h.id)).map((h) => {
    const own = snap.heroes[id]?.[kind]?.[h.id], theirs = snap.heroes[h.id]?.[kind]?.[id], w = own ? own[1] : theirs ? (kind === 'vs' ? theirs[0] - theirs[1] : theirs[1]) : 0;
    return { h, n: met(snap, id, h.id, kind), w };
  }).sort((a, b) => b.n - a.n);
}
/** Under the title: how many reach the minimum, and what happens with the rest. When only a few are missing, each one by its name and its games. */
export function Missing({ hero, kind, known }: { hero: Hero; kind: 'vs' | 'al'; known: number }) {
  const { t, lang, snap } = useStore(), all = heroes.length - 1, rest = short(snap, hero.id, kind), w = t.ls.rivals;
  return <Tx testID={kind === 'vs' ? 'known' : 'known-al'} size={14} color={c.dim}>{`${(kind === 'vs' ? t.vsHave : t.alHave)(hero.name, known, all, MIN.matchup)}${!rest.length ? '' : rest.length <= 8 ? ` ${w.names(rest.map((r) => `${r.h.name} ${num(r.n, lang)}`).join(', '))}` : ` ${w.top(rest[0].h.name, num(rest[0].n, lang), kind === 'al')}`}`}</Tx>;
}
/** A hero with hardly any verdict still has games: the enemies it met most, with how many it won, and no word on who is good or bad. */
export function Fewer({ hero, kind, known, open }: { hero: Hero; kind: 'vs' | 'al'; known: number; open: (id: number) => void }) {
  const { t, lang, snap } = useStore(), w = t.ls.rivals; if (known >= 4) return null; const rows = short(snap, hero.id, kind).filter((r) => r.n).slice(0, kind === 'vs' ? 8 : 5);
  return (
    <>
      {known ? null : <NoData title={kind === 'vs' ? w.none : w.noneAl} why={w.noneWhy(MIN.matchup)} />}
      {rows.length ? <Section title={kind === 'vs' ? w.title : w.titleAl} note={w.note(hero.name, MIN.matchup)}>
        <Card testID={`fewer-${kind}`} style={{ gap: 2, paddingVertical: 8 }}>{rows.map((r) => (
          <Pressable key={r.h.id} testID="fewer-row" accessibilityRole="button" onPress={() => open(r.h.id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
            <Portrait hero={r.h} w={64} />
            <View style={{ flex: 1 }}><Tx bold numberOfLines={2}>{r.h.name}</Tx><Tx size={13} color={c.dim}>{w.row(num(r.w, lang), num(r.n, lang), pct(r.w / r.n, lang, 0))}</Tx></View>
            <Tx size={13} color={c.dim}>{w.left(num(MIN.matchup - r.n, lang))}</Tx>
          </Pressable>))}</Card>
      </Section> : null}
    </>
  );
}
