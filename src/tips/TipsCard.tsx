import { View } from 'react-native';
import { costNow } from '../scan/eye';
import { heroById, items, useStore } from '../store';
import { mmss } from '../timer';
import { dec, num } from '../ui-text';
import { c, Card, Head, Tx } from '../ui';
import { CALM, HUE } from './draw';
import { foeOf } from './tips';
import { wordOf, type Live } from './Live';

const clock = (v: number) => (v < 0 ? `-${mmss(-v)}` : mmss(v));
/** What the live tips read now, and the ones of this match. */
export function TipsCard({ x }: { x: Live }) {
  const { lang, foes } = useStore(), { w, read } = x, i = lang === 'es' ? 0 : 1, names = foes.map((id) => heroById.get(id)).filter((h) => !!h && !!foeOf(h)).map((h) => h!.name);
  const cost = x.going ? costNow() : null, q = read.stats, mine = q ? [q.d !== null ? `${q.k ?? '?'}/${q.d}/${q.a ?? '?'}` : '', q.lh !== null ? w.hits(num(q.lh, lang)) : '', q.us !== null && q.them !== null ? w.score(q.us, q.them) : ''].filter(Boolean).join(', ') : '';
  return (
    <>
      {x.on ? (
        <Card testID="tips-state" style={{ gap: 8 }}>
          <Head h={3} size={20}>{w.state}</Head>
          {x.going || x.list.length ? <>
            <Tx size={15}><Tx bold>{`${w.items}: `}</Tx>{read.items ? read.items.map((k) => items[k]?.en ?? k.replaceAll('_', ' ')).join(', ') || w.none : w.noItems}</Tx>
            <Tx testID="tips-stats" size={15}><Tx bold>{`${w.stats}: `}</Tx>{mine || w.noStats}</Tx>
            <Tx testID="tips-form" size={15}><Tx bold>{`${w.form}: `}</Tx>{read.form ? `${w.forms[read.form]}. ${w.formNote}` : w.formNo}</Tx>
            <Tx size={15}><Tx bold>{`${w.map}: `}</Tx>{!x.map ? w.mapOff : read.map === null ? w.mapNo : w.mapYes(read.map)}</Tx>
            {cost ? <Tx testID="tips-cost" size={15}><Tx bold>{`${w.cost}: `}</Tx>{w.costs(dec(cost.per, lang), dec(cost.ms, lang))}{cost.how ? ` · ${cost.how}` : ''}</Tx> : null}
            {foes.length ? <Tx size={15}>{names.length ? w.known(names.join(', ')) : w.few}</Tx> : null}
          </> : <Tx size={15}>{w.wait}</Tx>}
        </Card>
      ) : null}
      {x.on || x.list.length ? (
        <Card testID="tips-list" style={{ gap: 12 }}>
          <View style={{ gap: 2 }}><Head h={3} size={20}>{w.list}</Head><Tx size={14} color={c.dim}>{x.list.length ? `${w.count(x.list.length)}. ${w.listNote}` : w.empty}</Tx></View>
          {[...x.list].reverse().map((y) => <View key={`${y.id}${y.at}`} style={{ gap: 2, borderLeftWidth: 4, borderLeftColor: y.calm ? CALM : HUE[y.tone], paddingLeft: 10 }}><Tx bold>{`${clock(y.at)}  ${y.line[i]}`}</Tx><Tx size={14} color={c.dim}>{`${wordOf(w, y)}. ${y.why[i]}`}</Tx></View>)}
        </Card>
      ) : null}
    </>
  );
}
