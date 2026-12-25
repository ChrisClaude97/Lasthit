/** The latest games of a hero in one position: how each one ended. */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt } from '../art';
import { latest, type Last, type Outcome } from '../deep';
import { deepText } from '../deepText';
import { mmss } from '../goodFacts';
import { gamesAt, gamesOf } from '../pick';
import { items, useStore } from '../store';
import { nameOf } from '../goods';
import { c, Card, Chip, Head, NoData, num, Row, Section, Tx } from '../ui';
import { WithDeep } from './deepData';
import { useHero, type TabProps } from './shared';

type Who = 'all' | 'ranked' | 'pro';
const TAKEN = [1, 2, 4], FIRST = 10;
const Num = ({ v, label, wide }: { v: string; label: string; wide?: boolean }) => <View style={{ flex: wide ? 1.3 : 1 }}><Tx bold size={16}>{v}</Tx><Tx size={13} color={c.dim}>{label}</Tx></View>;
function Game({ g, side }: { g: Last; side: 'ranked' | 'pro' }) {
  const { lang, w, now, notes } = useWords(), [at, won, secs, rad, k, d, a, gpm, xpm, cs, , bag, extra, pick] = g, n = (v: number) => num(v, lang), taken = TAKEN.filter((x) => extra & x && !(x === 1 && bag.includes('ultimate_scepter'))), known = bag.flatMap((x) => { const name = nameOf(x, items, notes)?.[lang]; return name ? [{ k: x, name }] : []; });
  return (
    <View testID="match" style={{ gap: 8, borderLeftWidth: 5, borderLeftColor: won ? c.good : c.bad, paddingLeft: 12, paddingVertical: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Head size={24} color={won ? c.good : c.bad}>{won ? w.won : w.lose}</Head>
        <Tx testID="match-when" size={14} color={c.dim} style={{ flex: 1 }}>{[w.who[side], w.ago(Math.floor((now - at) / 60)), mmss(secs), rad ? w.rad : w.dire, ...(pick >= 0 ? [w.turn[pick]] : [])].join(' · ')}</Tx>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}><Num wide v={`${k}/${d}/${a}`} label={w.kda} /><Num v={n(gpm)} label={w.gpm} /><Num v={n(xpm)} label={w.xpm} /><Num v={n(cs)} label={w.cs} /></View>
      <View testID="match-bag" accessible accessibilityLabel={`${w.final}: ${known.map((x) => x.name).join(', ') || w.nothing}`} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 5 }}>{bag.length ? known.map((x, i) => <ItemArt key={i} k={x.k} w={44} name={x.name} />) : <Tx size={13} color={c.dim}>{w.nothing}</Tx>}</View>
      {taken.length || known.length < bag.length ? <Tx size={13} color={c.dim}>{`${[...taken.map((x) => w.extra[x]), ...(known.length < bag.length ? [w.unknown(bag.length - known.length)] : [])].join('. ')}.`}</Tx> : null}
    </View>
  );
}
function useWords() { const [now] = useState(() => Date.now() / 1000), { lang, notes } = useStore(); return { lang, notes, w: deepText[lang], now }; }
export default function Matches({ hero }: TabProps) {
  const { side, role, t, lang, snap } = useHero(hero), w = deepText[lang], [who, setWho] = useState<Who>('all'), [how, setHow] = useState<Outcome>(''), [every, setEvery] = useState(false), n = (s: 'ranked' | 'pro') => (role ? gamesAt(snap, hero.id, s, role) : gamesOf(snap, hero.id, s));
  return (
    <Section title={w.title(hero.name, t.posName[role])}>
      <View style={{ gap: 8 }}>
        <Row>{(['all', 'ranked', 'pro'] as const).map((x) => <Chip key={x} label={x === 'all' ? w.who.all : `${w.who[x]}: ${num(n(x), lang)}`} on={who === x} onPress={() => setWho(x)} />)}</Row>
        <Row>{(['', 'won', 'lost'] as const).map((x) => <Chip key={x} label={x ? w.how[x] : w.how.all} on={how === x} onPress={() => setHow(x)} />)}</Row>
      </View>
      <WithDeep hero={hero}>{(_, d) => {
        const all = latest(d, role, who, ''), rows = how ? latest(d, role, who, how) : all, sides: ('ranked' | 'pro')[] = who === 'all' ? ['ranked', 'pro'] : [who], ends = sides.reduce((a, s) => a + (d[s][role]?.ends ?? 0), 0), games = sides.reduce((a, s) => a + n(s), 0), most = Math.max(0, ...sides.map((s) => d[s][role]?.last.length ?? 0));
        if (!all.length) return <NoData title={w.noLast} why={w.noLastWhy(num(games, lang))} />;
        return (
          <>
            <Tx testID="match-sum" bold accessibilityLiveRegion="polite">{rows.length ? w.sum(rows.length, rows.filter((x) => x.g[1]).length) : w.noneHow}</Tx>
            {rows.length ? <Card style={{ gap: 18 }}>{(every ? rows : rows.slice(0, FIRST)).map((x) => <Game key={`${x.side}${x.g[0]}.${x.g[2]}.${x.g[10]}`} g={x.g} side={x.side} />)}{rows.length > FIRST ? <Pressable testID="match-more" accessibilityRole="button" aria-expanded={every} onPress={() => setEvery(!every)} style={{ minHeight: 44, justifyContent: 'center' }}><Tx size={14} bold color={c.hot}>{every ? t.pv.list.less : t.pv.list.more(rows.length - FIRST)}</Tx></Pressable> : null}</Card> : null}
            <Tx testID="match-note" size={13} color={c.dim}>{w.lastNote(most, num(ends, lang), num(games, lang), snap.patch.latest)}</Tx>
          </>
        );
      }}</WithDeep>
    </Section>
  );
}
