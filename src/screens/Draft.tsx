import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { find, SearchBox, useQuery } from '../heroList';
import { pickPos } from '../pick';
import { against, answers, margin, readTeam, suggest, thin, total, type Suggestion } from '../stats';
import { heroById, items, purposes, useStore } from '../store';
import type { Ability, Hero } from '../types';
import { HeroName, ItemName, Portrait, PosChip, Positions, Skill, Wrap } from '../art';
import { c, Card, Chip, Fact, Head, NoData, num, pct, pts, Row, s, Section, Tx } from '../ui';
import { Stamp } from '../Stamp';
import { Cols, useWide } from '../wide';

type Side = 'foes' | 'mates';
const LIMIT = { foes: 5, mates: 4 };
/** The enemy skill that makes an item worth it. */
const Cause = ({ h, a }: { h: Hero; a: Ability }) => { const { lang } = useStore(); return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}><Portrait hero={h} w={40} r={5} /><Skill a={a} size={24} /><Tx size={14} color={c.dim} style={{ flex: 1 }}>{`${a[lang]} (${h.name})`}</Tx></View>; };
export default function Draft({ open }: { open: (id: number) => void }) {
  const { snap, t, lang, foes, mates, pos, fav, setDraft } = useStore(), [only, setOnly] = useState(false), [more, setMore] = useState(0), [side, setSide] = useState<Side>('foes'), [q, setQ] = useQuery();
  const wide = useWide(), lists = { foes, mates }, taken = [...foes, ...mates];
  const rows = useMemo(() => suggest(snap, foes, mates, pos, (id) => pickPos(snap, id)?.v ?? null), [snap, foes, mates, pos]);
  const name = (x: Side) => (x === 'foes' ? t.enemies : t.mates);
  const add = (id: number) => { setDraft({ [side]: [...lists[side], id] }); setQ(''); };
  const team = (ids: number[]) => ids.map((id) => heroById.get(id)).filter(Boolean) as Hero[];
  const whole = rows.length ? rows.filter((r) => r.known === rows[0].known) : [], pool = only && fav.length > 0, seen = pool ? whole.filter((r) => fav.includes(r.id)) : whole, full = seen.filter((r) => !thin(r)), few = seen.filter(thin);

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
        {kind === 'mates' ? <View testID="you" accessible accessibilityLabel={t.me.fifth} style={{ width: 56, height: 56, borderRadius: 14, backgroundColor: c.raised, borderWidth: 1.5, borderColor: c.hot, alignItems: 'center', justifyContent: 'center' }}><Tx bold color={c.hot}>{t.me.you}</Tx></View> : null}
      </View>
      {kind === 'mates' ? <Tx size={14} color={c.dim}>{t.me.fifth}</Tx> : null}
    </View>
  );
  /** One pairing: whose game it is, how often the suggestion wins it, and out of how many. */
  const Cross = ({ p }: { p: Suggestion['parts'][number] }) => {
    const x = heroById.get(p.id)!, tone = !p.e || !p.e.solid ? c.dim : p.e.lift > 0 ? c.good : c.bad;
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 30 }}>
        <Portrait hero={x} w={40} r={5} /><Tx size={14} numberOfLines={1} style={{ flex: 1 }}>{`${p.kind === 'vs' ? t.me.foe : t.me.withAlly} ${x.name}`}</Tx>
        {p.e ? <><Tx size={14} bold color={tone}>{pct(p.e.wr, lang)}</Tx><Tx size={13} color={c.dim}>{`${num(p.e.n, lang)} ${t.games}`}</Tx></> : <Tx size={13} color={c.dim}>{t.noData}</Tx>}
      </View>
    );
  };
  const Pick = ({ r }: { r: Suggestion }) => {
    const h = heroById.get(r.id)!, on = more === r.id, vs = foes.length ? against(snap, r.id, foes) : null, role = pickPos(snap, r.id), all = total(snap.heroes[r.id].br);
    return (
      <View testID="pick" style={{ paddingVertical: 10, gap: 6 }}>
        <Pressable accessibilityRole="button" onPress={() => open(r.id)} style={({ pressed }) => [s.line, { alignItems: 'flex-start' }, pressed && { opacity: 0.6 }]}>
          <Portrait hero={h} w={76} />
          <View style={{ flex: 1, gap: 2 }}>
            <Tx bold size={17} numberOfLines={1}>{h.name}{fav.includes(r.id) ? <Tx color={c.hot}> {'\u2605'}</Tx> : null}</Tx>
            {role ? <Positions list={role.v.map((x) => x.pos)} /> : <Tx size={13} color={c.dim}>{t.me.noRole}</Tx>}
            {role?.side === 'pro' ? <Tx size={13} color={c.dim}>{t.posPro}</Tx> : null}
          </View>
          <View style={{ alignItems: 'flex-end' }}><Head size={26} color={r.score > 0 ? c.good : c.bad}>{pts(r.score, lang)}</Head><Tx size={13} color={c.dim}>{t.points}</Tx></View>
        </Pressable>
        {vs ? <View><Tx size={15} bold>{t.me.wins(pct(vs.wr, lang))}</Tx><Tx size={13} color={c.dim}>{`${t.me.winsN(num(vs.n, lang), vs.known, foes.length)}. ${t.me.margin(pts(margin(vs.n), lang).slice(1))}`}</Tx></View> : null}
        {thin(r) ? <Tx testID="thin" size={13} bold color={c.hot}>{t.me.thin}</Tx> : null}
        <Tx size={13} color={c.dim}>{t.me.usual(pct(all[1] / all[0], lang), num(all[0], lang))}</Tx>
        {on ? <View style={{ gap: 3 }}>{r.parts.map((p) => <Cross key={p.kind + p.id} p={p} />)}</View> : null}
        <Pressable accessibilityRole="button" aria-expanded={on} onPress={() => setMore(on ? 0 : r.id)} style={{ minHeight: 40, justifyContent: 'center' }}><Tx size={14} bold color={c.hot}>{on ? t.me.less : t.me.detail}</Tx></Pressable>
      </View>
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
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={wide ? { padding: 28, paddingBottom: 48 } : { padding: 16, paddingBottom: 32 }}><Cols>
      <View style={{ gap: 14 }}>
        <View style={{ gap: 2 }}>
          <View style={s.between}>
            <Head size={36}>{t.me.whatPick}</Head>
            {taken.length ? <Pressable accessibilityRole="button" onPress={() => setDraft({ foes: [], mates: [] })} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}><Tx bold color={c.hot}>{t.reset}</Tx></Pressable> : null}
          </View>
          <Tx size={14} color={c.dim}>{t.me.whatPickNote}</Tx>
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
        {fav.length && taken.length ? <View style={{ flexDirection: 'row' }}><Chip label={`\u2605 ${t.me.mineOnly}`} on={only} onPress={() => setOnly(!only)} /></View> : null}
      </View>
      {!taken.length ? <NoData title={t.draftStart} /> : !seen.length ? <NoData title={pool ? t.me.mineNone : t.draftNone} /> : (
        <>
          {full.length ? <Section title={t.bestPicks} note={`${t.draftNote.split('. ')[1]} ${t.draftHow}${foes.length ? ` ${t.me.teamNote}` : ''}`} stamp={<Stamp />}><Card style={{ gap: 0, paddingVertical: 6 }}>{full.slice(0, 8).map((r) => <Pick key={r.id} r={r} />)}</Card></Section> : null}
          {few.length ? <Section title={t.me.thinTitle} note={t.me.thinNote} stamp={<Stamp />}><Card testID="thin-list" style={{ gap: 0, paddingVertical: 6 }}>{few.slice(0, full.length ? 3 : 8).map((r) => <Pick key={r.id} r={r} />)}</Card></Section> : null}
          {full.length > 16 ? <Section title={t.worstPicks} stamp={<Stamp />}><Card style={{ gap: 0, paddingVertical: 6 }}>{full.slice(-4).reverse().map((r) => <Pick key={r.id} r={r} />)}</Card></Section> : null}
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
    </Cols></ScrollView>
  );
}
