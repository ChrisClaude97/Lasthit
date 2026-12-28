/** Where the hero stands in a fight: its place drawn on a line, the advice with its skills, and the numbers behind it. */
import { useMemo } from 'react';
import { View } from 'react-native';
import { Portrait, Skill } from '../art';
import { MIN } from '../config';
import { fallsOf, holdOf, LEVEL, reachOf, standOf, type Kind } from '../stand';
import { standText } from '../standText';
import { heroById, heroes } from '../store';
import type { Hero } from '../types';
import { Bar, c, Card, dec, Head, NoData, num, Section, Tx } from '../ui';
import { useHero } from './shared';

const LINE = ['far', 'back', 'beside', 'second', 'front'] as const;
/** The line of a fight, from the farthest to the closest to the enemy, with the hero in its place. The side goes apart: it isn't in the line. */
function Strip({ hero, kind }: { hero: Hero; kind: Kind }) {
  const { lang } = useHero(hero), w = standText[lang], side = kind === 'flank';
  return (
    <View testID="stand-strip" accessible accessibilityRole="image" accessibilityLabel={w.here(hero.name, w.zone[kind])} style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Tx size={13} color={c.dim}>{w.yours}</Tx><Tx size={13} color={c.bad}>{`${w.theirs} \u2192`}</Tx></View>
      <View style={{ flexDirection: 'row', gap: 5 }}>{LINE.map((k) => { const on = k === kind; return (
        <View key={k} style={{ flex: 1, minHeight: 62, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 6, backgroundColor: on ? c.hot : c.raised }}>
          {on ? <Portrait hero={hero} w={46} r={5} /> : null}<Tx size={13} bold={on} color={on ? c.onHot : c.dim} style={{ textAlign: 'center' }}>{w.zone[k]}</Tx>
        </View>); })}</View>
      <View style={{ minHeight: side ? 50 : 30, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 8, ...(side ? { backgroundColor: c.hot } : { borderWidth: 1, borderStyle: 'dashed', borderColor: c.line }) }}>
        {side ? <Portrait hero={hero} w={46} r={5} /> : null}<Tx size={13} bold={side} color={side ? c.onHot : c.dim}>{w.zone.flank}</Tx>
      </View>
    </View>
  );
}
const Why = ({ id, title, text, v }: { id: string; title: string; text: string[]; v?: number }) => (
  <View testID={`stand-${id}`} style={{ gap: 3 }}><Tx bold>{title}</Tx>{v === undefined ? null : <Bar v={v} back={c.raised} />}{text.map((x) => <Tx key={x} size={14} color={c.dim}>{x}</Tx>)}</View>
);
export function Stand({ hero }: { hero: Hero }) {
  const { t, lang, snap, notes, side, role, sample } = useHero(hero), w = standText[lang], patch = snap.patch.latest, n = (x: number, d = 0) => (d ? dec(x, lang, d) : num(x, lang));
  const x = useMemo(() => ({ hold: holdOf(notes, hero), reach: reachOf(notes, heroes, hero), falls: role ? fallsOf(snap, heroes, hero, side, role, MIN.norm, MIN.lane) : null }), [notes, hero, snap, side, role]), me = standOf(notes, hero, lang, patch), { hold, reach, falls } = x;
  if (!me && !hold) return null;
  return (
    <Section title={w.title}>
      <Card testID="stand" style={{ gap: 14 }}>
        {me ? (
          <>
            <Strip hero={hero} kind={me.kind} />
            <Head testID="stand-lead" size={22}>{w.lead[me.kind]}</Head>
            {/* One text and not pieces of it: with the names apart, what reads or copies the page glued them to the next word. Their pictures are right below. */}<Tx testID="stand-words">{me.words.map((p) => (typeof p === 'string' ? p : p[lang])).join('')}</Tx>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[...new Set(me.words.filter((p) => typeof p !== 'string'))].map((a) => <Skill key={a.code} a={a} size={42} bare={!hero.ab.includes(a)} />)}</View>
            <Tx size={13} color={c.dim}>{w.from(me.v)}</Tx>
          </>
        ) : <NoData title={w.none} why={notes.stand ? w.old(notes.stand.v) : undefined} />}
        <View style={{ height: 1, backgroundColor: c.line }} />
        <Tx bold color={c.hot}>{w.why}</Tx>
        {hold === 'mana' ? <Why id="holds" title={w.mana} text={[w.manaWhy(n(notes.teach!.h[hero.id].base.hp))]} /> : hold ? <Why id="holds" title={w[hold.band]} v={hold.at / hold.of} text={[w.holds(n(hold.at), n(hold.of)), w.count(n(hold.of + 1 + hold.out.length), n(hold.of), hold.out.map((id) => heroById.get(id)?.name ?? '').join(', ')), w.bare(LEVEL, n(hold.hp), n(hold.armor, 1)), ...(me?.kind === 'front' && hold.band === 'low' ? [w.skills] : [])]} /> : null}
        {!reach ? null : hero.melee ? <Why id="reach" title={w.melee} text={[w.meleeWhy(n(reach.range))]} /> : <Why id="reach" title={w.ranged(n(reach.range))} text={[w.rangedWhy(n(reach.at), n(reach.of))]} />}
        {falls === null ? null : typeof falls === 'number' ? <Why id="dies" title={w.few} text={[w.fewWhy(n(falls), MIN.norm)]} /> : <Why id="dies" title={w.dies(n(falls.mean, 1))} text={[w.normal(t.posName[role], n(falls.all, 1)), ...(falls.won === undefined ? [] : [w.split(n(falls.won, 1), n(falls.lost!, 1))]), sample(falls.n)]} />}
      </Card>
    </Section>
  );
}
