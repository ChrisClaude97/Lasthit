import { useMemo, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Attribute, ItemArt } from './art';
import { closing } from './closeText';
import { goodText } from './goodText';
import { goods, into, made, type Good } from './goods';
import { useNav } from './nav';
import { items, useStore } from './store';
import { local } from './teach';
import type { Hero, Say } from './types';
import { c, Chip, num, Row, s, Tx } from './ui';

/** Minutes and seconds, "2:15". */
export const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
/** Every item of the game, once for each set of data. */
export function useGoods(): { all: Good[]; by: Map<string, Good> } { const { notes, snap } = useStore(); return useMemo(() => { const all = goods(items, notes); return { all, by: new Map(all.map((x) => [x.k, x])) }; }, [notes, snap]); }
/** The picture of an item. Enchantments of neutral items have their own in the game's folder of items, with no number. */
export const GoodArt = ({ x, w = 52 }: { x: Good; w?: number }) => { const { lang } = useStore(); return <ItemArt k={x.k.split('@')[0]} w={w} name={x.n[lang]} />; };
const Words = ({ d }: { d: Say }) => { const { lang } = useStore(); return <View style={{ gap: 6 }}>{d[lang].split('\n').filter(Boolean).map((p, i) => <Tx key={i} size={15}>{p}</Tx>)}</View>; };
const Small = ({ children }: { children: ReactNode }) => <Tx bold size={13} color={c.dim}>{children}</Tx>;
/** What one gold number says: free ones say free. */
export const priceOf = (x: Good, lang: 'es' | 'en', w = goodText[lang]) => (x.joined ? closing[lang].items.joined : x.c === undefined ? w.nogold : x.c ? w.gold(num(x.c, lang)) : w.free);
/** Where an item that gold doesn't buy comes from. */
export function fromWhere(x: Good, lang: 'es' | 'en', tiers: number[]): string | null {
  const w = goodText[lang]; if (x.kind === 'drop') return w.drop[x.k] ?? null; if (x.at === undefined) return null;
  const n = tiers.indexOf(x.at) + 1; return x.kind === 'extra' ? w.nt.extraOf(n, mmss(x.at)) : w.nt.of(n, mmss(x.at));
}
export const useTiers = () => (useStore().notes.neutral?.tiers ?? []).map((t) => t.at);

/** Everything Valve says of an item: what it does and gives, mana, recharge, how the shop keeps it, its pieces with their price and what it is used for. `see`: with the way to its own page. */
export function GoodFacts({ x, see }: { x: Good; see?: boolean }) {
  const { lang, notes, t } = useStore(), { all, by } = useGoods(), { go } = useNav(), w = goodText[lang], m = made(x, by, notes), next = into(x.k, all), more = x.r?.[lang].split('\n').filter(Boolean) ?? [], lasts = /(?:Duración|Duration): (\d+(?: \/ \d+)+)/.exec(x.r?.[lang] ?? '')?.[1].split(' / ');
  const rows: [string, string][] = [...(x.mc ? [[w.mana, num(x.mc, lang)] as [string, string]] : []), ...(x.cd ? [[w.cd, w.secs(local(String(x.cd), lang))] as [string, string]] : [])];
  return (
    <View testID={`good-${x.k}`} style={{ gap: 12 }}>
      {x.d ? <Words d={x.d} /> : x.g ? null : <Tx size={15} color={c.dim}>{w.noText}</Tx>}
      {x.g ? <View style={{ gap: 2 }}><Small>{w.gives}</Small><Tx size={15}>{x.g[lang]}</Tx></View> : null}
      {more.length ? <View testID="good-more" style={{ gap: 4 }}><Small>{t.cs.items.more}</Small>{more.map((p) => <Tx key={p} size={15}>{p}</Tx>)}{lasts ? <Tx testID="good-lasts" size={15} bold>{t.cs.items.lasts(lasts)}</Tx> : null}</View> : null}
      {rows.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22, rowGap: 8 }}>{rows.map(([k, v]) => <View key={k} accessible><Small>{k}</Small><Tx bold size={15}>{v}</Tx></View>)}</View> : null}
      {x.from ? <Tx size={14}>{w.sold(mmss(x.from))}</Tx> : null}
      {x.st ? <Tx size={14}>{w.stock(x.st[0], x.st[1], mmss(x.st[2]))}</Tx> : null}
      {m.l.length ? (
        <View testID="made" style={{ gap: 8 }}>
          {x.joined ? <Tx size={15}>{t.cs.items.joinedWhat}</Tx> : null}<Small>{x.joined ? t.cs.items.two : w.made}</Small>
          {m.l.map((p, i) => { const g = by.get(p.k), row = <><ItemArt k={p.k.startsWith('recipe_') ? 'recipe' : p.k} w={40} name={p.n[lang]} /><Tx style={{ flex: 1 }}>{p.n[lang]}</Tx><Tx bold size={15}>{p.c ? w.gold(num(p.c, lang)) : w.free}</Tx></>; return g && p.go ? <Pressable key={i} accessibilityRole="button" accessibilityLabel={`${p.n[lang]}, ${p.c ? w.gold(num(p.c, lang)) : w.free}`} onPress={() => go({ k: 'items', of: p.k })} style={({ pressed }) => [s.between, { minHeight: 44, opacity: pressed ? 0.6 : 1 }]}>{row}</Pressable> : <View key={i} style={[s.between, { minHeight: 44 }]}>{row}</View>; })}
          {m.recipe > 0 && !x.joined ? <View style={[s.between, { minHeight: 34 }]}><ItemArt k="recipe" w={40} name={w.recipe} /><Tx style={{ flex: 1 }}>{w.recipe}</Tx><Tx bold size={15}>{w.gold(num(m.recipe, lang))}</Tx></View> : null}
          {x.joined ? null : <View style={[s.between, { borderTopWidth: 1, borderTopColor: c.line, paddingTop: 8 }]}><Tx bold style={{ flex: 1 }}>{w.total}</Tx><Tx bold>{w.gold(num(x.c ?? 0, lang))}</Tx></View>}
        </View>
      ) : x.c !== undefined && x.kind === 'one' ? <Tx size={14} color={c.dim}>{w.whole}</Tx> : null}
      {next.length ? <View style={{ gap: 8 }}><Small>{w.into}</Small><Row>{next.map((g) => <Chip key={g.k} label={g.n[lang]} icon={<ItemArt k={g.k} w={34} />} onPress={() => go({ k: 'items', of: g.k })} />)}</Row></View> : null}
      {see ? <View style={{ flexDirection: 'row' }}><Chip label={w.see} onPress={() => go({ k: 'items', of: x.k })} /></View> : null}
    </View>
  );
}
/** One item of a list: its picture, its name, what it costs or where it comes from. Tapping it opens its page. */
export function GoodLine({ x, first }: { x: Good; first?: boolean }) {
  const { lang, both, t } = useStore(), { go } = useNav(), tiers = useTiers(), from = fromWhere(x, lang, tiers), other = lang !== 'es' ? null : x.n.en === x.n.es ? t.ex.goods.same : both ? x.n.en : null;
  return (
    <Pressable testID="good-line" accessibilityRole="button" accessibilityLabel={`${x.n[lang]}, ${from ?? priceOf(x, lang)}`} onPress={() => go({ k: 'items', of: x.k })} style={({ pressed }) => [s.line, { minHeight: 62, borderTopWidth: first ? 0 : 1, borderTopColor: c.line }, pressed && { opacity: 0.6 }]}>
      <GoodArt x={x} /><View style={{ flex: 1, gap: 1, paddingVertical: 6 }}><Tx bold numberOfLines={2}>{x.n[lang]}</Tx>{other ? <Tx size={13} color={c.dim}>{other}</Tx> : null}{from ? <Tx size={14} color={c.dim}>{from}</Tx> : null}</View>
      {from ? null : <Tx bold size={15} style={{ textAlign: 'right' }}>{priceOf(x, lang)}</Tx>}
    </Pressable>
  );
}
/** Which heroes an enchantment is for. */
export function Whom({ who }: { who: string[] }) {
  const { lang } = useStore(), w = goodText[lang].nt; if (who.includes('any')) return <Tx size={13} color={c.dim}>{w.who.any}</Tx>;
  return <View accessible accessibilityLabel={w.only(who.map((k) => w.who[k]).join(', '))} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{who.map((k) => <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Attribute attr={k as Hero['attr']} size={14} /><Tx size={13} color={c.dim}>{w.who[k]}</Tx></View>)}</View>;
}
