import { Fragment, useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Portrait, PosPick } from '../art';
import { ChooseHero } from '../ChooseHero';
import { Button } from '../creators/parts';
import { General } from '../General';
import { Stamp } from '../Stamp';
import { Crosses, Higher, Sum, Why } from '../draft/Sum';
import { MIN, THIN } from '../config';
import { wonAt } from '../pick';
import { against, perHero, spread, thin, type Suggestion } from '../stats';
import { options, shown } from '../draft/options';
import { Danger, FivePicks, TeamHas } from '../draft/Before';
import { heroById, useStore } from '../store';
import { c, Card, chosen, Head, num, pct, pts, Tx } from '../ui';

type Side = 'foes' | 'mates' | 'me';
const MOST = { foes: 5, mates: 4, me: 1 };
export function PanelDraft({ toLane }: { toLane: () => void }) {
  const { snap, t, lang, foes, mates, me, rival, pos, setDraft } = useStore(), p = t.pn, [side, setSide] = useState<Side>(foes.length < 5 ? 'foes' : 'mates'), [open, setOpen] = useState(0);
  const lists = useMemo(() => ({ foes, mates, me: me ? [me] : [] }), [foes, mates, me]), taken = useMemo(() => [...foes, ...mates, ...(me ? [me] : [])], [foes, mates, me]);
  // The next empty side comes by itself, so nobody has to change it in the middle of a draft.
  const next = (s: Side, n: number): Side => (n < MOST[s] ? s : (['foes', 'mates', 'me'] as const).find((x) => x !== s && lists[x].length < MOST[x]) ?? s);
  const put = useCallback((id: number) => { if (lists[side].length >= MOST[side] && side !== 'me') return; setDraft(side === 'me' ? { me: id } : { [side]: [...lists[side], id] }); setSide(next(side, lists[side].length + 1)); }, [lists, side, setDraft]);
  const out = (s: Side, id: number) => { setDraft(s === 'me' ? { me: undefined } : s === 'foes' ? { foes: foes.filter((x) => x !== id), rival: (rival ?? []).filter((x) => x !== id) } : { mates: mates.filter((x) => x !== id) }); setSide(s); };
  /** The same list as in the draft: there it is explained, here it is only chosen from. */
  const rows = useMemo(() => { const x = options(snap, foes, mates, pos); return { ...x, list: shown(x.list, (id) => heroById.get(id)!.name) }; }, [snap, foes, mates, pos]);
  const mine = me ? heroById.get(me) : undefined, vs = mine && foes.length ? against(snap, mine.id, foes) : null, seen = rows.list.find((r) => r.id === open), seenVs = seen && foes.length ? against(snap, seen.id, foes) : null, seenAt = seen && pos ? wonAt(snap, seen.id, pos) : null, w = t.pl.pick, big = rows.list.filter((r) => !thin(r)), few = rows.list.filter(thin), about = `${p.bestNote} ${t.ct.sumShort} ${pos ? w.bestRole(t.posName[pos], MIN.matchup) : w.bestNote}`;

  const slot = (s: Side, i: number) => {
    const h = heroById.get(lists[s][i]), on = side === s && i === lists[s].length;
    return h ? <Pressable accessibilityRole="button" accessibilityLabel={t.remove(h.name)} onPress={() => out(s, h.id)} style={{ flex: 1, maxWidth: 66, borderRadius: 12, borderWidth: 2, borderColor: s === 'me' ? c.hot : 'transparent', overflow: 'hidden', alignItems: 'center' }}><Portrait hero={h} w={58} square r={10} /></Pressable>
      : <Pressable accessibilityRole="button" accessibilityLabel={p.tapNow[s]} onPress={() => setSide(s)} style={{ flex: 1, maxWidth: 66, height: 58, borderRadius: 12, borderWidth: 1.5, borderStyle: 'dashed', borderColor: on ? c.hot : c.line, alignItems: 'center', justifyContent: 'center' }}>{s === 'me' ? <Tx bold color={c.hot}>{t.me.you}</Tx> : <Tx size={20} color={on ? c.hot : c.dim}>+</Tx>}</Pressable>;
  };
  const option = (r: Suggestion) => {
    const h = heroById.get(r.id)!, x = foes.length ? against(snap, r.id, foes) : null, on = open === r.id;
    return (
      <Pressable testID="option" accessibilityRole="button" accessibilityLabel={t.pl.name.points(h.name, pts(r.score, lang), pts(spread(snap, r), lang).slice(1))} aria-expanded={on} onPress={() => setOpen(on ? 0 : r.id)} style={({ pressed }) => ({ width: 132, borderRadius: 14, padding: 9, gap: 4, backgroundColor: c.card, borderWidth: 1.5, borderColor: on ? c.hot : 'transparent', opacity: pressed ? 0.7 : 1 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Portrait hero={h} w={56} r={6} /><View><Head size={22} color={r.score > 0 ? c.good : c.bad}>{pts(r.score, lang)}</Head><Tx size={13} color={c.dim}>{`±${pts(spread(snap, r), lang).slice(1)}`}</Tx></View></View>
        <Tx size={14} bold numberOfLines={2}>{h.name}</Tx><Tx size={13} color={c.dim}>{x ? p.wins(pct(x.wr, lang, 0), num(x.n, lang)) : t.points}</Tx>{thin(r) ? <Tx testID="thin" size={13} bold color={c.hot}>{t.pl.small}</Tx> : null}
      </Pressable>
    );
  };
  return (
    <View style={{ gap: 14 }}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 8 }}>
        {(['foes', 'mates', 'me'] as const).map((s) => <Pressable key={s} testID={`side-${s}`} accessibilityRole="button" {...chosen(side === s)} onPress={() => setSide(s)} style={{ flex: 1, minHeight: 46, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: side === s ? c.pick : c.raised }}><Tx bold size={15} color={side === s ? c.onPick : c.ink}>{`${p.sides[s]} ${lists[s].length}/${MOST[s]}`}</Tx></Pressable>)}
      </View>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2, 3, 4].map((i) => <Fragment key={i}>{slot('foes', i)}</Fragment>)}</View>
      <View style={{ flexDirection: 'row', gap: 6 }}>{[0, 1, 2, 3].map((i) => <Fragment key={i}>{slot('mates', i)}</Fragment>)}{slot('me', 0)}</View>
      <View testID="ask-pos" style={{ gap: 6 }}><Tx bold>{t.tc.draft.ask}</Tx><PosPick value={pos} any={t.tc.draft.any} onPick={(x) => setDraft({ pos: x })} /><Tx size={14} color={c.dim}>{pos ? t.tc.draft.chosen(t.posName[pos]) : t.tc.draft.askWhy}</Tx></View>
      {mine ? (
        <Card testID="my-hero" style={{ gap: 8 }}>
          <View style={{ gap: 2 }}><Tx bold>{mine.name}</Tx><General id={mine.id} size={15} />{vs ? <Tx size={15}>{p.mine(pct(vs.wr, lang), num(vs.n, lang), vs.known, foes.length)}</Tx> : null}</View><Button tone="plain" label={p.toLane} onPress={toLane} />
        </Card>
      ) : rows.list.length ? (
        <View testID="options" style={{ gap: 8 }}>
          {([[big, w.bestTitle, `${t.pv.draft.order} ${about}`], [few, t.pv.draft.small, `${big.length ? '' : `${t.pv.draft.smallOnly} `}${few.length ? t.pv.draft.smallNote(pts(Math.max(...few.map((r) => spread(snap, r))), lang).slice(1)) : ''}${big.length ? '' : ` ${about}`}`]] as const).map(([l, title, note]) => (l.length ? (
            <View key={title} testID={l === big ? 'best' : "few-from"} style={{ gap: 8 }}>
              <View style={{ gap: 2 }}><Head h={2} size={24}>{`${title} (${l.length})`}</Head><Tx size={13} color={c.dim}>{note}</Tx>{l === big ? <Higher big={big} small={few} /> : null}</View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ marginHorizontal: -16, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}>{l.map((r) => <Fragment key={r.id}>{option(r)}</Fragment>)}</ScrollView>
            </View>) : null))}
          <View style={{ gap: 2 }}><Stamp /><Tx size={13} color={c.dim}>{t.au.total}</Tx></View>
          {seen ? (
            <Card testID="numbers" style={{ gap: 6 }}>
              <Tx bold size={17}>{heroById.get(seen.id)!.name}</Tx><Sum r={seen} />{seenVs ? <><Tx testID="wins" bold>{w.wins(pct(seenVs.wr, lang))}</Tx><Why r={seen} foes={foes} /></> : null}
              {thin(seen) ? <Tx size={13} bold color={c.hot}>{w.thin(num(perHero(seen), lang), seen.known === 1, num(THIN.draft, lang))}</Tx> : null}<General id={seen.id} />{seenAt ? <Tx testID="here" size={13}>{t.ro.won(t.posName[pos], num(seenAt[1], lang), num(seenAt[0], lang), pct(seenAt[1] / seenAt[0], lang))}</Tx> : null}
              <Crosses r={seen} />
              <Button label={p.choose(heroById.get(seen.id)!.name)} onPress={() => { setDraft({ me: seen.id }); setOpen(0); }} />
            </Card>
          ) : null}
        </View>
      ) : <Tx size={14} color={c.dim}>{foes.length + mates.length ? t.draftNone : p.bestWait}</Tx>}
      <FivePicks tap={(id) => setDraft({ me: id })} /><TeamHas /><Danger />
      {taken.length >= 10 ? <Tx bold>{p.full}</Tx> : (
        <View style={{ gap: 10 }}>
          <Head h={2} size={24}>{p.tapNow[side]}</Head>
          <ChooseHero id="panel-search" taken={taken} onPick={put} />
        </View>
      )}
    </View>
  );
}
