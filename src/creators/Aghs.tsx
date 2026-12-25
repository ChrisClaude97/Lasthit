/** Aghanim's Shard and Scepter in a creator's guide: what each one does (Valve's words), whether the author buys it and why. The editor and the way it is read. */
import { View } from 'react-native';
import { AGHS, BUYS, MAX_WHY, type AghsSay, type Build } from '../creators';
import { ItemArt } from '../art';
import { RoleOf, SideOf } from '../hero/shared';
import { BoughtLine, Does, useTeach } from '../hero/Teach';
import { opens } from '../pick';
import { items, useStore } from '../store';
import { UPS } from '../teach';
import type { Hero } from '../types';
import { c, Card, Chip, s, Section, Tx } from '../ui';
import { Fail, Field } from './parts';

const keyOf = (up: (typeof AGHS)[number]) => UPS.find((u) => u[0] === up)![1];
export function AghsEditor({ hero, pos, build, set, error }: { hero: Hero; /** The position of the guide: the purchases are of that one. */ pos: number; build: Build; set: (b: Build) => void; error?: string | null }) {
  const { t, lang, snap } = useStore(), { v } = useTeach(hero), w = t.fx.mine, put = (up: (typeof AGHS)[number], x: AghsSay[(typeof AGHS)[number]]) => { const { aghs, ...rest } = build, next = { ...aghs, [up]: x }; if (!x) delete next[up]; set(Object.keys(next).length ? { ...rest, aghs: next } : rest); };
  return (
    <Section title={w.title} note={w.note}>
      <SideOf.Provider value={opens(snap, hero.id)}><RoleOf.Provider value={pos}>
        {AGHS.map((up) => { const mine = build.aghs?.[up], name = items[keyOf(up)]?.[lang] ?? up; return (
          <Card key={up} testID={`write-${up}`} style={{ gap: 14 }}>
            <View style={[s.between, { gap: 12 }]}><ItemArt k={keyOf(up)} w={52} /><Tx bold size={17} style={{ flex: 1 }}>{name}</Tx></View>
            <View style={{ gap: 6 }}><Tx size={13} color={c.dim}>{t.cs.aghs.valve(v)}</Tx><Does hero={hero} up={up} /></View>
            {pos ? <BoughtLine hero={hero} up={up} /> : null}
            <Tx bold>{w.ask}</Tx>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{BUYS.map((b) => <Chip key={b} label={w.buy[b]} on={mine?.buy === b} onPress={() => put(up, mine?.buy === b ? undefined : { buy: b, why: mine?.why ?? '' })} />)}</View>
            {mine ? <Field label={w.why} value={mine.why} onChangeText={(why) => put(up, { ...mine, why })} maxLength={MAX_WHY} placeholder={w.hint} /> : null}
          </Card>); })}
      </RoleOf.Provider></SideOf.Provider>
      <Fail text={error} />
    </Section>
  );
}
/** What the author says goes first. What the upgrade does is Valve's, and it says so. */
export function AghsView({ hero, build }: { hero: Hero; build: Build }) {
  const { t, lang } = useStore(), { v } = useTeach(hero), w = t.fx.mine;
  return (
    <Section title={w.shown} note={w.shownNote(v)}>
      <Card style={{ gap: 20, borderLeftWidth: 3, borderLeftColor: c.all }}>
        {AGHS.map((up) => { const x = build.aghs?.[up]; return (
          <View key={up} testID={`said-${up}`} style={{ gap: 8 }}>
            <View style={[s.between, { gap: 12 }]}><ItemArt k={keyOf(up)} w={50} /><View style={{ flex: 1 }}><Tx bold size={17}>{items[keyOf(up)]?.[lang] ?? up}</Tx><Tx size={15} color={x ? c.ink : c.dim}>{x ? w.said[x.buy] : w.nothing}</Tx></View></View>
            {x?.why ? <Tx size={16}>{x.why}</Tx> : null}
            <Does hero={hero} up={up} />
          </View>); })}
      </Card>
    </Section>
  );
}
