import { type ReactNode } from 'react';
import { View } from 'react-native';
import { HeroName, ItemArt, ItemName, Portrait, Skill, Talent } from '../art';
import { useWhen } from '../hero/Situational';
import { BIG } from '../config';
import { heroById, items, useStore } from '../store';
import type { Strings } from '../i18n';
import { SURE, type Key, type Ten, type Tip, type Weak, type Why } from '../ten';
import type { Hero, Source } from '../types';
import { Cols } from '../wide';
import { c, Card, clock, day, dec, Head, NoData, num, pct, s, Section, Tx } from '../ui';

const code = (at: string) => [...at].join('-');
/** Their number next to the normal one, and the pro one when there is one. */
function Three({ mine, normal, pro, bad }: { mine: string; normal: string; pro?: string; bad?: boolean }) {
  const { t } = useStore(), Box = ({ label, x, color, size = 26 }: { label: string; x: string; color?: string; size?: number }) => <View style={{ flex: 1, gap: 2 }}><Tx size={13} color={c.dim}>{label}</Tx><Head size={size} accessibilityRole="none" color={color}>{x}</Head></View>;
  return <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}><Box label={t.ten.you} x={mine} color={bad ? c.bad : undefined} size={38} /><Box label={t.ten.normal} x={normal} />{pro ? <Box label={t.ten.pro} x={pro} /> : null}</View>;
}
/** What to improve, or what goes well, in a few words. */
export function titleOf(x: Tip, t: Strings): string {
  const w = t.ten;
  switch (x.k) { case 'dead': return w.dead(w.phase[x.ph]); case 'bkb': return w.bkb; case 'lh': return w.lh(t.posName[x.pos]); case 'gpm': return w.gpm(t.posName[x.pos]); case 'late': return x.z > 0 ? w.late : w.early; case 'fit': return w.fit; case 'order': return w.order(heroById.get(x.o.g.h)!.name); case 'wards': return w.wards(t.posName[x.pos]); }
}
function TipCard({ x, d, n }: { x: Tip; d: Ten; n?: number }) {
  const { t, lang } = useStore(), w = t.ten, one = (v: number) => dec(v, lang), pos = (p: number) => t.posName[p], pro = (p: number) => d.rows.find((r) => r.pos === p)?.pro;
  const title = titleOf(x, t), [body, goal]: [ReactNode, string | null] = (() => {
    switch (x.k) {
      case 'dead': return [<Three key="n" mine={one(x.mine)} normal={one(x.norm)} bad={x.z >= SURE} />, w.deadGoal(one(Math.floor(x.norm * 2) / 2))];
      case 'bkb': return [<View key="n" style={{ gap: 6 }}><Three mine={pct(x.no / x.had, lang, 0)} normal={pct(x.norm / 100, lang, 0)} bad={x.z >= SURE} /><Tx size={14} color={c.dim}>{w.phaseBkb(x.no, x.had)}</Tx></View>, w.bkbGoal(pct(x.norm / 100, lang, 0))];
      case 'lh': case 'gpm': { const p = pro(x.pos); return [<View key="n" style={{ gap: 6 }}><Three mine={num(x.mine, lang)} normal={num(x.norm, lang)} pro={p && num((x.k === 'lh' ? p.lh10 : p.gpm)[1], lang)} bad={x.z >= SURE} />{x.z > 0 ? <Tx size={14} color={c.dim}>{w.below(x.low, x.n)}</Tx> : null}</View>, x.k === 'lh' ? w.lhGoal(num(x.norm, lang)) : w.gpmGoal(num(x.norm, lang))]; }
      case 'late': return x.z > 0 ? [<Tx key="n">{w.lateBy(clock(x.by), x.rows.length, x.n)}</Tx>, w.lateGoal] : [<Tx key="n" color={c.dim}>{w.lateBy(clock(x.by), x.rows.length, x.n)}</Tx>, null];
      case 'fit': return [<View key="n" style={{ gap: 8 }}><Tx>{w.fitBy(x.rows.length, x.n)}</Tx>{x.rows.slice(0, 3).map((f, i) => <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Portrait hero={heroById.get(f.g.h)!} w={44} /><ItemName k={f.id} /></View>)}</View>, w.fitGoal];
      case 'order': { const o = x.o; return [<Tx key="n">{w.orderBy(code(o.at), o.k ? pct(o.k / o.n, lang, 0) : w.rare.toLowerCase(), code(o.top), pct(o.topK / o.n, lang, 0))}</Tx>, w.orderGoal(code(o.top))]; }
      case 'wards': return [<Three key="n" mine={one(x.mine)} normal={one(x.norm)} bad={x.z >= SURE} />, w.wardsGoal(one(x.norm))];
    }
  })();
  return (
    <Card testID={n ? 'tip' : 'good'} style={{ gap: 10, borderLeftWidth: 4, borderLeftColor: n ? c.hot : c.good }}>
      <Tx bold size={18}>{n ? `${n}. ${title}` : title}</Tx>{body}
      {n && goal ? <Tx><Tx bold color={c.hot}>{`${w.goal}: `}</Tx>{goal}</Tx> : null}
      {n ? <Tx size={13} color={c.dim}>{x.z >= SURE ? w.sure : w.maybe}</Tx> : null}
    </Card>
  );
}
const Line = ({ hero, children }: { hero: Hero; children: ReactNode }) => <View style={[s.line, { alignItems: 'flex-start' }]}><Portrait hero={hero} w={56} /><View style={{ flex: 1, gap: 3 }}>{children}</View></View>;
function KeyRow({ x, medal }: { x: Key; medal: string }) {
  const { t, lang } = useStore(), w = t.ten, hero = heroById.get(x.g.h)!, pos = t.posName[x.g.pos], u = x.usual, [at, low, high] = [x.at, u?.[0] ?? x.at, u?.[2] ?? x.at].map((v) => Math.round(v / 60));
  return (
    <Line hero={hero}>
      <View style={s.between}><View style={{ flex: 1 }}><ItemName k={x.id} bold /></View><Head size={24} accessibilityRole="none" color={x.by === 'any' ? c.ink : at > high ? c.bad : at < low ? c.good : c.ink}>{w.at(clock(x.at))}</Head></View>
      <Tx testID={`key-${x.by}`} size={13} bold color={x.by === 'any' ? c.all : c.dim}>{w.keyBy[x.by](hero.name, pos, medal)}</Tx>
      {u ? <Tx size={13} color={c.dim}>{w.usual(clock(u[1]), clock(u[0]), clock(u[2]), num(x.n, lang))}</Tx> : null}
      {x.guide || x.pro ? <Tx testID="key-guide" size={13} color={c.dim}>{w.keyGuide(hero.name, x.guide ? clock(x.guide[0]) : null, x.guide ? num(x.guide[1], lang) : '', x.pro ? clock(x.pro) : null)}</Tx> : null}
    </Line>
  );
}
/** Theirs over the normal one, on a scale where the most normal stretch fills half: a small gap looks small. Colour only when the gap is clear. */
const Pair = ({ mine, normal, top, z }: { mine: number; normal: number; top: number; z: number }) => (
  <View style={{ gap: 4 }}>{[[mine, z >= SURE ? c.bad : z <= -SURE ? c.good : c.ink], [normal, c.dim]].map(([v, color], i) => <View key={i} style={{ height: 8, borderRadius: 4, backgroundColor: c.raised }}><View testID={i ? 'bar-normal' : 'bar-mine'} style={{ height: 8, borderRadius: 4, width: `${(100 * Number(v)) / top}%`, backgroundColor: String(color) }} /></View>)}</View>
);
/** Black King Bar at each death, and what nobody can know about the teleport scroll. */
function Bar({ x, total, medal }: { x: Why; total: number; medal: string }) {
  const { t, lang } = useStore(), w = t.ten, a = x.all;
  return (
    <View testID="bkb" style={{ gap: 6, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><ItemArt k="black_king_bar" w={34} /><Tx bold style={{ flex: 1 }}>{w.bkb}</Tx></View>
      {a.had ? <><Three mine={pct(a.no / a.had, lang, 0)} normal={x.norm ? pct(x.norm.p / 100, lang, 0) : '?'} /><Tx>{w.bkbAll(a.had, a.no, a.used)}</Tx><Tx size={13} color={c.dim}>{`${x.norm ? w.bkbNorm(medal, num(x.norm.n, lang)) : w.bkbNo} ${w.bkbHow}`}</Tx></> : <Tx>{w.bkbNone}</Tx>}
      <Tx testID="no-tp" size={13} color={c.dim}>{w.noTp}</Tx>
      {x.n < total ? <Tx size={13} color={c.dim}>{w.whyN(x.n, total)}</Tx> : null}
    </View>
  );
}
function Weakest({ x }: { x: Weak }) {
  const { t, lang } = useStore(), w = t.ten, name = (h: number) => heroById.get(h)!.name, one = (v: number) => dec(v, lang);
  return (
    <Card testID="weak" style={{ gap: 8 }}>
      <Line hero={heroById.get(x.h)!}><Tx bold size={18}>{name(x.h)}</Tx><Head size={30} accessibilityRole="none" color={c.bad}>{w.weakWon(x.won, x.n)}</Head></Line>
      <Tx>{w.weakGpm(num(x.gpm[0], lang), x.gpm[1] === null ? null : num(x.gpm[1], lang), x.pos ? t.posName[x.pos] : '')}</Tx><Tx>{w.weakDead(one(x.dead[0]), one(x.dead[1]))}</Tx>
      {x.same.length ? <Tx>{w.weakSame(x.same.map(name).join(', '))}</Tx> : null}{x.next ? <Tx>{w.weakNext(name(x.next.h), x.next.won, x.next.n)}</Tx> : null}
      <Tx size={13} color={c.dim}>{w.weakFew(x.n)}</Tx>
    </Card>
  );
}
export default function TenView({ d, medal }: { d: Ten; /** 1 to 8. */ medal: number }) {
  const { t, lang, snap } = useStore(), w = t.ten, one = (v: number) => dec(v, lang), when = useWhen(), g = d.games, ranked = d.rows.filter((r) => r.norm), name = w.medals[medal] ?? '', read: Source | undefined = medal === 8 ? snap.sources.parsed : snap.sources.normal, none = medal ? w.noMedal(name) : w.unranked, high = Math.max(...d.dead.mine, 2 * Math.max(...(d.dead.norm ?? [0]))), list = (ids: number[]) => [...new Set(ids)].map((id) => heroById.get(id)!.name).join(', ');
  const heroesOf = (l: { g: { h: number } }[]) => [...new Set(l.map((x) => x.g.h))], noKey = g.filter((x) => !x.buy.some(([k]) => items[k]?.c >= BIG && items[k].k !== 'c')).map((x) => x.h), orders = heroesOf(d.orders).map((h) => d.orders.filter((o) => o.g.h === h));
  return (
    <Cols gap={28}>
      <View style={{ gap: 8 }}>
        <Tx color={c.dim}>{w.sub}</Tx>
        <Head size={34}>{w.record(d.won, g.length - d.won)}</Head>
        <Tx>{w.span(g.length, day(g[g.length - 1].t, lang), day(g[0].t, lang))}</Tx>
        <View testID="trend" style={{ borderLeftWidth: 4, borderLeftColor: c.all, paddingLeft: 12, paddingVertical: 2 }}><Tx bold>{w.trend}</Tx></View>
        <Tx testID="against-whom" size={14} color={ranked.length ? c.ink : c.bad}>{ranked.length && read ? `${w.againstOwn(snap.patch.latest, name, num(ranked.reduce((a, r) => a + r.norm!.n, 0), lang), day(read.from, lang), day(read.to, lang))} ${w.medal(name)}` : none}</Tx>
        <Tx testID="guide-base" size={14} color={c.dim}>{w.twoBases}</Tx>
      </View>
      <Section title={w.better} note={d.tips.length ? w.betterNote : undefined}>{d.tips.length ? <View style={{ gap: 12 }}>{d.tips.map((x, i) => <TipCard key={i} x={x} d={d} n={i + 1} />)}</View> : <NoData title={w.noTips} />}</Section>
      {d.good ? <Section title={w.good}><TipCard x={d.good} d={d} /></Section> : null}
      {d.weak ? <Section title={w.weak} note={w.weakNote}><Weakest x={d.weak} /></Section> : null}
      <Section title={w.farm} note={w.few}>
        <View style={{ gap: 12 }}>{d.rows.map((r) => (
          <Card key={r.pos} testID="farm-row"><Tx bold>{w.as(t.posName[r.pos], r.n)}</Tx>
            {r.norm ? ([[w.lh10, r.lh10, r.norm.lh10, r.pro?.lh10], [w.gpmShort, r.gpm, r.norm.gpm, r.pro?.gpm]] as const).map(([label, mine, q, pro]) => <View key={label} style={{ gap: 4 }}><Tx size={14} bold color={c.dim}>{label}</Tx><Three mine={num(mine, lang)} normal={num(q[1], lang)} pro={pro && num(pro[1], lang)} bad={mine < q[0]} /><Tx size={13} color={c.dim}>{`${w.range(num(q[0], lang), num(q[2], lang))}.`}</Tx></View>) : <NoData title={none} />}
            {r.norm ? <Tx size={13} color={c.dim}>{w.sample(num(r.norm.n, lang), name)}</Tx> : null}
          </Card>
        ))}</View>
      </Section>
      <Section title={w.deaths} note={w.deathsNote}>
        <Card testID="deaths">
          {w.phaseShort.map((label, i) => <View key={label} style={{ gap: 6 }}><View style={s.between}><Tx bold style={{ flex: 1 }}>{label}</Tx><Tx><Tx bold>{`${w.you} ${one(d.dead.mine[i])}`}</Tx>{d.dead.norm ? <Tx color={c.dim}>{`   ${w.normal} ${one(d.dead.norm[i])}`}</Tx> : null}</Tx></View>{d.dead.norm ? <Pair mine={d.dead.mine[i]} normal={d.dead.norm[i]} top={high} z={d.dead.z[i]} /> : null}{d.why?.ph[i].n ? <Tx testID={`why-${i}`} size={14} color={c.dim}>{w.phaseWhy(d.why.ph[i].n, d.why.ph[i].out)}{d.why.ph[i].had ? <Tx size={14} color={d.why.ph[i].no ? c.bad : c.dim}>{` ${w.phaseBkb(d.why.ph[i].no, d.why.ph[i].had)}`}</Tx> : null}</Tx> : null}</View>)}
          {d.dead.won !== null && d.dead.lost !== null ? <Tx>{w.wonLost(one(d.dead.won), one(d.dead.lost))}</Tx> : null}
          {d.dead.pro !== null ? <Tx size={13} color={c.dim}>{w.proDead(one(d.dead.pro))}</Tx> : null}
          {d.why ? <Bar x={d.why} total={g.length} medal={name} /> : null}
        </Card>
      </Section>
      <Section title={w.key} note={w.keyNote}><Card style={{ gap: 10 }}>{d.keys.map((x) => <KeyRow key={x.g.m} x={x} medal={name} />)}{noKey.length ? <Tx testID="no-key" size={14} color={c.dim}>{w.noKey(list(noKey))}</Tx> : null}{d.keys.length + noKey.length < g.length ? <Tx size={14} color={c.dim}>{w.noKeyData}</Tx> : null}</Card></Section>
      <Section title={w.rival} note={w.rivalNote}>
        {d.fits.length ? <Card style={{ gap: 10 }}>{d.fits.map((x, i) => (
          <Line key={i} hero={heroById.get(x.g.h)!}>
            <View style={s.between}><View style={{ flex: 1 }}><ItemName k={x.id} bold /></View><Tx size={14} bold color={x.had ? c.good : c.bad}>{x.had ? w.bought : w.missed}</Tx></View>
            <Tx size={13} color={c.dim}>{x.w ? w.fitData(when(x.w[0]), num(x.w[2], lang), num(x.w[1], lang), pct(x.w[3], lang, 0)) : w.fitRule(x.why!.length, pct(x.share ?? 0, lang, 0))}</Tx>
          </Line>
        ))}</Card> : <NoData title={w.noFit} />}
      </Section>
      <Section title={w.skills} note={w.skillsNote}>
        {orders.length ? <View style={{ gap: 12 }}>{orders.map((l) => {
          const h = heroById.get(l[0].g.h)!, tal = d.picks.filter((p) => p.g.h === h.id && p.g === l[0].g);
          return (
            <Card key={h.id} style={{ gap: 10 }}><HeroName hero={h} />
              {[...new Set(l.map((o) => o.at))].map((at) => { const o = l.find((x) => x.at === at)!; return <View key={at} style={{ gap: 4 }}><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>{h.ab.slice(0, 3).map((a, i) => <View key={a.key} style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}><Skill a={a} size={32} /><Tx bold>{at[i]}</Tx></View>)}</View><Tx size={14} color={c.dim}>{`${w.share(o.k ? pct(o.k / o.n, lang, 0) : w.rare)}. ${at === o.top ? w.same : w.top(code(o.top), pct(o.topK / o.n, lang, 0))}`}</Tx></View>; })}
              {tal.map((p) => { const x = h.tal.flat().find((y) => y.id === p.id)!; return <View key={p.level} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Talent hero={h} t={x} size={26} /><View style={{ flex: 1 }}><Tx size={14}>{x[lang]}</Tx><Tx size={13} color={c.dim}>{w.tal(p.level, pct(p.k / p.n, lang, 0))}</Tx></View></View>; })}
            </Card>
          );
        })}</View> : <NoData title={w.noSkills} />}
      </Section>
      <Section title={w.vision}>{d.wards.length ? <View style={{ gap: 12 }}>{d.wards.map((r) => <Card key={r.pos}><Tx bold>{w.as(t.posName[r.pos], r.n)}</Tx>{[w.obs, w.sen].map((label, i) => <View key={label} style={{ gap: 4 }}><Tx size={14} bold color={c.dim}>{label}</Tx><Three mine={one(r.mine[i])} normal={one(r.norm[i])} bad={r.few[i]} /></View>)}</Card>)}</View> : <Tx color={c.dim}>{w.visionNo}</Tx>}</Section>
      <Section title={w.games}><Card style={{ gap: 10 }}>{g.map((x) => (
        <Line key={x.m} hero={heroById.get(x.h)!}>
          <View style={s.between}><Tx bold style={{ flex: 1 }}>{`${heroById.get(x.h)!.name}${x.pos ? `, ${t.posName[x.pos]}` : ''}`}</Tx><Tx size={14} bold color={x.won ? c.good : c.bad}>{x.won ? w.won : w.lost}</Tx></View>
          <Tx size={13} color={c.dim}>{`${day(x.t, lang)}. ${w.row(num(x.gpm, lang), x.lh10 === null ? '?' : num(x.lh10, lang), x.dead.length, clock(x.d))}`}</Tx>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>{x.buy.filter(([k]) => items[k]?.c >= 2000).slice(-6).map(([k]) => <ItemArt key={k} k={k} w={34} />)}</View>
        </Line>
      ))}</Card></Section>
    </Cols>
  );
}
