/** The answer of Selection, on top of everything: who to pick against these enemies, in points, with one line of why and its games. Two more next to it. */
import { Pressable, View } from 'react-native';
import { Bones, Portrait, Positions } from '../art';
import { fastText } from '../fastText';
import { General } from '../General';
import { pickPos } from '../pick';
import { against, spread, thin, type Suggestion } from '../stats';
import { heroById, useStore } from '../store';
import { c, Head, num, pct, pts, Tx } from '../ui';
import { Sum } from './Sum';

/** Games behind its points: against these enemies, or with these allies when there are no enemies yet. */
const gamesWith = (r: Suggestion) => r.parts.reduce((a, p) => a + (p.e?.n ?? 0), 0);
export function TopPick({ rows, foes, pos: at, ready, open }: { /** The ones with enough games first. */ rows: Suggestion[]; foes: number[]; /** The position asked for, 0 for any. */ pos: number; /** The games of every pair are here. */ ready: boolean; open: (id: number) => void }) {
  const { t, lang, snap } = useStore(), w = fastText[lang], box = { backgroundColor: c.card, borderRadius: 18, padding: 14, gap: 10, maxWidth: 900, borderLeftWidth: 5, borderLeftColor: c.hot } as const, [r, ...next] = rows;
  if (!ready) return <View testID="top-wait" style={box}><Tx color={c.dim}>{w.loading}</Tx><Bones n={1} /></View>;
  if (!r) return null;
  const h = heroById.get(r.id)!, vs = foes.length ? against(snap, r.id, foes) : null, list = at ? [at] : pickPos(snap, r.id)?.v.map((x) => x.pos) ?? [];
  return (
    <View testID="top-pick" style={box}>
      <Pressable accessibilityRole="button" accessibilityLabel={t.pl.name.points(h.name, pts(r.score, lang), pts(spread(snap, r), lang).slice(1))} onPress={() => open(r.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.6 : 1 })}>
        <Portrait hero={h} w={96} />
        <View style={{ flex: 1, gap: 2 }}><Tx size={14} bold color={c.hot}>{r.score > 0 ? w.first : w.least}</Tx><Head size={27} numberOfLines={2}>{h.name}</Head></View>
        <View style={{ alignItems: 'flex-end' }}><Head size={36} color={r.score > 0 ? c.good : c.bad}>{pts(r.score, lang)}</Head><Tx size={13} color={c.dim}>{t.au.plus(pts(spread(snap, r), lang).slice(1))}</Tx></View>
      </Pressable>
      <Tx testID="top-why" size={15}>{`${vs ? w.against(pct(vs.wr, lang), vs.known, num(vs.n, lang)) : w.withTeam(num(gamesWith(r), lang))}${thin(r) ? `, ${w.small}` : ''}.`}</Tx>
      <Sum r={r} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 2, alignItems: 'center' }}>{list.length ? <Positions list={list} size={13} /> : null}<General id={r.id} /></View>
      {next.length ? <View style={{ flexDirection: 'row', gap: 10 }}>{next.slice(0, 2).map((x) => { const y = heroById.get(x.id)!; return (
        <Pressable key={x.id} testID="top-next" accessibilityRole="button" accessibilityLabel={t.pl.name.points(y.name, pts(x.score, lang), pts(spread(snap, x), lang).slice(1))} onPress={() => open(x.id)} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.raised, borderRadius: 12, padding: 8, opacity: pressed ? 0.6 : 1 })}>
          <Portrait hero={y} w={56} r={6} /><View style={{ flex: 1 }}><Head size={20} color={x.score > 0 ? c.good : c.bad}>{pts(x.score, lang)}</Head><Tx size={13} color={c.dim}>{`${w.games(num(gamesWith(x), lang))}${thin(x) ? `, ${w.small}` : ''}`}</Tx></View>
        </Pressable>); })}</View> : null}
    </View>
  );
}
