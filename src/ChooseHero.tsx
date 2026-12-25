import { memo, useMemo, useState } from 'react';
import { Platform, Pressable, View, type ViewStyle } from 'react-native';
import { Attribute, Portrait } from './art';
import { DidYouMean, search, SearchBox } from './heroList';
import { heroes, useStore } from './store';
import type { Hero } from './types';
import { c, chosen, Tx } from './ui';
import { useWide } from './wide';
import { useRoom } from './keyboard';

const ATTRS = ['str', 'agi', 'int', 'all'] as const, NONE: number[] = [];
const GRID: ViewStyle = Platform.OS === 'web' ? ({ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))', columnGap: 4, rowGap: 10 } as unknown as ViewStyle) : { flexDirection: 'row', flexWrap: 'wrap', gap: 7 };
/** The heroes to tap. It is drawn again only when somebody is chosen. The ones already in are gray and say why. */
const Tiles = memo(function Tiles({ list, taken, onPick }: { list: Hero[]; taken: number[]; onPick: (id: number) => void }) {
  const { t } = useStore();
  return (
    <View testID="grid" style={GRID}>
      {list.map((h) => { const off = taken.includes(h.id); return (
        <Pressable key={h.id} testID={`tap-${h.key}`} accessibilityRole="button" accessibilityLabel={off ? t.ck.takenSay(h.name) : h.name} aria-disabled={off} disabled={off} onPress={() => onPick(h.id)} style={({ pressed }) => ({ minWidth: 56, alignItems: 'center', gap: 2, opacity: pressed ? 0.6 : 1 })}>
          <View style={{ opacity: off ? 0.25 : 1 }}><Portrait hero={h} w={56} square r={11} /></View><Tx size={/\S{11}/.test(h.name) ? 11 : 12} numberOfLines={2} color={c.dim} style={{ maxWidth: 70, textAlign: 'center', lineHeight: 15 }}>{h.name}</Tx>{off ? <Tx testID="taken" size={11} bold style={{ maxWidth: 70, textAlign: 'center', lineHeight: 14 }}>{t.ck.taken}</Tx> : null}
        </Pressable>); })}
    </View>
  );
});
const byName = (a: Hero, b: Hero) => a.name.localeCompare(b.name);
/** Every hero to tap, grouped as in the game, and a search on top. Whatever somebody types gets an answer: the heroes, the closest name, or a line that says there is none. */
export function ChooseHero({ id, taken = NONE, onPick, placeholder }: { id: string; taken?: number[]; onPick: (id: number) => void; placeholder?: string }) {
  const { t, snap } = useStore(), wide = useWide(), room = useRoom(), [q, setQ] = useState(''), [attr, setAttr] = useState<Hero['attr']>('str'), found = useMemo(() => search(q), [q]);
  // Heroes arrive with the data, so the groups are made again with it.
  const groups = useMemo(() => ATTRS.map((a) => ({ a, list: heroes.filter((h) => h.attr === a).sort(byName) })), [snap]), pick = (x: number) => { setQ(''); onPick(x); };
  const typed = !!q.trim();
  return (
    <View style={{ gap: 12, /** With the keyboard up, the box can go to the top even when little was found. */ ...(room ? { minHeight: room - 20 } : {}) }}>
      <SearchBox id={id} value={q} onChange={setQ} placeholder={placeholder ?? t.search} />
      {typed ? (
        <View testID="found" style={{ gap: 10 }}>
          {found.close && found.list.length ? <DidYouMean list={found.list.map((h) => h.name)} /> : null}
          {found.list.length ? <Tiles list={found.list} taken={taken} onPick={pick} /> : <Tx color={c.dim}>{t.noneTap(q.trim())}</Tx>}
        </View>
      ) : null}
      {typed && found.list.length ? null : wide ? groups.map((g) => (
        <View key={g.a} style={{ gap: 8 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Attribute attr={g.a} size={20} /><Tx bold size={15}>{t.attr[g.a]}</Tx></View><Tiles list={g.list} taken={taken} onPick={onPick} /></View>
      )) : (
        <>
          <View style={{ flexDirection: 'row', gap: 6 }}>{ATTRS.map((a) => <Pressable key={a} testID={`attr-${a}`} accessibilityRole="button" accessibilityLabel={t.attr[a]} {...chosen(attr === a)} onPress={() => setAttr(a)} style={{ flex: 1, minHeight: 52, borderRadius: 12, gap: 3, alignItems: 'center', justifyContent: 'center', backgroundColor: attr === a ? c.raised : 'transparent', borderWidth: 1.5, borderColor: attr === a ? c.hot : c.line }}><Attribute attr={a} size={20} /><Tx size={12} color={attr === a ? c.ink : c.dim}>{t.attr[a]}</Tx></Pressable>)}</View>
          <Tiles list={groups[ATTRS.indexOf(attr)].list} taken={taken} onPick={onPick} />
        </>
      )}
    </View>
  );
}
