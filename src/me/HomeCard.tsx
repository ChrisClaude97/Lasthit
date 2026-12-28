import { View } from 'react-native';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { useNav } from '../nav';
import { pickText } from '../pickText';
import { heroById, useStore } from '../store';
import { TEN } from '../ten';
import { c, Card, Tx } from '../ui';
import { useGames } from './use';
import WhyNot from './WhyNot';

/** Their summary on the home screen, or the way to get one. Keeping it here also asks for the analysis of new games in time. */
export default function SummaryCard() {
  const { t, lang } = useStore(), w = t.ten.acc, { me } = useServer(), { go } = useNav(), g = useGames(); if (!me?.steam) return null;
  const last = [...(g.kept?.games ?? [])].sort((a, b) => b.t - a.t)[0], left = g.state ? TEN - g.state.fresh : TEN;
  return (
    <View testID="summary-card"><Card style={{ gap: 10 }}>
      <Tx bold size={18}>{w.card}</Tx>
      {last ? <Tx testID="home-last">{pickText[lang].last.home(heroById.get(last.h)!.name, last.won)}</Tx> : null}
      {!me.dota ? <Tx>{w.why}</Tx> : g.sum ? <><Tx>{t.ten.record(g.sum.won, g.sum.games.length - g.sum.won)}</Tx><Tx size={14} color={c.dim}>{left > 0 ? w.next(left) : w.making}</Tx></> : <WhyNot g={g} />}
      <View style={{ alignItems: 'flex-start' }}><Button tone={me.dota ? 'plain' : 'main'} label={me.dota ? w.open : w.connect} onPress={() => go({ k: 'summary' })} /></View>
    </Card></View>
  );
}
