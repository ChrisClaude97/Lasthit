import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ItemArt, Portrait, PosChip, Skill } from '../art';
import { MIN } from '../config';
import { goldOff, goldRows, laneIs } from '../stats';
import { useBigSum } from '../bigSum';
import { Button } from '../creators/parts';
import { goods, moreVs } from '../build';
import { RoleOf, SideOf, useHero } from '../hero/shared';
import { Lap } from '../map/Lap';
import { mainRole, opens, power, rolesIn, variantsOf } from '../pick';
import { heroById, items, purposes, useStore } from '../store';
import { mmss, useMatch, useNow } from '../timer';
import type { Hero, When } from '../types';
import { Bar, c, Card, chosen, clock, dec, Fact, gap, Head, NoData, num, pct, s, Section, Tx } from '../ui';
import { TONE } from './Game';
import { route, useful } from './live';

/** The two parts that need to know who the person plays. */
export function PanelHero({ show, toDraft }: { show: 'lane' | 'farm'; toDraft: () => void }) {
  const { t, me, snap, pos } = useStore(), hero = me ? heroById.get(me) : undefined;
  if (!hero) return <Card style={{ gap: 12 }}><Tx>{t.pn.needMe}</Tx><Button label={t.pn.toMe} onPress={toDraft} /></Card>;
  // The chosen position if the hero is really played there, or the one it is played in most: the page says which one and why.
  const side = opens(snap, hero.id), role = rolesIn(snap, hero.id, side).some((r) => r.pos === pos) ? pos : mainRole(snap, hero.id, side);
  return <SideOf.Provider value={side}><RoleOf.Provider value={role}><View key={role} style={{ gap: 22 }}>{show === 'lane' ? <Lane hero={hero} /> : <Farm hero={hero} />}</View></RoleOf.Provider></SideOf.Provider>;
}
export const Me = ({ hero, note }: { hero: Hero; note: string }) => <View style={[s.line, { minHeight: 48 }]}><Portrait hero={hero} w={78} /><View style={{ flex: 1 }}><Head h={2} size={24}>{hero.name}</Head><Tx size={13} color={c.dim}>{note}</Tx></View></View>;
/** Which position the numbers are from and why that one, so nobody reads somebody else's lane by mistake. */
export function Places({ hero, role }: { hero: Hero; role: number }) {
  const { t, pos, snap, setDraft } = useStore(), w = t.tc.panel, list = rolesIn(snap, hero.id, opens(snap, hero.id)); if (!role) return null;
  return <View testID="seat" style={{ gap: 6 }}><Tx size={14} bold={pos !== role}>{pos === role ? w.seatMine(t.posName[pos]) : pos ? w.seatNot(t.posName[role], t.posName[pos], hero.name) : w.seat(t.posName[role], hero.name)}</Tx>{list.length > 1 ? <><Tx size={13} color={c.dim}>{w.tapSeat}</Tx><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map((r) => <PosChip key={r.pos} p={r.pos} on={r.pos === role} onPress={() => setDraft({ pos: r.pos })} />)}</View></> : null}</View>;
}

/** At the start of a match the position is only a guess from the team: Magnus mid was read as offlane and the items came from there (owner, Dec 31 2026). The screen does not say the lane, so the panel asks once, loud, until they tap their real position or say it is right. It goes away by minute 5 either way. */
export function SeatReminder() {
  const { t, me, foes, pos, snap, setDraft } = useStore(), { match } = useMatch(), hero = me ? heroById.get(me) : undefined;
  const sig = `${me}|${[...foes].sort().join()}`;
  const [done, setDone] = useState('');
  const early = useNow(match, (now) => !match || now < 300);
  if (!hero || !foes.length || done === sig || !early) return null;
  const side = opens(snap, hero.id), list = rolesIn(snap, hero.id, side), role = list.some((r) => r.pos === pos) ? pos : mainRole(snap, hero.id, side);
  if (!role || list.length < 2) return null;
  const w = t.tc.panel;
  return (
    <Card testID="seat-reminder" style={{ gap: 10, borderWidth: 2, borderColor: c.warn }}>
      <Tx bold size={16} color={c.warn}>{w.seatAsk(hero.name, t.posName[role])}</Tx>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{list.map((r) => <PosChip key={r.pos} p={r.pos} on={r.pos === role} onPress={() => { setDraft({ pos: r.pos }); setDone(sig); }} />)}</View>
      <Button tone="plain" label={w.seatOk} onPress={() => setDone(sig)} />
    </Card>
  );
}

function Better({ title, list, role }: { title: string; list: ReturnType<typeof moreVs>; role: number }) {
  const { t, lang } = useStore(); if (!list.length) return null;
  return (
    <View style={{ gap: 12 }}>
      <Tx bold color={c.dim}>{title}</Tx>
      {list.slice(0, 4).map(({ x, p }) => <View key={x.k} testID="answer" style={s.between}><ItemArt k={x.k} w={52} /><View style={{ flex: 1, gap: 2 }}><Tx bold>{items[x.k][lang]}</Tx><Tx size={13} color={c.dim}>{`${t.ro.build.now(heroById.get(p.foe as number)!.name, pct(p.took / p.n, lang, 0), pct(p.was, lang, 0), num(p.n, lang))}${p.by === 'role' ? t.ro.build.by.role(t.posName[role]) : t.ro.build.by[p.by]}`}</Tx></View><View style={{ alignItems: 'flex-end' }}><Tx size={13} color={c.dim}>{t.pn.minute}</Tx><Head size={28}>{clock(x.at)}</Head></View></View>)}
    </View>
  );
}
function Lane({ hero }: { hero: Hero }) {
  const { b, side, t, lang, snap, foes, rival = [], role, setDraft, sample, few, who, iname, aname } = useHero(hero), p = t.pn, row = b.lane, team = foes.map((id) => heroById.get(id)).filter((h) => !!h), mine = rival.filter((id) => foes.includes(id));
  const v = variantsOf(snap, hero.id, side, role), plan = useMemo(() => goods(snap, hero.id, side, role, team, items, purposes), [snap, hero, side, role, foes]), all = useMemo(() => ({ lane: moreVs(plan, mine), rest: moreVs(plan, foes.filter((x) => !mine.includes(x))), use: useful(team, b.now, items, purposes) }), [plan, foes, rival, b]), rest = all.rest.filter((x) => !all.lane.some((y) => y.x.k === x.x.k));
  const vs = b.foes, big = b.now?.big?.[String(role)], key = big && big.n >= MIN.proGames ? big.l.slice(0, 2).filter((x) => items[x[0]]) : [];
  const hits = (w?: When[]) => (w ?? []).filter((x) => typeof x[0] === 'number' && mine.includes(x[0]) && power(x) > 0), skill = v ? [...v.first.l.flatMap((x) => hits(x.vs).map((w) => ({ id: x.id, at: '', w }))), ...v.order.l.flatMap((x) => hits(x.vs).map((w) => ({ id: 0, at: x.at, w })))].sort((a, z) => power(z.w) - power(a.w)).slice(0, 3) : [];
  return (
    <>
      <View style={{ gap: 10 }}><Me hero={hero} note={row ? sample(row.n) : few(MIN.lane)} /><Places hero={hero} role={role} /></View>
      <Section title={p.rival} note={team.length ? p.rivalNote : p.noRival}>
        {team.length ? <View style={{ flexDirection: 'row', gap: 6 }}>{team.map((h) => { const on = mine.includes(h.id); return <Pressable key={h.id} testID={`rival-${h.key}`} accessibilityRole="button" accessibilityLabel={h.name} {...chosen(on)} onPress={() => setDraft({ rival: on ? mine.filter((x) => x !== h.id) : [...mine, h.id].slice(-2) })} style={{ flex: 1, maxWidth: 70, borderRadius: 13, borderWidth: 3, borderColor: on ? c.hot : 'transparent', overflow: 'hidden', alignItems: 'center', opacity: mine.length && !on ? 0.55 : 1 }}><Portrait hero={h} w={62} square r={9} /></Pressable>; })}</View> : null}
        {row ? mine.map((id) => {
          const h = heroById.get(id)!, x = vs.find((y) => y.id === id); if (!x) return <NoData key={id} title={p.laneFew(h.name, MIN.laneVs)} />;
          return <Card key={id} testID="lane-vs"><View style={s.between}><Portrait hero={h} w={64} /><View style={{ flex: 1 }}><Tx bold>{p.against(h.name)}</Tx><Tx size={14}>{p.laneWon(pct(x.won, lang, 0))}</Tx><Tx size={13} color={c.dim}>{t.sample(num(x.n, lang))}</Tx></View><View style={{ alignItems: 'flex-end' }}><Head size={28} color={{ good: c.good, bad: c.bad, even: c.dim, maybe: c.dim }[laneIs(x.gold, x.n, role)]}>{gap(x.gold, lang)}</Head><Tx size={13} color={c.dim}>{`±${num(goldOff(x.n, role), lang)}`}</Tx><Tx size={13} color={c.dim}>{p.goldAt10}</Tx></View></View></Card>;
        }) : null}
      </Section>
      {team.length ? (
        <Section title={p.items}>
          {!plan ? <NoData title={t.noData} why={few(MIN.item)} /> : all.lane.length || rest.length ? <Card style={{ gap: 18 }}><Better title={p.itemsLane} list={all.lane} role={role} /><Better title={mine.length ? p.itemsRest : p.against(p.sides.foes.toLowerCase())} list={rest} role={role} /><Tx size={13} color={c.dim}>{sample(plan.n)}</Tx></Card> : <NoData title={p.itemsNone(MIN.against)} />}
        </Section>
      ) : null}
      {skill.length ? <Section title={p.order}><Card style={{ gap: 12 }}>{skill.map((x, i) => { const a = hero.ab.find((y) => y.id === x.id); return <View key={i} testID="lane-skill" style={s.between}>{x.at ? <View style={{ flexDirection: 'row', gap: 8 }}>{hero.ab.slice(0, 3).map((y, j) => <View key={y.key} style={{ alignItems: 'center' }}><Skill a={y} size={30} /><Tx bold>{x.at[j]}</Tx></View>)}</View> : a ? <Skill a={a} size={44} /> : null}<View style={{ flex: 1, gap: 2 }}><Tx bold>{x.at ? t.va.nine : t.va.start(aname(x.id) ?? t.stats)}</Tx><Tx size={13} color={c.dim}>{`${p.against(heroById.get(x.w[0] as number)!.name)}. ${t.va.of(num(x.w[2], lang), num(x.w[1], lang))}`}</Tx></View><View style={{ alignItems: 'flex-end' }}><Head size={24}>{pct(x.w[2] / x.w[1], lang, 0)}</Head><Tx size={13} color={c.dim}>{t.va.usual(pct(x.w[3], lang, 0))}</Tx></View></View>; })}</Card></Section> : null}
      {all.use.length ? (
        <Section title={p.useful} note={p.usefulNote}>
          <Card style={{ gap: 18 }}>{all.use.map((g) => <View key={g.purpose} testID="useful" style={{ gap: 8 }}><View style={{ gap: 2 }}><Tx bold>{t.does[g.purpose]}</Tx><Tx size={13} color={c.dim}>{t.au.reply.why[g.purpose]}</Tx></View><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{g.why.slice(0, 6).map((w) => <View key={`${w.h.id}${w.a.id}`} accessible accessibilityLabel={`${w.a[lang]} (${w.h.name})`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><Portrait hero={w.h} w={36} r={5} /><Skill a={w.a} size={26} /></View>)}</View>{g.rows.map((x) => <View key={x.k} style={s.between}><ItemArt k={x.k} w={46} /><View style={{ flex: 1 }}><Tx bold size={15}>{iname(x.k)}</Tx>{g.purpose === 'reflect' ? <Tx size={13}>{t.au.reply.each[x.k]}</Tx> : null}<Tx size={13} color={c.dim}>{p.share(pct(x.share, lang, 0), num(x.n, lang))}</Tx></View><View style={{ alignItems: 'flex-end' }}><Tx size={13} color={c.dim}>{p.minute}</Tx><Head size={26}>{clock(x.at)}</Head></View></View>)}</View>)}<Tx size={13} color={c.dim}>{sample(b.plan!.n)}</Tx></Card>
        </Section>
      ) : null}
      <Key rows={key} of={big?.n ?? 0} all={b.n} who={who} iname={iname} />
      {row ? <Section title={p.normal}><Card><Fact label={t.lhAt(5)} value={num(row.lh[0], lang)} /><Fact label={t.lhAt(10)} value={num(row.lh[1], lang)} /><Fact label={t.dnAt} value={num(row.dn[1], lang)} /><Fact label={t.goldAt} value={num(row.gold10, lang)} /><Tx size={13} color={c.dim}>{sample(row.n)}</Tx></Card></Section> : null}
    </>
  );
}
function Key({ rows, of, all, who, iname, route: way = [] }: { /** The items of the route on the same page, to say why the same one has another minute. */ route?: { k: string; at: number }[]; rows: [string, number, number, number, number][]; /** Games with a first big item, and all of the role. */ of: number; all: number; who: string; iname: (k: string) => string }) {
  const { t, lang } = useStore(), bigSum = useBigSum(); if (!rows.length) return null;
  const other = rows.flatMap(([k, , , mid]) => { const x = way.find((y) => y.k === k); return x && mmss(x.at) !== mmss(mid) ? [t.pn.keyVs(iname(k), mmss(x.at), mmss(mid))] : []; });
  return <Section title={t.pn.key} note={t.pn.keyWhat}><Card testID="key-item" style={{ gap: 12 }}>{rows.map(([k, m, a, mid, z]) => <View key={k} style={s.between}><ItemArt k={k} w={56} /><View style={{ flex: 1, gap: 2 }}><Tx bold>{iname(k)}</Tx><Tx size={13} color={c.dim}>{`${t.pn.keyAt(mmss(a), mmss(z))}. ${t.of(num(m, lang), num(all, lang))}`}</Tx></View><Head size={30}>{mmss(mid)}</Head></View>)}<Tx testID="key-sum" size={13} color={c.dim}>{bigSum({ k: rows[0][0], n: rows[0][1], of }, all, who)}</Tx>{other.map((x) => <Tx key={x} testID="key-vs" size={13} color={c.dim}>{x}</Tx>)}</Card></Section>;
}
function Farm({ hero }: { hero: Hero }) {
  const { b, who, t, lang, role, sample, few, iname } = useHero(hero), { match } = useMatch(), p = t.pn, f = b.farm, now = useNow(match, (x) => Math.floor(x / 300));
  if (!f) return <><View style={{ gap: 10 }}><Me hero={hero} note={few(MIN.farm)} /><Places hero={hero} role={role} /></View><NoData title={p.farmNone} why={few(MIN.farm)} /></>;
  const legs = route(f, b.now, items), big = b.now?.big?.[String(role)], src = goldRows(f.src);
  return (
    <>
      <View style={{ gap: 10 }}><Me hero={hero} note={p.routeNote(hero.name, t.posName[role])} /><Places hero={hero} role={role} /></View>
      <Section title={p.route}>
        {legs.map((x, i) => { const here = !!match && now === i; return (
          <Card key={x.to} testID={here ? 'leg-now' : 'leg'} style={{ gap: 8, borderWidth: 2, borderColor: here ? c.hot : 'transparent' }}>
            <View style={s.between}><Head size={28} color={here ? c.hot : c.ink} style={{ minWidth: 84 }}>{p.leg(x.from, x.to)}</Head><View style={{ flex: 1 }}>{here ? <Tx size={13} bold color={c.hot}>{p.here}</Tx> : null}<Tx bold>{p.goal(num(x.lh, lang))}</Tx><Tx size={13} color={c.dim}>{p.plus(num(x.more, lang))}</Tx></View>{x.gold === null ? null : <Tx bold>{p.gold(num(x.gold, lang))}</Tx>}</View>
            {x.items.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>{x.items.map((e) => <View key={e.k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><ItemArt k={e.k} w={36} name={iname(e.k)} /><Tx size={14}>{`${iname(e.k)}, ${mmss(e.at)}`}</Tx></View>)}</View> : null}
            {x.map.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 }}>{x.map.map((m) => <View key={m.k} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: TONE[m.k] }} /><Tx size={13} color={c.dim}>{`${p.mapGives[m.k]} ${m.at.map(mmss).join(', ')}`}</Tx></View>)}</View> : null}
          </Card>); })}
        <Tx size={13} color={c.dim}>{`${sample(f.n)} ${p.itemsAll}`}</Tx>
      </Section>
      {role <= 3 ? <Lap /> : null}
      <Key rows={big && big.n >= MIN.proGames ? big.l.slice(0, 2).filter((x) => items[x[0]]) : []} of={big?.n ?? 0} all={b.n} who={who} iname={iname} route={legs.flatMap((x) => x.items)} />
      <Section title={p.source} note={p.camps(num(f.neutrals, lang), dec(f.stacks, lang))}>
        <Card style={{ gap: 12 }}>{src.map(([k, v]) => <View key={k} testID="gold-row" style={{ gap: 5 }}><View style={s.between}><Tx>{k === 'rest' ? t.cs.farm.rest : (t.goldSrc as Record<string, string>)[k] ?? k}</Tx><Tx bold>{pct(v, lang, 0)}</Tx></View><Bar v={v} /></View>)}<Tx size={13} color={c.dim}>{sample(f.n)}</Tx></Card>
        <Tx size={14} color={c.dim}>{p.noPath}</Tx>
      </Section>
    </>
  );
}
