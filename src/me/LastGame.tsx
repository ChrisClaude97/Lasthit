/** Right after a match: that one game next to what is normal for their own medal. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ItemName, Portrait } from '../art';
import { useWhen } from '../hero/Versus';
import { pickText } from '../pickText';
import { heroById, heroes, items, purposes, useStore } from '../store';
import { c, Card, chosen, clock, day, dec, Head, num, pct, Section, Tx } from '../ui';
import { useWide } from '../wide';
import type { Kept } from './games';
import { lastOf, type Gap } from './last';

export function LastGame({ kept, trend }: { kept: Kept; /** The ten games are below. */ trend: boolean }) {
  const { t, lang, snap } = useStore(), all = pickText[lang].last, wide = useWide(), when = useWhen(), [at, setAt] = useState(0), list = useMemo(() => kept.games.filter((g) => g.t >= snap.patch.since).sort((a, b) => b.t - a.t).slice(0, 6), [kept.games, snap]), g = list.find((x) => x.m === at) ?? list[0];
  const x = useMemo(() => (g ? lastOf(g, snap, { heroes, items, purposes }, kept.medal) : null), [g, snap, kept.medal]); if (!g || !x) return null;
  const w = all, hero = heroById.get(g.h)!, medal = t.ten.medals[kept.medal] ?? '', newest = kept.list.filter((y) => y.game_mode === 22 && y.duration >= 900 && y.start_time >= snap.patch.since && !kept.bad.includes(y.match_id)).sort((a, b) => b.start_time - a.start_time)[0], late = newest && newest.start_time > list[0].t;
  const mean = (y: Gap) => !y.q, val = (y: Gap, v: number) => (y.k === 'key' ? w.at(clock(v)) : mean(y) && !Number.isInteger(v) ? dec(v, lang) : num(Math.round(v), lang)), word = (y: Gap) => (y.by === 'any' ? w.any : (mean(y) ? w.mean : w.place)[y.place]), tone = (y: Gap) => (y.by === 'any' || y.place === 'same' ? c.ink : y.place === 'top' || y.place === 'over' ? c.good : c.bad), name = (y: Gap) => (y.k === 'key' ? items[y.id!][lang] : w.k[y.k]);
  return (
    <Section title={g === list[0] ? w.title : w.another} note={medal ? w.note(medal) : undefined}>
      <Card testID="last-game" style={{ gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Portrait hero={hero} w={92} /><View style={{ flex: 1 }}><Head size={26}>{hero.name}</Head><Tx size={14} color={c.dim}>{`${g.pos ? `${t.posName[g.pos]}, ` : ''}${day(g.t, lang)}, ${w.min(clock(g.d))}`}</Tx></View><Head size={26} color={g.won ? c.good : c.bad}>{g.won ? w.won : w.lost}</Head></View>
        {late ? <Tx testID="last-late" size={14} bold color={c.warn}>{w.wait}</Tx> : null}
        {x.gaps.length ? <View style={wide ? { flexDirection: 'row', flexWrap: 'wrap', columnGap: 32, rowGap: 16 } : { gap: 14 }}>{x.gaps.map((y) => (
          <View key={y.k} testID={`gap-${y.k}`} style={[{ gap: 3 }, wide && { width: 300 }]}>
            {y.k === 'key' ? <View style={{ gap: 2 }}><Tx size={14} bold color={c.dim}>{w.k.key}</Tx><ItemName k={y.id!} bold /></View> : <Tx size={14} bold color={c.dim}>{w.k[y.k]}</Tx>}
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 14 }}><View><Tx size={13} color={c.dim}>{w.you}</Tx><Head size={30} color={tone(y)}>{val(y, y.mine)}</Head></View><View><Tx size={13} color={c.dim}>{w.usual}</Tx><Head size={30}>{val(y, y.usual)}</Head></View><Tx testID="place" bold size={15} color={tone(y)} style={{ flex: 1, paddingBottom: 3 }}>{word(y)}</Tx></View>
            <Tx size={13} color={c.dim}>{`${y.q ? `${w.half(val(y, y.q[0]), val(y, y.q[1]))}. ` : ''}${w.n(num(y.n, lang))}.`}</Tx>
          </View>))}</View> : null}
        {x.d.rows[0]?.norm ? null : <Tx testID="last-none" bold>{w.noMedal}</Tx>}
        {x.best || x.worst ? <View style={{ gap: 4 }}>{([['best', x.best, c.good], ['worst', x.worst, c.bad]] as const).map(([k, y, color]) => (y ? <Tx key={k} testID={`last-${k}`}><Tx bold color={color}>{`${w[k]}: `}</Tx>{`${name(y)}, ${val(y, y.mine)} ${lang === 'es' ? 'y lo normal es' : 'and normal is'} ${val(y, y.usual)}.`}</Tx> : null))}</View> : null}
        {x.d.fits.length ? <View testID="last-items" style={{ gap: 8 }}><Tx bold color={c.dim}>{w.items}</Tx>{x.d.fits.map((f) => <View key={f.id} style={{ gap: 2 }}><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><View style={{ flex: 1 }}><ItemName k={f.id} bold /></View><Tx size={14} bold color={f.had ? c.good : c.bad}>{f.had ? t.ten.bought : t.ten.missed}</Tx></View><Tx size={13} color={c.dim}>{f.w ? t.ten.fitData(when(f.w[0]), num(f.w[2], lang), num(f.w[1], lang), pct(f.w[3], lang, 0)) : t.ten.fitRule(f.why!.length, pct(f.share ?? 0, lang, 0))}</Tx></View>)}</View> : null}
        <Tx size={14} color={c.dim}>{trend ? w.one : w.only}</Tx>
        {list.length > 1 ? <View style={{ gap: 6 }}><Tx size={14} bold color={c.dim}>{w.others}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map((y) => <Pressable key={y.m} testID="last-pick" accessibilityRole="button" accessibilityLabel={`${heroById.get(y.h)!.name}, ${day(y.t, lang)}, ${y.won ? w.won : w.lost}`} {...chosen(y === g)} onPress={() => setAt(y.m)} style={{ borderRadius: 10, borderWidth: 2, borderColor: y === g ? c.hot : 'transparent', padding: 2, alignItems: 'center' }}><Portrait hero={heroById.get(y.h)!} w={60} r={6} /><Tx size={13} bold color={y.won ? c.good : c.bad}>{y.won ? w.won : w.lost}</Tx></Pressable>)}</View></View> : null}
      </Card>
    </Section>
  );
}
