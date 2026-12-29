/** Their last ten ranked games: how they went, five numbers next to their medal, one piece of advice, and the list with the position of each one to correct. */
import { ActivityIndicator, View } from 'react-native';
import { Portrait } from '../art';
import { Button } from '../creators/parts';
import { heroById, useStore } from '../store';
import { c, Card, clock, day, dec, Head, num, s, Section, Tx } from '../ui';
import type { Lately, Mean } from './latest';
import { Position } from './LastGame';
import { meText } from './text';

export function LastTen({ x, medal, busy, onSync, onPos }: { x: Lately; medal: number; busy: boolean; /** Look for new games now. */ onSync: () => void; onPos: (m: number, pos: number) => void }) {
  const { t, lang } = useStore(), all = meText[lang], w = all.now, name = t.ten.medals[medal] ?? '', f = x.first; if (!x.rows.length) return null;
  const say = (m: Mean, v?: number) => (v === undefined ? '' : m.k === 'd' || m.k === 'ka' ? dec(v, lang) : num(Math.round(v), lang)), tone = (v: Mean['v']) => (v === 1 ? c.good : v === -1 ? c.bad : c.ink);
  return (
    <Section title={w.ten}>
      <Card testID="last-ten" style={{ gap: 14 }}>
        <View style={{ gap: 2 }}><Head size={24}>{w.of(x.rows.length, x.won)}</Head>{x.most ? <Tx color={c.dim}>{w.most(t.posName[x.most[0]], x.most[1], x.rows.length)}</Tx> : null}</View>
        <View testID="ten-sync" style={{ minHeight: 48, alignItems: 'flex-start', justifyContent: 'center' }}>{busy ? <ActivityIndicator color={c.hot} /> : <Button tone="plain" label={t.ten.acc.again} onPress={onSync} />}</View>
        {f ? <View testID="ten-tip" style={{ gap: 3, borderLeftWidth: 5, borderLeftColor: tone(f.v), paddingLeft: 12 }}><Tx size={14} bold color={c.dim}>{f.v === -1 ? w.tip : w.best}</Tx><Tx bold>{f.v === -1 ? w.fix[f.k] : w.good[f.k]}</Tx><Tx size={14} color={c.dim}>{`${w.k[f.k]}: ${w.against(say(f, f.mine), say(f, f.usual), name)}`}</Tx></View> : null}
        <View style={{ gap: 10 }}>
          {x.means.map((m) => m.mine === undefined ? null : (
            <View key={m.k} testID={`ten-${m.k}`} style={[s.between, { gap: 10 }]}>
              <View style={{ flex: 1 }}><Tx bold size={16}>{w.k[m.k]}</Tx><Tx size={14} color={c.dim}>{`${w.usual(name)}: ${m.usual === undefined ? all.one.noNorm : say(m, m.usual)}`}</Tx></View>
              <View style={{ alignItems: 'flex-end' }}><Head size={22} color={tone(m.v)}>{say(m, m.mine)}</Head>{m.v === null ? null : <Tx size={13} bold color={tone(m.v)}>{w.v[m.v]}</Tx>}</View>
            </View>))}
          <Tx testID="ten-base" size={13} color={x.base ? c.dim : c.warn}>{x.base ? w.medal(name, num(x.base, lang)) : x.rows.filter((y) => y.pos).length < 3 ? w.few : w.noMedal}</Tx>
        </View>
        <View>
          {x.rows.map((y) => { const h = heroById.get(y.h); return h ? (
            <View key={y.m} testID="ten-game" style={{ flexDirection: 'row', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.line }}>
              <Portrait hero={h} w={64} />
              <View style={{ flex: 1 }}><View style={s.between}><Tx bold style={{ flex: 1 }}>{h.name}</Tx><Tx bold color={y.won ? c.good : c.bad}>{y.won ? all.one.won : all.one.lost}</Tx></View><Tx size={14} color={c.dim}>{[y.e ? y.e.slice(0, 3).join(' / ') : '', all.one.long(clock(y.d)), day(y.t, lang)].filter(Boolean).join(', ')}</Tx><Position small pos={y.pos} on={(p) => onPos(y.m, p)} /></View>
            </View>) : null; })}
        </View>
      </Card>
    </Section>
  );
}
