import { View } from 'react-native';
import { counted, onlyPoints, PHASES, type Build } from '../creators';
import { Ladder } from '../Ladder';
import { useStore } from '../store';
import type { Hero } from '../types';
import { ItemName } from '../art';
import { TalentTree, type Branch } from '../TalentTree';
import { c, Card, Section, Tx } from '../ui';

export default function BuildView({ hero, build }: { hero: Hero; build: Build }) {
  const { t, lang } = useStore(), order = onlyPoints(build.order), phases = PHASES.filter((p) => build.items[p].length);
  return (
    <Section title={t.cr.build} note={build.base ? t.cl.base.note : t.cr.buildNote}>
      <Card style={{ gap: 18, borderLeftWidth: 3, borderLeftColor: c.all }}>
        {order ? (
          <View style={{ gap: 8 }}>
            <Tx bold color={c.dim}>{t.cr.skillOrder}</Tx>
            <Ladder hero={hero} by="author" order={order} size={38} />
          </View>
        ) : null}
        {build.tal.some((x) => x !== null) ? (
          <View style={{ gap: 6 }}>
            <Tx bold color={c.dim}>{t.talTree}</Tx>
            <TalentTree hero={hero} levels={build.tal.flatMap((side, i) => {
              // The other talent is the one of today's game. When Valve has changed the one the author chose, it is no longer the same pair.
              const kept = side === null ? null : build.names?.tal[i], same = !kept || kept.code === hero.tal[i][side!].code, leaf = (k: 0 | 1) => { const x = k === side && kept ? kept : hero.tal[i][k]; return { id: `${i}${k}`, en: x.en, name: x[lang], icon: hero.tal.flat().find((y) => y.code === x.code)?.icon, on: k === side }; };
              return [{ level: 10 + 5 * i, pair: [0, 1].map((k) => (k === side || same ? leaf(k as 0 | 1) : null)) as [Branch | null, Branch | null] }];
            })} />
          </View>
        ) : null}
        {phases.map((p) => (
          <View key={p} style={{ gap: 6 }}>
            <Tx bold color={c.dim}>{t.cr.phase[p]}</Tx>
            <View style={{ gap: 7 }}>{counted(build.items[p]).map(([k, q]) => <ItemName key={k} k={k} w={42} size={16} extra={q > 1 ? ` x${q}` : ''} name={build.names?.items[k]?.[lang]} />)}</View>
          </View>
        ))}
      </Card>
    </Section>
  );
}
