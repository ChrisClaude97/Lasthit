/** Before the match, in Selection and in the live panel: five heroes to pick, what the team lacks and the enemy that beats it the most. */
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait, Skill, Wrap } from '../art';
import { Button } from '../creators/parts';
import { useServer } from '../creators/api';
import { MIN } from '../config';
import { useOwn } from '../me/use';
import { useNav } from '../nav';
import { pickText } from '../pickText';
import { spread, suggest, thinRate } from '../stats';
import { heroById, heroes, useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, dec, Head, num, pct, pts, Section, Tx } from '../ui';
import { covers, dangerOf, five, teamHas, type Five as Pick, type Need } from './five';

const known = (ids: number[]) => ids.flatMap((id) => heroById.get(id) ?? []) as Hero[];
/** The five of this draft. The same everywhere it is asked. */
export function useFive() {
  const { snap, foes, mates, pos, fav } = useStore(), own = useOwn();
  return { own, ...useMemo(() => five(snap, { foes, mates, pos, own, fav }), [snap, foes, mates, pos, own, fav]) };
}
function Line({ x, tap }: { x: Pick; tap: (id: number) => void }) {
  const { t, lang, snap, pos, foes, mates } = useStore(), w = pickText[lang].five, h = heroById.get(x.id)!, draft = foes.length + mates.length > 0, o = x.own;
  const mine = x.from === 'own' ? w.own(pct(o!.won / o!.n, lang, 0), o!.won, o!.n) : x.from === 'fav' ? (o ? w.some(o.won, o.n) : w.fav) : '';
  return (
    <Pressable testID={`five-${x.from}`} accessibilityRole="button" accessibilityLabel={x.r ? t.pl.name.points(h.name, pts(x.r.score, lang), pts(spread(snap, x.r), lang).slice(1)) : h.name} onPress={() => tap(x.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7, opacity: pressed ? 0.6 : 1 })}>
      <Portrait hero={h} w={72} />
      <View style={{ flex: 1, gap: 1 }}>
        <Tx bold size={17}>{h.name}</Tx>
        {mine ? <Tx size={14}>{mine}</Tx> : null}
        <Tx size={14} color={c.dim}>{x.won ? `${w.rate(pct(x.won.wr, lang), num(x.won.n, lang), pos ? t.posName[pos] : '')}${thinRate(x.won.n) ? ` ${w.small}` : ''}` : w.noRate}</Tx>
      </View>
      {x.r ? <View style={{ alignItems: 'flex-end' }}><Head size={24} color={x.r.score > 0 ? c.good : c.bad}>{pts(x.r.score, lang)}</Head><Tx size={13} color={c.dim}>{`±${pts(spread(snap, x.r), lang).slice(1)}`}</Tx></View> : draft ? <Tx size={13} color={c.dim} style={{ maxWidth: 84, textAlign: 'right' }}>{w.noDraft}</Tx> : null}
    </Pressable>
  );
}
/** `tap`: what choosing one does: its guide in Selection, my hero in the panel. */
export function FivePicks({ tap }: { tap: (id: number) => void }) {
  const { lang, t, foes, mates, pos, fav, me: chosen } = useStore(), w = pickText[lang].five, { go } = useNav(), { me } = useServer(), { mine, patch, own } = useFive(), draft = foes.length + mates.length > 0, [open, setOpen] = useState<boolean | null>(null), on = open ?? draft; if (chosen) return null;
  const has = fav.length + own.length > 0, away = has && !mine.length ? (pos ? w.away(t.posName[pos]) : fav.some((id) => ![...foes, ...mates].includes(id)) ? '' : w.never) : '';
  return (
    <Card testID="five" style={{ gap: 8, maxWidth: 900 }}>
      <Pressable testID="five-open" accessibilityRole="button" aria-expanded={on} onPress={() => setOpen(!on)} style={{ minHeight: 44, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 12, rowGap: 6 }}>
        <Head h={2} size={24} style={{ flexGrow: 1 }}>{w.title}</Head>
        {on ? null : <View style={{ flexDirection: 'row', gap: 4 }}>{[...mine, ...patch].map((x) => <Portrait key={x.id} hero={heroById.get(x.id)!} w={44} r={5} />)}</View>}
        <Tx bold color={c.hot}>{`${on ? w.shut : w.open} ${on ? '\u25B4' : '\u25BE'}`}</Tx>
      </Pressable>
      {on ? (
        <View style={{ gap: 6 }}>
          <Tx size={14} color={c.dim}>{draft ? w.note : w.empty}</Tx>
          <Tx size={14} bold color={c.hot}>{w.mine}</Tx>
          {mine.map((x) => <Line key={x.id} x={x} tap={tap} />)}
          {mine.length ? null : <Tx testID="five-none">{away || w.none}</Tx>}
          {mine.length || has ? null : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}><Button tone="plain" label={w.choose} onPress={() => go({ k: 'picks' })} />{me?.dota ? null : <Button tone="plain" label={w.steam} onPress={() => go({ k: 'summary' })} />}</View>}
          <Tx size={14} bold color={c.hot} style={{ paddingTop: 4 }}>{w.patch}</Tx>
          {patch.map((x) => <Line key={x.id} x={x} tap={tap} />)}
          {patch.length ? null : <Tx>{w.noPatch}</Tx>}
          {own.length ? <Tx size={13} color={c.dim}>{w.where}</Tx> : null}
        </View>
      ) : null}
    </Card>
  );
}
/** What the team has of the four basics, what is missing first, and who would cover it. */
export function TeamHas() {
  const { lang, snap, foes, mates, me, pos } = useStore(), w = pickText[lang].has, { mine, patch } = useFive(), team = useMemo(() => known([...(me ? [me] : []), ...mates]), [me, mates]);
  const x = useMemo(() => teamHas(snap, team), [snap, team]), rest = useMemo(() => (me ? [] : suggest(snap, foes, mates, pos)), [snap, foes, mates, pos, me]); if (team.length < 2) return null;
  const lacks = x.needs.some((n) => !n.who.length), full = team.length >= 5, by = (k: Need) => covers(k, heroes, [...mine, ...patch].filter((y) => !y.r || y.r.score > 0).map((y) => y.id), rest).map((id) => heroById.get(id)!.name), and = lang === 'es' ? ' o ' : ' or ';
  return (
    <Section title={lacks ? w.title : w.full} note={w.note(team.length)}>
      <Card testID="team-has" style={{ gap: 12 }}>
        {x.needs.map((n) => { const ok = n.who.length > 0, bit = !ok && n.bit.length > 0, who = ok ? n.who : n.bit, cover = ok || full || me ? null : by(n.k); return (
          <View key={n.k} testID={`need-${ok ? 'ok' : bit ? 'bit' : 'lack'}`} style={{ gap: 5 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Tx bold style={{ flex: 1 }}>{w.k[n.k]}</Tx>{who.length ? <View style={{ flexDirection: 'row', gap: 4 }}>{who.map((id) => <Portrait key={id} hero={heroById.get(id)!} w={40} r={5} />)}</View> : null}<Tx bold size={15} color={ok ? c.good : bit ? c.warn : c.bad}>{ok ? w.ok : bit ? w.bit : w.lack}</Tx></View>
            {cover ? <Tx testID="covers" size={14}>{cover.length ? w.cover(cover.join(and)) : w.noCover}</Tx> : null}
          </View>); })}
        {x.dmg ? <Tx testID="one-damage" bold color={c.warn}>{w[x.dmg]}</Tx> : x.kinds[0] + x.kinds[1] ? <Tx size={14} color={c.dim}>{w.dmg(...x.kinds)}</Tx> : null}
      </Card>
    </Section>
  );
}
export function Danger() {
  const { lang, t, snap, foes, mates, me, paired } = useStore(), w = pickText[lang].danger, { go } = useNav(), us = useMemo(() => [...(me ? [me] : []), ...mates], [me, mates]), x = useMemo(() => (paired ? dangerOf(snap, known(foes), us) : null), [paired, snap, foes, us]); if (foes.length < 2 || !paired) return null;
  if (!x) return <Section title={w.title}><Tx testID="danger-none" color={c.dim}>{w.none(MIN.matchup)}</Tx></Section>;
  const h = heroById.get(x.id)!, a = x.ctl, long = a?.ctl!.s.at(-1);
  return (
    <Section title={w.title}>
      <Card testID="danger" style={{ gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={h.name} onPress={() => go({ k: 'hero', id: h.id })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.6 : 1 })}><Portrait hero={h} w={88} /><Head size={27} style={{ flex: 1 }}>{h.name}</Head><Head size={30} color={x.clear ? c.bad : c.ink}>{pct(x.wr, lang)}</Head></Pressable>
        <Tx testID="danger-why">{x.by === 'team' ? w.team(pct(x.wr, lang), num(x.n, lang), x.known, us.length) : w.all(pct(x.wr, lang), num(x.n, lang))}</Tx>
        {x.prey && us.length > 1 ? <Tx>{w.prey(heroById.get(x.prey.id)!.name, pct(x.prey.wr, lang), num(x.prey.n, lang))}</Tx> : null}
        {x.clear ? null : <Tx size={14} color={c.dim}>{w.luck}</Tx>}
        {a ? <Wrap><Skill a={a} size={34} /><Tx testID="danger-ctl" size={15} style={{ flexShrink: 1 }}>{`${a[lang]}: ${t.effect[a.ctl!.e].toLowerCase()}${long ? ` ${w.upto(dec(long, lang, 2))}` : ''}.${a.bkb === undefined ? '' : ` ${a.bkb ? w.thru : w.stop}`}`}</Tx></Wrap> : null}
      </Card>
    </Section>
  );
}
