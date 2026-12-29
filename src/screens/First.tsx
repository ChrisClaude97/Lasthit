/** The first screen of Home: the person's heroes with how they changed this week, the three that win the most in their position and the way to Selection. */
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait } from '../art';
import { strong, winners } from '../draft/options';
import { fastText } from '../fastText';
import { useNav } from '../nav';
import { thinRate, trend } from '../stats';
import { heroById, useStore } from '../store';
import { c, Card, Head, NoData, num, pct, pts, s, shortDay, Tx, wrColor } from '../ui';
import { useWide } from '../wide';

const Link = ({ id, label, onPress }: { id?: string; label: string; onPress: () => void }) => <Pressable testID={id} accessibilityRole="button" onPress={onPress} hitSlop={{ top: 10, bottom: 10 }} style={{ minHeight: 30, justifyContent: 'center' }}><Tx size={14} bold color={c.hot}>{label}</Tx></Pressable>;
const Title = ({ text, children }: { text: string; children?: React.ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12 }}><Head h={2} size={23}>{text}</Head>{children}</View>;
const FOUR = 4;
/** Each of their heroes, once: how many win points it gained or lost in the last seven days, in how many games, and how many things the patch changed on it. The three lists with the same heroes are one (owner, Dec 29 2026). */
export function Week({ open }: { open: (id: number) => void }) {
  const { t, lang, snap, fav, loaded, full, needAll, notes, status } = useStore(), { go } = useNav(), wide = useWide(), w = fastText[lang], known = notes.patch === status.live.id, [all, setAll] = useState(false), list = fav.flatMap((id) => heroById.get(id) ?? []), most = wide ? 8 : FOUR;
  // What the patch changed comes with the second part of the data.
  useEffect(() => { if (loaded && fav.length && !full) needAll(); }, [loaded, fav.length, full, needAll]);
  if (!loaded) return null;
  const rows = (all ? list : list.slice(0, most)).map((h) => ({ h, x: trend(snap, h.id), n: known ? notes.heroes[h.id]?.length ?? 0 : 0 })), cut = rows.find((r) => r.x)?.x?.cut;
  return (
    <View testID="my-heroes" style={{ gap: 6 }}>
      <Title text={t.me.yourHeroes}>{list.length ? <View style={{ flexDirection: 'row', gap: 16 }}>{list.length > most ? <Link label={all ? w.less : w.all(list.length)} onPress={() => setAll(!all)} /> : null}<Link label={w.edit} onPress={() => go({ k: 'picks' })} /></View> : null}</Title>
      {list.length ? <>
        <View testID="shelf" style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 10 }}>{rows.map(({ h, x, n }) => (<View key={h.id} style={{ width: wide ? 104 : '23.2%', alignItems: 'center' }}>
          <Pressable testID="my-hero" accessibilityRole="button" accessibilityLabel={`${h.name}. ${w.week}: ${x ? `${pts(x.delta, lang)} ${t.points}, ${w.games(num(x.b[0], lang))}` : w.weekNo}`} onPress={() => open(h.id)} style={({ pressed }) => ({ width: '100%', alignItems: 'center', gap: 2, opacity: pressed ? 0.6 : 1 })}>
            <Portrait hero={h} w={wide ? 104 : 80} /><Tx size={13} numberOfLines={2} style={{ textAlign: 'center' }}>{h.name}</Tx>
            <Head testID="my-week" size={22} color={!x ? c.dim : !x.solid ? c.ink : x.delta > 0 ? c.good : c.bad}>{x ? pts(x.delta, lang) : w.weekNo}</Head>
            {x ? <Tx size={13} color={c.dim}>{w.games(num(x.b[0], lang))}</Tx> : null}
          </Pressable>
          {n ? <Pressable testID="my-change" accessibilityRole="button" accessibilityLabel={t.pl.name.changes(h.name, n)} onPress={() => go({ k: 'patch', hero: h.id })} style={({ pressed }) => ({ minHeight: 40, width: '100%', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx size={13} bold color={c.hot}>{t.changesN(n)}</Tx></Pressable> : null}
        </View>))}</View>
        {cut ? <Tx testID="week-why" size={13} color={c.dim}>{w.weekWhy(shortDay(cut, lang))}</Tx> : null}
      </> : <Card style={{ gap: 6, paddingVertical: 12 }}><Tx size={15}>{w.choose}</Tx><Link label={w.chooseGo} onPress={() => go({ k: 'picks' })} /></Card>}
    </View>
  );
}
/** The three that win the most in the position of their profile, the same ones that go first in Heroes. Without a position, in all of them, and it says so. */
export function Top({ open, seeAll }: { open: (id: number, pos?: number) => void; seeAll: () => void }) {
  const { t, lang, snap, roles } = useStore(), { go } = useNav(), w = fastText[lang], pos = roles[0] ?? 0, rows = pos ? strong(snap, pos, [], 3) : winners(snap, 0).slice(0, 3);
  return (
    <View testID="top" style={{ gap: 6 }}>
      <Title text={pos ? w.top : w.topAll}><Link id="see-meta" label={t.seeAll} onPress={seeAll} /></Title>
      {rows.length ? <Card style={{ gap: 0, paddingVertical: 4 }}>{rows.map((r) => { const h = heroById.get(r.id)!; return (
        <Pressable key={r.id} testID="top-hero" accessibilityRole="button" accessibilityLabel={t.pl.name.hero(h.name, pos ? t.posName[pos] : '', pct(r.wr, lang), num(r.n, lang), '')} onPress={() => open(r.id, pos || undefined)} style={({ pressed }) => [s.line, { minHeight: 50 }, pressed && { opacity: 0.6 }]}>
          <Portrait hero={h} w={66} /><View style={{ flex: 1 }}><Tx bold numberOfLines={2}>{h.name}</Tx><Tx size={13} color={c.dim}>{t.ro.games(num(r.n, lang))}</Tx></View><Head size={26} color={thinRate(r.n) ? c.ink : wrColor(r.wr)}>{pct(r.wr, lang)}</Head>
        </Pressable>); })}</Card> : <NoData title={t.noData} />}
      {pos ? null : <Link label={w.myPos} onPress={() => go({ k: 'picks' })} />}
    </View>
  );
}
export function PickButton() {
  const { lang } = useStore(), { section } = useNav(), w = fastText[lang];
  return (
    <Pressable testID="go-draft" accessibilityRole="button" onPress={() => section(3)} style={({ pressed }) => ({ minHeight: 64, borderRadius: 20, backgroundColor: c.hot, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8, opacity: pressed ? 0.8 : 1 })}>
      <Head size={28} color={c.onHot}>{w.pick}</Head><Tx size={14} bold color={c.onHot} style={{ textAlign: 'center' }}>{w.pickWhat}</Tx>
    </Pressable>
  );
}
