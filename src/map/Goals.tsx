import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt } from '../art';
import { BUILDINGS, BUYBACK_COST, goalText, POWER, WORTHS } from '../goals';
import { NeutralWay } from '../hero/Neutrals';
import { useNav } from '../nav';
import { OldTimes } from '../panel/Game';
import { useStore } from '../store';
import { PATCH } from '../timings';
import { c, Card, Head, num, Section, Tx } from '../ui';
import { Cols } from '../wide';

/** One objective: what it gives, when, where, and what falls from it. */
function Goal({ id, title, rows, drops = [], children }: { id: string; title: string; rows: [string, string][]; drops?: string[]; children?: ReactNode }) {
  const { lang, notes } = useStore(), { go } = useNav(), world = notes.world?.drops ?? {}, there = drops.filter((k) => world[k]);
  return (
    <Card testID={`goal-${id}`} style={{ gap: 12 }}>
      <Head h={3} size={24}>{title}</Head>
      {rows.map(([k, v]) => <View key={k} style={{ gap: 1 }}><Tx bold size={13} color={c.dim}>{k}</Tx><Tx size={15}>{v}</Tx></View>)}
      {there.length ? <View style={{ gap: 2 }}>{there.map((k) => (
        <Pressable key={k} accessibilityRole="button" accessibilityLabel={`${goalText[lang].sees}: ${world[k].n[lang]}`} onPress={() => go({ k: 'items', of: k })} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, minHeight: 48, paddingVertical: 8, opacity: pressed ? 0.6 : 1, borderTopWidth: 1, borderTopColor: c.line })}>
          <ItemArt k={k} w={44} name={world[k].n[lang]} /><View style={{ flex: 1, gap: 1 }}><Tx bold size={15}>{world[k].n[lang]}</Tx><Tx size={14}>{world[k].d[lang].replace(/\n+/g, ' ')}</Tx></View>
        </Pressable>
      ))}</View> : null}
      {children}
    </Card>
  );
}
/** Two or three columns of short facts. */
function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  const cell = (x: string, i: number, h?: boolean) => <Tx key={i} size={h ? 13 : 15} bold={!h && i > 0} color={h ? c.dim : c.ink} style={{ flex: i ? 1 : 1.5, textAlign: i ? 'right' : 'left' }}>{x}</Tx>;
  return <View>{[head, ...rows].map((r, i) => <View key={i} accessible style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: 36, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>{r.map((x, j) => cell(x, j, !i))}</View>)}</View>;
}
/** What Roshan, the Tormentor, the runes, the shrines, buyback, the glyph and the buildings give, and when they come back. */
export function Goals() {
  const { lang, notes } = useStore(), w = goalText[lang], runes = notes.world?.runes ?? {}, n = (v: number) => num(v, lang), rune = (k: string) => (runes[k] ? <View key={k} style={{ gap: 1 }}><Tx bold size={15}>{runes[k].n[lang]}</Tx><Tx size={14}>{runes[k].d[lang]}</Tx></View> : null);
  return (
    <Section title={w.title} note={w.note(PATCH)}>
      <OldTimes />
      <Cols gap={12}>
      <Goal id="roshan" title={w.roshan.t} rows={[[w.gives, w.roshan.gives], [w.when, w.roshan.when], [w.where, w.roshan.where], [w.care, w.roshan.care]]} drops={['aegis', 'roshans_banner', 'refresher_shard', 'cheese']} />
      <Goal id="tormentor" title={w.tormentor.t} rows={[[w.gives, w.tormentor.gives], [w.when, w.tormentor.when], [w.where, w.tormentor.where], [w.care, w.tormentor.care]]} drops={['horn_of_battle_greater']} />
      <Goal id="runes" title={w.runes.t} rows={[[w.when, `${w.runes.bounty}\n${w.runes.water}\n${w.runes.power}`]]}>{rune('water')}{Object.keys(runes).length ? <Tx bold size={13} color={c.dim}>{w.runes.each}</Tx> : null}{POWER.map(rune)}</Goal>
      <Goal id="wisdom" title={w.wisdom.t} rows={[[w.gives, w.wisdom.gives], [w.when, w.wisdom.when], [w.how, w.wisdom.how]]} />
      <Goal id="lotus" title={w.lotus.t} rows={[[w.when, w.lotus.when], [w.how, w.lotus.how]]} drops={['famango', 'great_famango', 'greater_famango']} />
      <NeutralWay />
      <Goal id="buyback" title={w.buyback.t} rows={[[w.cost, w.buyback.cost]]}><Table head={w.buyback.table} rows={WORTHS.map((v) => [n(v), n(BUYBACK_COST(v))])} /><View style={{ gap: 1 }}><Tx bold size={13} color={c.dim}>{w.after}</Tx><Tx size={15}>{w.buyback.after}</Tx></View></Goal>
      <Goal id="glyph" title={w.glyph.t} rows={[[w.gives, w.glyph.gives], [w.when, w.glyph.when], [w.care, w.glyph.care]]} />
      <Goal id="buildings" title={w.buildings.t} rows={[]}><Table head={w.buildings.head} rows={BUILDINGS.map(([k, a, b]) => [w.buildings.k[k], n(a), b === null ? w.buildings.none : n(b)])} /><Tx size={13} color={c.dim}>{w.buildings.noneWhy}</Tx></Goal>
      </Cols>
    </Section>
  );
}
