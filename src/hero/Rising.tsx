import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Portrait } from '../art';
import { edges, rising } from '../stats';
import { Stamp } from '../Stamp';
import { heroById, useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, day, Head, NoData, num, pct, pts, s, Section, Tx } from '../ui';

const at = (d: string) => Date.parse(`${d}T12:00:00`) / 1000;
/** Among the heroes that beat this one more than usual, the ones that also win more games in the last seven days than before. It used to be on the front page, where nobody could tell whose enemies they were. Nothing at all when no hero is proven to beat it: there is nobody to watch. */
export default function Rising({ hero, open }: { hero: Hero; open: (id: number) => void }) {
  const { t, lang, snap } = useStore(), list = useMemo(() => rising(snap, [hero.id]), [snap, hero.id]), any = useMemo(() => edges(snap, hero.id, 'vs').some((e) => e.solid && e.lift < 0), [snap, hero.id]); if (!any) return null;
  return (
    <View testID="rising"><Section title={t.me.rose} note={list?.length ? t.me.roseNote(hero.name) : undefined} stamp={list?.length ? <Stamp /> : undefined}>
      {!list ? <NoData title={t.me.roseWait} /> : !list.length ? <Tx color={c.dim}>{t.me.roseNone(hero.name)}</Tx> : (
        <Card style={{ gap: 2, paddingVertical: 8 }}>
          {list.map(({ id, tr, on: [e] }) => {
            const h = heroById.get(id); if (!h) return null;
            return (
              <Pressable key={id} testID="rise" accessibilityRole="button" onPress={() => open(id)} style={({ pressed }) => [s.line, { alignItems: 'flex-start', paddingVertical: 8 }, pressed && { opacity: 0.6 }]}>
                <Portrait hero={h} w={64} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Tx bold numberOfLines={2}>{h.name}</Tx>
                  <Tx size={14}>{t.me.beats(hero.name, pct(e.wr, lang), num(e.n, lang))}</Tx>
                  <Tx size={14} color={c.dim}>{t.me.roseLine(pct(tr.a[1] / tr.a[0], lang), num(tr.a[0], lang), pct(tr.b[1] / tr.b[0], lang), num(tr.b[0], lang), day(at(tr.cut), lang))}</Tx>
                </View>
                <View style={{ alignItems: 'flex-end', maxWidth: 76 }}><Head size={24} color={c.bad}>{pts(tr.delta, lang)}</Head><Tx size={12} color={c.dim} style={{ textAlign: 'right' }}>{t.me.rosePoints}</Tx></View>
              </Pressable>
            );
          })}
        </Card>
      )}
    </Section></View>
  );
}
