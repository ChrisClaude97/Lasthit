import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { MIN } from '../config';
import { useStore } from '../store';
import { c, Card, clock, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { Farm } from '../map/Farm';
import type { Side } from '../map/places';
import { maps } from '../map/text';
import { Blocks, Vision } from '../map/Vision';
import { Cols, useWide } from '../wide';

/** Pages of the map. `plan`: 2 comes from a draft that has to press, 0 from one that has to hold. */
export type MapView = { tab?: number; plan?: 0 | 2 };
/** `inside`: opened from another page, which already has its title. */
export default function MapScreen({ inside, tab: first = 0, plan = 0 }: { inside?: boolean } & MapView) {
  const wide = useWide(), { snap, t, lang } = useStore(), w = maps[lang], [tab, setTab] = useState(first), [side, setSide] = useState<Side>('r'), g = snap.game;
  const rows = (Object.keys(t.first) as (keyof typeof t.first)[]).filter((k) => (g?.first[k]?.[0] ?? 0) >= MIN.proGames);
  return (
    <ScrollView contentContainerStyle={wide ? { padding: 28, paddingBottom: 48, gap: 20 } : { padding: 16, paddingBottom: 32, gap: 18 }}>
      {inside ? null : <Head size={36}>{t.map}</Head>}
      <View role="tablist" style={{ flexDirection: 'row', gap: 4, borderRadius: 14, padding: 4, backgroundColor: c.card, maxWidth: 560 }}>{w.tabs.map((x, i) => <Pressable key={x} role="tab" aria-selected={tab === i} onPress={() => setTab(i)} style={{ flex: 1, minHeight: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: tab === i ? c.raised : 'transparent' }}><Tx size={15} bold color={tab === i ? c.ink : c.dim}>{x}</Tx></Pressable>)}</View>
      {tab === 0 ? <Vision side={side} setSide={setSide} plan={plan} /> : null}
      {tab === 1 ? <Blocks side={side} setSide={setSide} /> : null}
      {tab === 2 ? <Farm side={side} setSide={setSide} plan={plan ? 1 : 0} /> : null}
      {tab === 3 ? <Cols>
        <Section title={t.clockTitle} note={g ? t.clockNote(num(g.n, lang), snap.patch.id) : undefined}>
          {g && rows.length ? (
            <>
              {rows.sort((a, b) => g.first[a][2] - g.first[b][2]).map((k) => {
                const [n, lo, mid, hi, w] = g.first[k];
                return (
                  <Card key={k} style={{ gap: 4 }}>
                    <View style={s.between}><Tx bold size={17} style={{ flex: 1 }}>{t.first[k]}</Tx><Head size={28}>{t.minute(clock(mid))}</Head></View>
                    <Tx size={14}>{`${t.clockRow(clock(lo), clock(hi))}.`}</Tx>
                    <Tx size={14}>{`${t.winsAfter(pct(w / n, lang, 0))}.`}</Tx>
                    <Tx size={13} color={c.dim}>{t.sample(num(n, lang))}</Tx>
                  </Card>
                );
              })}
              <Tx size={13} color={c.dim}>{t.cause}</Tx>
            </>
          ) : <NoData title={t.noData} why={t.notYet} />}
        </Section>
      </Cols> : null}
    </ScrollView>
  );
}
