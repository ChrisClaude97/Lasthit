import { memo, useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Attribute, Portrait, PosChip } from '../art';
import { Button } from '../creators/parts';
import { find, SearchBox, useQuery } from '../heroList';
import { pickPos } from '../pick';
import { Stamp } from '../Stamp';
import { against, suggest, thin, type Suggestion } from '../stats';
import { heroById, heroes, useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, chosen, Head, num, pct, pts, Row, Tx } from '../ui';

type Side = 'foes' | 'mates' | 'me';
const MOST = { foes: 5, mates: 4, me: 1 }, ATTRS = ['str', 'agi', 'int', 'all'] as const;
/** The heroes to tap, in the game's own order. It is drawn again only when somebody is chosen. */
const Grid = memo(function Grid({ list, taken, onTap }: { list: Hero[]; taken: number[]; onTap: (id: number) => void }) {
  return (
    <View testID="grid" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {list.map((h) => { const off = taken.includes(h.id); return (
        <Pressable key={h.id} testID={`tap-${h.key}`} accessibilityRole="button" accessibilityLabel={h.name} aria-disabled={off} disabled={off} onPress={() => onTap(h.id)} style={({ pressed }) => ({ width: 54, alignItems: 'center', gap: 2, opacity: off ? 0.25 : pressed ? 0.6 : 1 })}>
          <Portrait hero={h} w={54} square r={10} /><Tx size={11} numberOfLines={1} color={c.dim}>{h.name}</Tx>
        </Pressable>); })}
    </View>
  );
});
export function PanelDraft({ toLane }: { toLane: () => void }) {
  const { snap, t, lang, foes, mates, me, rival, pos, setDraft } = useStore(), p = t.pn, [side, setSide] = useState<Side>(foes.length < 5 ? 'foes' : 'mates'), [q, setQ] = useQuery(), [attr, setAttr] = useState<Hero['attr']>('str'), [open, setOpen] = useState(0);
  const lists = useMemo(() => ({ foes, mates, me: me ? [me] : [] }), [foes, mates, me]), taken = useMemo(() => [...foes, ...mates, ...(me ? [me] : [])], [foes, mates, me]);
  // The next empty side comes by itself, so nobody has to change it in the middle of a draft.
  const next = (s: Side, n: number): Side => (n < MOST[s] ? s : (['foes', 'mates', 'me'] as const).find((x) => x !== s && lists[x].length < MOST[x]) ?? s);
  const put = useCallback((id: number) => { if (lists[side].length >= MOST[side] && side !== 'me') return; setDraft(side === 'me' ? { me: id } : { [side]: [...lists[side], id] }); setSide(next(side, lists[side].length + 1)); setQ(''); }, [lists, side, setDraft, setQ]);
  const out = (s: Side, id: number) => { setDraft(s === 'me' ? { me: undefined } : s === 'foes' ? { foes: foes.filter((x) => x !== id), rival: (rival ?? []).filter((x) => x !== id) } : { mates: mates.filter((x) => x !== id) }); setSide(s); };
  const rows = useMemo(() => { const all = suggest(snap, foes, mates, pos, (id) => pickPos(snap, id)?.v ?? null), l = all.length ? all.filter((r) => r.known === all[0].known) : [], good = l.filter((r) => r.score > 0), full = good.filter((r) => !thin(r)).slice(0, 8), few = good.filter(thin).slice(0, Math.max(0, 6 - full.length)); return { few, l: [...full, ...few] }; }, [snap, foes, mates, pos]);
  const list = useMemo(() => (q ? find(q).slice(0, 12) : heroes.filter((h) => h.attr === attr).sort((a, b) => a.name.localeCompare(b.name))), [q, attr, snap]), mine = me ? heroById.get(me) : undefined, vs = mine && foes.length ? against(snap, mine.id, foes) : null, seen = rows.l.find((r) => r.id === open);

  const Slot = ({ s, i }: { s: Side; i: number }) => {
    const h = heroById.get(lists[s][i]), on = side === s && i === lists[s].length;
    return h ? <Pressable accessibilityRole="button" accessibilityLabel={t.remove(h.name)} onPress={() => out(s, h.id)} style={{ flex: 1, maxWidth: 66, borderRadius: 12, borderWidth: 2, borderColor: s === 'me' ? c.hot : 'transparent', overflow: 'hidden', alignItems: 'center' }}><Portrait hero={h} w={58} square r={10} /></Pressable>
      : <Pressable accessibilityRole="button" accessibilityLabel={p.tapNow[s]} onPress={() => setSide(s)} style={{ flex: 1, maxWidth: 66, height: 58, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: on ? c.hot : c.line, alignItems: 'center', justifyContent: 'center' }}>{s === 'me' ? <Tx bold color={c.hot}>{t.me.you}</Tx> : <Tx size={20} color={on ? c.hot : c.dim}>+</Tx>}</Pressable>;
  };
  const Option = ({ r }: { r: Suggestion }) => {
    const h = heroById.get(r.id)!, x = foes.length ? against(snap, r.id, foes) : null, on = open === r.id;
    return (
      <Pressable testID="option" accessibilityRole="button" aria-expanded={on} onPress={() => setOpen(on ? 0 : r.id)} style={({ pressed }) => ({ width: 132, borderRadius: 14, padding: 9, gap: 4, backgroundColor: c.card, borderWidth: 1.5, borderColor: on ? c.hot : 'transparent', opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Portrait hero={h} w={56} r={6} /><Head accessibilityRole="none" size={22} color={r.score > 0 ? c.good : c.bad}>{pts(r.score, lang)}</Head></View>
        <Tx size={14} bold numberOfLines={1}>{h.name}</Tx><Tx size={13} color={c.dim}>{x ? p.wins(pct(x.wr, lang, 0), num(x.n, lang)) : t.points}</Tx>{rows.few.includes(r) ? <Tx testID="thin" size={13} bold color={c.hot}>{p.few}</Tx> : null}
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 14 }}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 8 }}>
        {(['foes', 'mates', 'me'] as const).map((s) => <Pressable key={s} testID={`side-${s}`} accessibilityRole="button" {...chosen(side === s)} onPress={() => setSide(s)} style={{ flex: 1, minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: side === s ? c.ink : c.raised }}><Tx bold size={15} color={side === s ? c.bg : c.ink}>{`${p.sides[s]} ${lists[s].length}/${MOST[s]}`}</Tx></Pressable>)}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2, 3, 4].map((i) => <Slot key={i} s="foes" i={i} />)}</View>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2, 3].map((i) => <Slot key={i} s="mates" i={i} />)}<Slot s="me" i={0} /></View>
      <Row>{[0, 1, 2, 3, 4, 5].map((x) => <PosChip key={x} p={x} on={pos === x} onPress={() => setDraft({ pos: x })} />)}</Row>
      {mine ? (
        <Card testID="my-hero" style={{ gap: 8 }}>
          {vs ? <Tx>{p.mine(mine.name, pct(vs.wr, lang), num(vs.n, lang), vs.known, foes.length)}</Tx> : <Tx bold>{mine.name}</Tx>}<Button tone="plain" label={p.toLane} onPress={toLane} />
        </Card>
      ) : rows.l.length ? (
        <View testID="options" style={{ gap: 8 }}>
          <View style={{ gap: 2 }}><Head size={24}>{p.best}</Head><Tx size={13} color={c.dim}>{`${p.bestNote} ${t.draftHow}`}</Tx><Stamp /></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>{rows.l.map((r) => <Option key={r.id} r={r} />)}</ScrollView>
          {seen ? (
            <Card testID="numbers" style={{ gap: 6 }}>
              {seen.parts.map((x) => { const h = heroById.get(x.id)!; return <View key={x.kind + x.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 30 }}><Portrait hero={h} w={40} r={5} /><Tx size={14} numberOfLines={1} style={{ flex: 1 }}>{`${x.kind === 'vs' ? t.me.foe : t.me.withAlly} ${h.name}`}</Tx>{x.e ? <><Tx size={14} bold color={!x.e.solid ? c.dim : x.e.lift > 0 ? c.good : c.bad}>{pct(x.e.wr, lang)}</Tx><Tx size={13} color={c.dim}>{`${num(x.e.n, lang)} ${t.games}`}</Tx></> : <Tx size={13} color={c.dim}>{t.noData}</Tx>}</View>; })}
              <Button label={p.choose(heroById.get(seen.id)!.name)} onPress={() => { setDraft({ me: seen.id }); setOpen(0); }} />
            </Card>
          ) : null}
        </View>
      ) : <Tx size={14} color={c.dim}>{foes.length + mates.length ? t.draftNone : p.bestWait}</Tx>}
      {taken.length >= 10 ? <Tx bold>{p.full}</Tx> : (
        <View style={{ gap: 10 }}>
          <Head size={24}>{p.tapNow[side]}</Head>
          <SearchBox id="panel-search" value={q} onChange={setQ} placeholder={t.search} />
          {q ? null : <View style={{ flexDirection: 'row', gap: 8 }}>{ATTRS.map((a) => <Pressable key={a} testID={`attr-${a}`} accessibilityRole="button" accessibilityLabel={t.attr[a]} {...chosen(attr === a)} onPress={() => setAttr(a)} style={{ flex: 1, minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: attr === a ? c.raised : 'transparent', borderWidth: 1.5, borderColor: attr === a ? c.ink : c.line }}><Attribute attr={a} size={24} /></Pressable>)}</View>}
          {list.length ? <Grid list={list} taken={taken} onTap={put} /> : <Tx color={c.dim}>{t.none}</Tx>}
        </View>
      )}
    </View>
  );
}
