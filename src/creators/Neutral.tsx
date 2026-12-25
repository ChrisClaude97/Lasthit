/** The neutral items an author would take: up to three of each tier, in order, and why. The editor and the way it is read. What each one does is Valve's own text. */
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt } from '../art';
import { MAX_NEU, MAX_WHY, noNeu, type Build, type NeuSay } from '../creators';
import { mmss } from '../goodFacts';
import { NeutralLine } from '../hero/Neutrals';
import { craftedBy, neutralOf, tiersOf } from '../neutral';
import { neutralText } from '../neutralText';
import { blocks, opens } from '../pick';
import { items, useStore } from '../store';
import type { Hero } from '../types';
import { c, Card, num, pct, s, Section, Tx } from '../ui';
import { Fail, Field } from './parts';

/** The items of a tier, the ones this position crafts most first, with their percentage. */
export function NeutralEditor({ hero, pos, build, set, error }: { hero: Hero; /** The position of the guide: the percentages are of that one. */ pos: number; build: Build; set: (b: Build) => void; error?: string | null }) {
  const { t: words, lang, snap, notes, full, stuck, needAll } = useStore(), w = neutralText[lang], m = w.mine, tiers = tiersOf(notes), x = pos ? craftedBy(blocks(hero, snap, items, opens(snap, hero.id), pos), tiers) : null, all = tiers.map((_, i) => build.neu?.[i] ?? { l: [], why: '' });
  useEffect(() => { if (!full) needAll(); }, [full, needAll]);
  const put = (i: number, y: NeuSay) => { const { neu: _, ...rest } = build, next = all.map((z, j) => (j === i ? (y.l.length ? y : { l: [], why: '' }) : z)); set(noNeu(next) ? rest : { ...rest, neu: next }); }; if (!full) return <Section title={m.title}><Tx size={14} color={c.dim}>{stuck ? words.say.loadFail : words.say.loadingAll}</Tx></Section>; if (!tiers.length) return null;
  return (
    <Section title={m.title} note={m.note(MAX_NEU)}>
      {pos && !x ? <Tx size={14} color={c.dim}>{m.none}</Tx> : null}
      {tiers.map((t, i) => { const mine = all[i], y = x?.t[i], share = new Map(y?.l?.map((g) => [g.k, g.n / y.n])), order = [...t.items].sort((a, b) => (share.get(b.k) ?? 0) - (share.get(a.k) ?? 0)), most = mine.l.length >= MAX_NEU; return (
        <Card key={i} testID={`write-neutral-${i + 1}`} style={{ gap: 12 }}>
          <View style={[s.between, { gap: 10 }]}><Tx bold size={17}>{w.tier(i + 1)}</Tx><Tx size={14} color={c.dim}>{w.since(mmss(t.at))}</Tx></View>
          {mine.l.map((k, j) => (
            <View key={k} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><Tx bold size={18} color={c.hot} style={{ width: 18 }}>{j + 1}</Tx><View style={{ flex: 1 }}><NeutralLine k={k} /></View></View>
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {order.map((g) => { const on = mine.l.includes(g.k), off = most && !on, p = share.get(g.k); return (
              <Pressable key={g.k} testID={`pick-${g.k}`} accessibilityRole="button" aria-pressed={on} aria-disabled={off} disabled={off} onPress={() => put(i, { ...mine, l: on ? mine.l.filter((k) => k !== g.k) : [...mine.l, g.k] })}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingLeft: 6, paddingRight: 12, borderRadius: 12, borderWidth: 1, borderColor: on ? c.hot : c.line, backgroundColor: on ? c.raised : 'transparent', opacity: off ? 0.45 : pressed ? 0.7 : 1 })}>
                <ItemArt k={g.k} w={34} name={g.n[lang]} /><Tx size={14} bold={on}>{p ? `${g.n[lang]}, ${pct(p, lang, 0)}` : g.n[lang]}</Tx>
              </Pressable>); })}
          </View>
          {y && !y.l ? <Tx size={13} color={c.dim}>{m.none}</Tx> : y?.l ? <Tx size={13} color={c.dim}>{m.of(num(y.n, lang))}</Tx> : null}
          {mine.l.length ? <Field label={m.why} value={mine.why} onChangeText={(why) => put(i, { ...mine, why })} maxLength={MAX_WHY} placeholder={m.hint} /> : null}
        </Card>); })}
      <Fail text={error} />
    </Section>
  );
}
/** The author's order and reason first. A name saved with the guide stays readable if a later patch takes the item out. */
export function NeutralView({ build }: { build: Build }) {
  const { lang, notes, snap } = useStore(), w = neutralText[lang], m = w.mine, tiers = tiersOf(notes), list = build.neu ?? [];
  return (
    <Section title={m.shown} note={m.shownNote(notes.teach?.v ?? snap.patch.latest)}>
      <Card testID="said-neutral" style={{ gap: 20, borderLeftWidth: 3, borderLeftColor: c.int }}>
        {list.map((x, i) => (x.l.length ? (
          <View key={i} style={{ gap: 12 }}>
            <Tx bold size={17}>{tiers[i] ? `${w.tier(i + 1)}, ${w.since(mmss(tiers[i].at))}` : w.tier(i + 1)}</Tx>
            {x.why ? <Tx size={16}>{x.why}</Tx> : null}
            {x.l.map((k, j) => (
              <View key={k} style={{ flexDirection: 'row', gap: 10 }}><Tx bold size={18} color={c.hot} style={{ width: 18 }}>{j + 1}</Tx><View style={{ flex: 1 }}>{neutralOf(tiers, k) ? <NeutralLine k={k} /> : <Tx><Tx bold>{build.names?.neu?.[k]?.[lang] ?? k}</Tx>{`. ${m.gone}`}</Tx>}</View></View>
            ))}
          </View>
        ) : null))}
      </Card>
    </Section>
  );
}
