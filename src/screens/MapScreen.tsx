import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { MIN } from '../config';
import { useStore } from '../store';
import { c, Card, Chip, clock, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { phasesOf, WardMap } from '../WardMap';
import { Cols, Full, useWide } from '../wide';

/** `inside`: opened from another page, which already has its title. */
export default function MapScreen({ inside }: { inside?: boolean }) {
  const wide = useWide(), { snap, t, lang } = useStore(), [side, setSide] = useState<'r' | 'd'>('r'), g = snap.game;
  const rows = (Object.keys(t.first) as (keyof typeof t.first)[]).filter((k) => (g?.first[k]?.[0] ?? 0) >= MIN.proGames);
  return (
    <ScrollView contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 32 }}><Cols>
      {inside ? null : <Full><Head size={36}>{t.map}</Head></Full>}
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
      <Section title={t.wardMapAll}>
        {g?.wards.n ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}><Chip label={t.radiant} on={side === 'r'} onPress={() => setSide('r')} /><Chip label={t.dire} on={side === 'd'} onPress={() => setSide('d')} /></View>
            <WardMap phases={phasesOf(g.wards[side])} label={`${t.wardMapAll}, ${side === 'r' ? t.radiant : t.dire}`} />
          </>
        ) : <NoData title={t.noData} why={t.notYet} />}
      </Section>
    </Cols></ScrollView>
  );
}
