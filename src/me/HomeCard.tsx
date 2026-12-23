import { View } from 'react-native';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { useNav } from '../nav';
import { useStore } from '../store';
import { TEN } from '../ten';
import { c, Card, Tx } from '../ui';
import { useGames } from './use';

/** Their summary on the home screen, or the way to get one. Keeping it here also asks for the analysis of new games in time. */
export default function SummaryCard() {
  const { t } = useStore(), w = t.ten.acc, { me } = useServer(), { go } = useNav(), g = useGames(); if (!me?.steam) return null;
  const left = g.state ? TEN - g.state.fresh : TEN;
  return (
    <View testID="summary-card"><Card style={{ gap: 10 }}>
      <Tx bold size={18}>{w.card}</Tx>
      {!me.dota ? <Tx>{w.why}</Tx> : g.sum ? <><Tx>{t.ten.record(g.sum.won, g.sum.games.length - g.sum.won)}</Tx><Tx size={14} color={c.dim}>{left > 0 ? w.next(left) : w.making}</Tx></> : <Tx color={c.dim}>{g.state?.none ? w.none : w.first}</Tx>}
      <View style={{ alignItems: 'flex-start' }}><Button tone={me.dota ? 'plain' : 'main'} label={me.dota ? w.open : w.connect} onPress={() => go({ k: 'summary' })} /></View>
    </Card></View>
  );
}
