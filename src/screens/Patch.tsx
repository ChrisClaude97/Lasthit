import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Page } from '../creators/parts';
import { Changes } from '../hero/Changes';
import { Portrait } from '../art';
import { match, SearchBox, useQuery } from '../heroList';
import { blocks } from '../pick';
import { heroes, items, previous, useStore } from '../store';
import { c, Card, day, Head, moment, num, s, Section, Tx } from '../ui';
import { ENOUGH_RANKED } from '../config';

const PARTS = ['builds', 'plan', 'lane', 'farm', 'obj', 'sight'] as const;
/** What the newest patch is, what already uses its games, and what Valve changed on each hero. The person's own heroes go first. */
export default function PatchPage({ hero }: { hero?: number }) {
  const { t, lang, snap, status, notes, late, fav } = useStore(), [q, setQ] = useQuery(), [open, setOpen] = useState(hero ?? 0), { live } = status;
  const table = useMemo(() => {
    const all = heroes.map((h) => blocks(h, snap, previous, items));
    return PARTS.map((k, i) => ({ name: t.partNames[i], now: all.filter((b) => b[k] && !b[k]!.old).length, old: all.filter((b) => b[k]?.old).length, none: all.filter((b) => !b[k]).length }));
  }, [snap, t]);
  const known = notes.patch === live.id, rows = known ? heroes.filter((h) => notes.heroes[h.id]?.length) : [], mine = rows.filter((h) => fav.includes(h.id)), rest = rows.filter((h) => (q ? match(h, q) : !fav.includes(h.id)));
  const Line = ({ id }: { id: number }) => {
    const h = heroes.find((x) => x.id === id)!, on = open === id;
    return (
      <View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: on }} onPress={() => setOpen(on ? 0 : id)} style={({ pressed }) => [s.line, pressed && { opacity: 0.6 }]}>
          <Portrait hero={h} w={64} />
          <View style={{ flex: 1 }}><Tx bold numberOfLines={1}>{h.name}</Tx><Tx size={14} color={c.dim}>{t.changesN(notes.heroes[id].length)}</Tx></View>
          <Tx size={22} color={c.dim}>{on ? '−' : '+'}</Tx>
        </Pressable>
        {on ? <View style={{ paddingBottom: 14 }}><Changes hero={h} /></View> : null}
      </View>
    );
  };
  return (
    <Page title={`${t.patch} ${live.latest}`}>
      {mine.length ? <Section title={t.yourChanges} note={t.valveText}><Card style={{ gap: 0, paddingVertical: 4 }}>{[...mine].sort((a, b) => Number(b.id === hero) - Number(a.id === hero)).map((h) => <Line key={h.id} id={h.id} />)}</Card></Section> : null}
      <Card style={{ gap: 10 }}>
        {live.seen ? <Tx>{t.seenAt(moment(live.seen, lang))}</Tx> : null}
        <Tx>{live.first ? t.firstPro(day(live.first, lang)) : t.noPro}</Tx>
        {late ? <Tx bold color={c.old}>{t.lateBar(live.id, snap.patch.id)}</Tx> : null}
        <Tx color={c.dim}>{late ? t.soFar(live.id, num(live.pro, lang), num(live.ranked ?? 0, lang)) : t.usingNow(live.id, num(snap.sources.pro.matches, lang), num(snap.sources.ranked.matches, lang))}</Tx>
        {status.wait ? <Tx color={c.dim}>{status.wait === 'facts' ? t.waitFacts : t.waitMatches(num(ENOUGH_RANKED, lang))}</Tx> : null}
        {status.soon?.length ? <Tx>{t.newHeroes(status.soon.map((x) => x.name).join(', '))}</Tx> : null}
      </Card>
      <Section title={t.partsTitle(snap.patch.id)} note={t.partsNote(previous.patch)}>
        <Card style={{ gap: 12 }}>
          {table.map((r) => (
            <View key={r.name} style={{ gap: 5 }}>
              <View style={s.between}><Tx bold>{r.name}</Tx><Head size={20}>{t.ofHeroes(r.now, heroes.length)}</Head></View>
              <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: c.raised }}><View style={{ flex: r.now, backgroundColor: c.good }} /><View style={{ flex: r.old, backgroundColor: c.old }} /><View style={{ flex: r.none }} /></View>
              <Tx size={13} color={c.dim}>{t.partRow(r.old, previous.patch, r.none)}</Tx>
            </View>
          ))}
        </Card>
      </Section>
      <Section title={mine.length ? t.otherChanges : t.allChanges} note={mine.length ? undefined : t.valveText}>
        {known ? <><SearchBox id="patch-search" value={q} onChange={setQ} placeholder={t.search} />
          {rest.length ? <Card style={{ gap: 0, paddingVertical: 4 }}>{rest.map((h) => <Line key={h.id} id={h.id} />)}</Card> : <Tx color={c.dim}>{t.none}</Tx>}</> : <Tx color={c.dim}>{t.noNotes}</Tx>}
      </Section>
    </Page>
  );
}
