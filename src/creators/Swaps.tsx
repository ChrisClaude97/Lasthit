/** The situational part of a creator's guide: what changes, against whom and why. The editor and the way it is read. */
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { MAX_SWAPS, MAX_VS, MAX_WHY, SCENES, SWAPS, type Build, type Scene, type Swap } from '../creators';
import { useWhen } from '../hero/Versus';
import { HeroLine, Nothing, SearchBox, useHits } from '../heroList';
import { cues, power, variantsOf } from '../pick';
import { heroById, items, useStore } from '../store';
import { ItemArt, Portrait, Role, Skill, Talent } from '../art';
import type { Hero } from '../types';
import { c, Card, Chip, fold, num, s, Section, Tx } from '../ui';
import { say } from '../toast';
import { Button, Fail, Field } from './parts';

const icon = (w: Scene) => (w === 'magic' ? 'Nuker' : w === 'phys' ? 'Carry' : 'Initiator'), skillOf = (h: Hero, x: string) => h.ab.find((a) => a.key === x)!;
/** What a choice is called, with its picture. `name`: what the talent or item was called when the guide was written. */
function useWhat(hero: Hero) {
  const { t, lang } = useStore();
  return (x: Swap, size: number, name?: { en: string; es: string } | null) => {
    if (!x.x) return null; if (x.k === 'item') return { art: <ItemArt k={x.x} w={Math.round(size * 1.2)} name={name?.[lang]} />, text: name?.[lang] ?? items[x.x]?.[lang] ?? x.x };
    if (x.k === 'tal') { const y = hero.tal[Number(x.x[0])]?.[Number(x.x[1])]; return y ? { art: <Talent hero={hero} t={name ?? y} size={size} />, text: t.va.talent(10 + 5 * Number(x.x[0]), (name ?? y)[lang]) } : null; }
    const a = skillOf(hero, x.x); return { art: <Skill a={a} size={size} />, text: (x.k === 'first' ? t.va.start : t.va.max)(`${a[lang]} (${a.key})`) };
  };
}
function What({ hero, x, set, id }: { hero: Hero; x: Swap; set: (x: Partial<Swap>) => void; id: string }) {
  const { t, lang } = useStore(), [q, setQ] = useState(''), what = useWhat(hero)(x, 40), found = useMemo(() => (q ? Object.entries(items).filter(([, y]) => fold(y.es).includes(fold(q)) || fold(y.en).includes(fold(q))).slice(0, 8) : []), [q]);
  if (what) return <View style={s.between}>{what.art}<Tx bold style={{ flex: 1 }}>{what.text}</Tx><Button tone="plain" label={t.cr.change} onPress={() => { set({ x: '' }); setQ(''); }} /></View>;
  if (x.k === 'item') return <View style={{ gap: 8 }}><SearchBox id={`${id}-item`} value={q} onChange={setQ} placeholder={t.cr.itemSearch} /><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{found.map(([k, y]) => <Chip key={k} label={y[lang]} icon={<ItemArt k={k} w={34} />} onPress={() => set({ x: k })} />)}</View></View>;
  if (x.k === 'tal') return <View style={{ gap: 8 }}>{hero.tal.flatMap((pair, i) => pair.map((y, side) => <Pressable key={y.id} accessibilityRole="button" onPress={() => set({ x: `${i}${side}` })} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46 }}><Tx bold style={{ width: 24 }}>{10 + 5 * i}</Tx><Talent hero={hero} t={y} size={32} /><Tx style={{ flex: 1 }}>{y[lang]}</Tx></Pressable>))}</View>;
  return <View style={{ flexDirection: 'row', gap: 10 }}>{['Q', 'W', 'E'].map((k) => <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${skillOf(hero, k)[lang]} (${k})`} onPress={() => set({ x: k })}><Skill a={skillOf(hero, k)} size={52} /></Pressable>)}</View>;
}
function Whom({ hero, x, set, id }: { hero: Hero; x: Swap; set: (x: Partial<Swap>) => void; id: string }) {
  const { t } = useStore(), [q, setQ] = useState(''), name = useWhen(), full = x.vs.length >= MAX_VS, { hits, line } = useHits(q, 4, (h) => h.id !== hero.id && !x.vs.includes(h.id)), add = (w: Swap['vs'][number]) => { set({ vs: [...x.vs, w] }); setQ(''); };
  return (
    <View style={{ gap: 8 }}>
      <View style={{ gap: 2 }}><Tx bold>{t.va.whom}</Tx><Tx size={14} color={c.dim}>{t.va.whomNote}</Tx></View>
      {x.vs.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{x.vs.map((w) => <Pressable key={w} testID="swap-vs" accessibilityRole="button" accessibilityLabel={t.cr.remove(name(w))} onPress={() => set({ vs: x.vs.filter((y) => y !== w) })} style={[s.chip, { backgroundColor: c.raised, flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%' }]}>{typeof w === 'number' ? <Portrait hero={heroById.get(w)!} w={44} /> : <Role of={icon(w)} size={18} color={c.ink} />}<Tx size={15} style={{ flexShrink: 1 }}>{`${name(w)}  \u00d7`}</Tx></Pressable>)}</View> : null}
      {full ? null : <><SearchBox id={`${id}-vs`} value={q} onChange={setQ} placeholder={t.va.search} />
        {line ?? (q.trim() && !hits.length ? <Nothing clear={() => setQ('')} /> : null)}
        {hits.length ? <View>{hits.map((h) => <HeroLine key={h.id} hero={h} onPress={() => add(h.id)} />)}</View> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{SCENES.filter((w) => !x.vs.includes(w)).map((w) => <Chip key={w} label={name(w)} onPress={() => add(w)} />)}</View></>}
    </View>
  );
}
export function SwapsEditor({ hero, pos, build, set, error }: { hero: Hero; /** The position of the guide: the variants are of that one. */ pos: number; build: Build; set: (b: Build) => void; error: string | null }) {
  const { t, lang, snap, full, stuck, needAll } = useStore(), [wait, setWait] = useState(false), list = build.swaps ?? [], put = (l: Swap[]) => { const { swaps, ...rest } = build; set(l.length ? { ...rest, swaps: l } : rest); };
  const bring = () => {
    const v = variantsOf(snap, hero.id, undefined, pos || undefined), got = v ? cues(v, items, MAX_SWAPS).flatMap((y): Swap[] => {
      const from = y.kind === 'first' ? v.first.l.find((z) => z.id === y.id) : y.kind === 'order' ? v.order.l.find((z) => z.at === y.at) : v.items.l.find((z) => z.id === y.id), vs = (from?.vs ?? []).filter((w) => power(w) > 0).map((w) => w[0]).slice(0, 3);
      if (y.kind === 'item') return [{ k: 'item', x: y.id, vs, why: '' }]; if (y.kind === 'first') { const key = hero.ab.find((a) => a.id === y.id)?.key; return key && key !== 'R' ? [{ k: 'first', x: key, vs, why: '' }] : []; }
      if (y.kind !== 'order') return []; const top = Math.max(...[...y.at].map(Number)), one = [...y.at].filter((n) => Number(n) === top).length === 1; return one ? [{ k: 'max', x: 'QWE'[y.at.indexOf(String(top))], vs, why: '' }] : [];
    }).filter((y) => !list.some((z) => z.k === y.k && z.x === y.x)).slice(0, Math.min(4, MAX_SWAPS - list.length)) : [];
    if (!v || !got.length) return say(t.va.noUse, true); put([...list.filter((y) => y.x || y.vs.length || y.why.trim()), ...got]); say(t.va.used(snap.patch.latest, num(v.n, lang)));
  };
  // The numbers of each enemy arrive a moment after the page.
  useEffect(() => { if (wait && full) { setWait(false); bring(); } else if (wait && stuck) { setWait(false); say(t.say.loadFail, true); } });
  return (
    <Section title={t.va.mine} note={t.va.mineNote}>
      {list.map((x, i) => { const one = (y: Partial<Swap>) => put(list.map((z, j) => (j === i ? { ...z, ...y } : z))), id = `swap-${i}`; return (
        <Card key={i} testID="swap" style={{ gap: 14 }}>
          <View style={{ gap: 8 }}><Tx bold>{t.va.what}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{SWAPS.map((k) => <Chip key={k} label={t.va.kind[k]} on={x.k === k} onPress={() => (x.k === k ? undefined : one({ k, x: '' }))} />)}</View>
            <What hero={hero} x={x} set={one} id={id} /></View>
          <Whom hero={hero} x={x} set={one} id={id} />
          <Field label={t.va.why} value={x.why} onChangeText={(why) => one({ why })} maxLength={MAX_WHY} placeholder={t.va.whyHint} />
          <View style={{ flexDirection: 'row' }}><Button tone="plain" label={t.va.drop} onPress={() => put(list.filter((_, j) => j !== i))} /></View>
        </Card>); })}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {list.length < MAX_SWAPS ? <Button tone="plain" label={t.va.add} onPress={() => put([...list, { k: 'item', x: '', vs: [], why: '' }])} /> : null}
        {list.length < MAX_SWAPS ? <Button tone="plain" label={t.va.use} busy={wait} onPress={() => { if (full) return bring(); setWait(true); needAll(); }} /> : null}
      </View>
      <Fail text={error} />
    </Section>
  );
}
export function SwapsView({ hero, build, onHero }: { hero: Hero; build: Build; onHero: (id: number) => void }) {
  const { t } = useStore(), what = useWhat(hero), name = useWhen();
  return (
    <Section title={t.va.shown} note={t.va.shownNote}>
      <Card style={{ gap: 18, borderLeftWidth: 3, borderLeftColor: c.all }}>
        {(build.swaps ?? []).map((x, i) => { const y = what(x, 42, x.k === 'item' ? build.names?.items[x.x] : build.names?.swaps?.[i]); return y ? (
          <View key={i} testID="swap-shown" style={{ gap: 8 }}>
            <View style={s.between}>{y.art}<View style={{ flex: 1 }}><Tx size={13} color={c.dim}>{t.va.kind[x.k]}</Tx><Tx bold size={17}>{y.text}</Tx></View></View>
            <Tx size={14} color={c.dim}>{t.va.whom}</Tx>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{x.vs.map((w) => { const h = typeof w === 'number' ? heroById.get(w) : undefined; return h ? <Pressable key={w} accessibilityRole="button" onPress={() => onHero(h.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}><Portrait hero={h} w={48} /><Tx bold size={15}>{h.name}</Tx></Pressable> : typeof w === 'number' ? null : <View key={w} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}><Role of={icon(w)} size={18} color={c.ink} /><Tx bold size={15} style={{ flexShrink: 1 }}>{name(w)}</Tx></View>; })}</View>
            {x.why ? <Tx size={16}>{x.why}</Tx> : null}
          </View>) : null; })}
      </Card>
    </Section>
  );
}
