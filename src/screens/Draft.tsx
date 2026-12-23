import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { find, SearchBox, useQuery } from '../heroList';
import { pickPos } from '../pick';
import { answers, readTeam, suggest, type Suggestion } from '../stats';
import { heroById, items, previous, purposes, useStore } from '../store';
import type { Ability, Hero } from '../types';
import { HeroName, ItemName, Portrait, PosChip, Skill, Wrap } from '../art';
import { c, Card, Fact, Head, NoData, pts, Row, s, Section, Tx } from '../ui';

type Side = 'foes' | 'mates';
const LIMIT = { foes: 5, mates: 4 };
/** The enemy skill that makes an item worth it. */
const Cause = ({ h, a }: { h: Hero; a: Ability }) => { const { lang } = useStore(); return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Portrait hero={h} w={40} r={5} /><Skill a={a} size={24} /><Tx size={14} color={c.dim} style={{ flex: 1 }}>{`${a[lang]} (${h.name})`}</Tx></View>; };
export default function Draft({ open }: { open: (id: number) => void }) {
  const { snap, t, lang, foes, mates, pos, setDraft } = useStore(), [side, setSide] = useState<Side>('foes'), [q, setQ] = useQuery();
  const lists = { foes, mates }, taken = [...foes, ...mates];
  const rows = useMemo(() => suggest(snap, foes, mates, pos, (id) => pickPos(snap, previous, id)?.v ?? null), [snap, foes, mates, pos]);
  const name = (x: Side) => (x === 'foes' ? t.enemies : t.mates);
  const add = (id: number) => { setDraft({ [side]: [...lists[side], id] }); setQ(''); };
  const team = (ids: number[]) => ids.map((id) => heroById.get(id)).filter(Boolean) as Hero[];
  const full = rows.length ? rows.filter((r) => r.known === rows[0].known) : [];

  const Slots = ({ kind }: { kind: Side }) => (
    <View style={{ gap: 8 }}>
      <Tx bold color={side === kind ? c.ink : c.dim}>{name(kind)}</Tx>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {Array.from({ length: LIMIT[kind] }, (_, i) => {
          const h = heroById.get(lists[kind][i]);
          return h ? (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={t.remove(h.name)} onPress={() => setDraft({ [kind]: lists[kind].filter((x) => x !== h.id) })} style={{ width: 56, minHeight: 56, alignItems: 'center' }}>
              <Portrait hero={h} w={56} square r={12} />
              <View style={{ position: 'absolute', right: -2, top: -4, width: 20, height: 20, borderRadius: 10, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><Tx size={14} bold color={c.bg} style={{ lineHeight: 18 }}>×</Tx></View>
            </Pressable>
          ) : (
            <Pressable key={i} accessibilityRole="button" accessibilityLabel={t.addTo(name(kind))} onPress={() => setSide(kind)}
              style={{ width: 56, height: 56, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: side === kind && i === lists[kind].length ? c.hot : c.line, alignItems: 'center', justifyContent: 'center' }}>
              <Tx size={22} color={side === kind && i === lists[kind].length ? c.hot : c.dim}>+</Tx>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
  const Pick = ({ r }: { r: Suggestion }) => {
    const h = heroById.get(r.id)!;
    const why = [`${t.baseShort} ${pts(r.base, lang)}`, ...r.parts.filter((p) => p.e).map((p) => `${p.kind === 'vs' ? t.vsShort : t.alShort} ${heroById.get(p.id)!.name} ${pts(p.e!.lift, lang)}`)].join(', ');
    return (
      <Pressable accessibilityRole="button" onPress={() => open(r.id)} style={({ pressed }) => [s.line, { alignItems: 'flex-start', paddingVertical: 8 }, pressed && { opacity: 0.6 }]}>
        <Portrait hero={h} w={64} />
        <View style={{ flex: 1 }}><Tx bold numberOfLines={1}>{h.name}</Tx><Tx size={13} color={c.dim}>{why}</Tx>{pos && pickPos(snap, previous, r.id)?.old ? <Tx size={13} bold color={c.old}>{t.posOld(t.position, previous.patch)}</Tx> : null}</View>
        <Head size={26} color={r.score > 0 ? c.good : c.bad}>{pts(r.score, lang)}</Head>
      </Pressable>
    );
  };
  const Read = ({ title, ids }: { title: string; ids: number[] }) => {
    const r = readTeam(team(ids));
    const Who = ({ label, x }: { label: string; x: { h: Hero }[] }) => { const who = [...new Set(x.map((y) => y.h))]; return <View style={{ gap: 7 }}><Fact label={label} value={String(who.length)} />{who.length ? <Wrap>{who.map((h) => <HeroName key={h.id} hero={h} />)}</Wrap> : null}</View>; };
    return (
      <Section title={title} note={t.factsNote(snap.patch.latest)}>
        <Card>
          <Fact label={t.nCtl} value={String(r.ctl.length)} />
          {r.ctl.length ? <Fact label={t.nBlocked} value={t.ofN(r.blocked.length, r.ctl.length)} /> : null}
          <Fact label={t.nDmg} value={`${r.magical} / ${r.physical} / ${r.pure}`} />
          <Who label={t.nInv} x={r.inv} />
          <Who label={t.nEva} x={r.eva} />
        </Card>
      </Section>
    );
  };
  const reply = foes.length ? answers(team(foes)) : [];
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 24, paddingBottom: 32 }}>
      <View style={{ gap: 14 }}>
        <View style={{ gap: 2 }}>
          <View style={s.between}>
            <Head size={36}>{t.draftTitle}</Head>
            {taken.length ? <Pressable accessibilityRole="button" onPress={() => setDraft({ foes: [], mates: [] })} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}><Tx bold color={c.hot}>{t.reset}</Tx></Pressable> : null}
          </View>
          <Tx size={14} color={c.dim}>{t.draftNote}</Tx>
        </View>
        <Slots kind="foes" /><Slots kind="mates" />
        {lists[side].length < LIMIT[side] ? (
          <View style={{ gap: 8 }}>
            <SearchBox id="draft-search" value={q} onChange={setQ} placeholder={t.addTo(name(side))} />
            {q ? find(q).filter((h) => !taken.includes(h.id)).slice(0, 5).map((h) => (
              <Pressable key={h.id} accessibilityRole="button" onPress={() => add(h.id)} style={({ pressed }) => [s.line, { minHeight: 56 }, pressed && { opacity: 0.6 }]}>
                <Portrait hero={h} w={64} /><Tx bold style={{ flex: 1 }}>{h.name}</Tx><Tx bold color={c.hot}>{t.add}</Tx>
              </Pressable>
            )) : null}
          </View>
        ) : null}
        <View style={{ gap: 6 }}><Tx size={14} bold color={c.dim}>{t.yourPos}</Tx><Row>{[0, 1, 2, 3, 4, 5].map((p) => <PosChip key={p} p={p} on={pos === p} onPress={() => setDraft({ pos: p })} />)}</Row></View>
      </View>
      {!taken.length ? <NoData title={t.draftStart} /> : !full.length ? <NoData title={t.draftNone} /> : (
        <>
          <Section title={t.bestPicks} note={`${t.cross(full[0].known, full[0].asked)}. ${t.draftHow}`}><Card style={{ gap: 2, paddingVertical: 8 }}>{full.slice(0, 8).map((r) => <Pick key={r.id} r={r} />)}</Card></Section>
          {full.length > 16 ? <Section title={t.worstPicks}><Card style={{ gap: 2, paddingVertical: 8 }}>{full.slice(-4).reverse().map((r) => <Pick key={r.id} r={r} />)}</Card></Section> : null}
        </>
      )}
      {foes.length ? <Read title={t.readFoe} ids={foes} /> : null}
      {reply.length ? (
        <Section title={t.answersTitle}>
          {reply.map((g) => (
            <Card key={g.purpose} style={{ gap: 6 }}>
              <View style={{ gap: 8 }}>{purposes[g.purpose].map((k) => <ItemName key={k} k={k} w={44} size={16} bold sub={lang === 'es' && items[k].en !== items[k].es ? items[k].en : undefined} />)}</View>
              <Tx size={14}>{t.does[g.purpose]}</Tx>
              <Tx size={13} color={c.dim}>{t.because}</Tx>
              <View style={{ gap: 6 }}>{g.why.slice(0, 5).map((w) => <Cause key={`${w.h.id}${w.a.key}`} {...w} />)}{g.why.length > 5 ? <Tx size={13} color={c.dim}>{`+${g.why.length - 5}`}</Tx> : null}</View>
            </Card>
          ))}
        </Section>
      ) : null}
      {mates.length ? <Read title={t.readMates} ids={mates} /> : null}
    </ScrollView>
  );
}
