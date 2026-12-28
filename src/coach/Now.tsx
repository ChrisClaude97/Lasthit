import { View } from 'react-native';
import { ItemArt, Portrait } from '../art';
import { MIN } from '../config';
import { Button } from '../creators/parts';
import { nameOf } from '../goods';
import { heroById, items, useStore } from '../store';
import { useMatch, useNow } from '../timer';
import { c, Card, Head, num, Tx } from '../ui';
import type { Hero } from '../types';
import { coach, now, stageAt, type Cue } from './coach';
import { coachText } from './text';
import { usePlan } from './use';

/** The lines of this moment. Worked out again every five seconds, and at once when something is marked. */
function useCues() {
  const { notes } = useStore(), { match } = useMatch(), plan = usePlan(), five = useNow(match, (v) => 5 * Math.floor(v / 5)), at = match ? five : -60;
  return { match, plan, at, l: plan ? now(coach(plan, { match: match ?? { roshan: [], tormentor: [] }, got: match?.got ?? [], knows: !!match?.got?.length }, at, (k, j) => nameOf(k, items, notes)?.[j ? 'en' : 'es'] ?? k)) : [] };
}
const Art = ({ x, me, w }: { x: Cue; me: Hero; w: number }) => (x.foe && heroById.has(x.foe) ? <Portrait hero={heroById.get(x.foe)!} w={w} r={6} /> : x.item ? <ItemArt k={x.item} w={w} /> : <Portrait hero={me} w={w} r={6} />);

/** On a phone, over the enemies: only the first line, so it is read without moving the page. The rest is in the card below. */
export function First() {
  const { lang } = useStore(), { match, plan, l } = useCues(), x = l[0]; if (!match || !plan || !x) return null;
  return <View testID="now-first" style={{ flexDirection: 'row', gap: 12, alignItems: 'center', borderLeftWidth: 4, borderLeftColor: c.hot, paddingLeft: 12, minHeight: 44 }}><Art x={x} me={plan.hero} w={44} /><Tx bold size={17} style={{ flex: 1 }}>{x.line[lang === 'es' ? 0 : 1]}</Tx></View>;
}
/** Up to three lines of what to do right now, each with where it comes from. */
export function Now({ toDraft, toBuys }: { toDraft: () => void; toBuys: () => void }) {
  const { t, lang, foes, me, full, stuck, needAll } = useStore(), w = coachText[lang], { match, plan, at, l } = useCues(), i = lang === 'es' ? 0 : 1;
  if (me && !full) return <Card testID="now" style={{ gap: 12 }}><Head h={2} size={25}>{match ? w.now : w.before}</Head><Tx color={c.dim}>{stuck ? t.say.loadFail : t.say.loadingAll}</Tx>{stuck ? <Button tone="plain" label={t.say.reload} onPress={needAll} /> : null}</Card>;
  if (!plan) return match || foes.length ? <Card testID="now" style={{ gap: 12 }}><Head h={2} size={25}>{w.now}</Head><Tx>{w.noMe}</Tx><Button tone="plain" label={w.pick} onPress={toDraft} /></Card> : null;
  const { hero, pos } = plan, enough = plan.n >= MIN.proGames && pos > 0, place = t.posName[pos];
  return (
    <Card testID="now" style={{ gap: 14 }}>
      <View style={{ gap: 2 }}><Head h={2} size={25}>{match ? w.now : w.before}</Head><Tx size={14} color={c.dim}>{`${place ? w.of(hero.name, place) : hero.name}${match && at >= 0 ? `. ${w.stages[stageAt(at)]}` : ''}`}</Tx></View>
      {l.length ? l.map((x) => (
        <View key={x.id} testID={`cue-${x.k}`} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ width: 52, paddingTop: 2 }}><Art x={x} me={hero} w={52} /></View>
          <View style={{ flex: 1, gap: 2 }}><Tx bold size={18}>{x.line[i]}</Tx><Tx size={14} color={c.dim}>{x.why[i]}</Tx></View>
        </View>)) : <Tx>{w.quiet}</Tx>}
      <Tx testID="now-of" size={13} color={enough ? c.dim : c.ink}>{enough ? w.who(num(plan.n, lang), hero.name, place, t.who[plan.side]) : w.few(hero.name, place ?? '', num(plan.n, lang), MIN.proGames)}</Tx>
      <Button tone="plain" label={w.buys} onPress={toBuys} />
    </Card>
  );
}
