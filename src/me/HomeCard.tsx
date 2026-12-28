import { View } from 'react-native';
import { useServer } from '../creators/api';
import { Button } from '../creators/parts';
import { useNav } from '../nav';
import { heroById, useStore } from '../store';
import { c, Card, Tx } from '../ui';
import { badly, well } from './match';
import { meText } from './text';
import { useGames } from './use';
import WhyNot from './WhyNot';

/** Their summary on the home screen, or the way to get one. Keeping it here also asks for the analysis of new games in time. */
export default function SummaryCard() {
  const { t, lang } = useStore(), w = t.ten.acc, m = meText[lang], { me } = useServer(), { go } = useNav(), g = useGames(); if (!me?.steam) return null;
  const j = g.last, bad = j && badly(j)[0], good = j && well(j)[0];
  return (
    <View testID="summary-card"><Card style={{ gap: 10 }}>
      <Tx bold size={18}>{w.card}</Tx>
      {!me.dota ? <Tx>{w.why}</Tx> : j ? <><Tx testID="home-last" bold>{m.one.home(heroById.get(j.g.h)!.name, j.g.won)}</Tx>{good ? <Tx testID="home-good"><Tx bold color={c.good}>{`${m.one.well}: `}</Tx>{m.good[good.k]}</Tx> : null}{bad ? <Tx testID="home-bad"><Tx bold color={c.bad}>{`${m.one.badly}: `}</Tx>{m.bad[bad.k]}</Tx> : null}<Tx size={14} color={c.dim}>{(g.block ? m.all.next : m.all.first)(g.state?.have ?? 0)}</Tx></> : <WhyNot g={g} />}
      <View style={{ alignItems: 'flex-start' }}><Button tone={me.dota ? 'plain' : 'main'} label={me.dota ? w.open : w.connect} onPress={() => go({ k: 'summary' })} /></View>
    </Card></View>
  );
}
