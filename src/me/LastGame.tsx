/** Right after a match: what went well and what went badly in that one game, with the number behind each point. Only the last one is kept. */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { ItemName, Portrait, Skill, Talent } from '../art';
import { heroById, items, useStore } from '../store';
import { c, Card, clock, day, dec, Head, num, pct, s, Section, Tx } from '../ui';
import { Cols, useWide } from '../wide';
import type { Slips } from './general';
import { badly, well, type Judged, type Point } from './match';
import { meText } from './text';

const code = (at: string) => [...at].join('-');
/** What each point says, in one or two short sentences: their number, and what is normal in their medal. */
function useLine(j: Judged, medal: string) {
  const { t, lang } = useStore(), w = meText[lang].one, g = j.g, n = (v: number) => num(Math.round(v), lang), name = (k: string) => items[k][lang];
  const usual = (p: Point, f: (v: number) => string) => (p.usual === undefined ? '' : ` ${p.q ? w.usual(medal, f(p.usual), f(p.q[0]), f(p.q[1])) : w.usual(medal, f(p.usual))}`), few = (v: number) => (Number.isInteger(v) ? n(v) : dec(v, lang));
  return (p: Point): string => {
    switch (p.k) {
      case 'lh0': case 'lh1': case 'lh2': return `${w.lh(n(p.mine!))}${usual(p, n)}`;
      case 'gpm': return `${w.gpm(n(p.mine!))}${usual(p, n)}`;
      case 'dead0': case 'dead1': case 'dead2': return `${w.dead(p.mine!)}${usual(p, few)}`;
      case 'alone': return `${g.dead.length ? w.alone(p.mine!, g.dead.length) : w.aloneNone}${usual(p, few)}`;
      case 'bkb': return p.v === -1 ? `${w.bkbBad(p.mine!, p.n!)}${p.usual === undefined ? '' : ` ${w.bkbUsual(medal, pct(p.usual / 100, lang, 0))}`}` : w.bkbGood(clock(g.buy.find(([k]) => k === 'black_king_bar')![1]));
      case 'key': return `${name(j.key!.id)}, ${w.min(clock(p.mine!))}.${usual(p, (v) => w.min(clock(v)))}`;
      case 'fight': return j.timings.filter((x) => x.good === (p.v === 1)).slice(0, 2).map((x) => (x.good ? w.fresh : w.early)(clock(x.f[0]), x.f[2], x.f[3], name(x.id), w.gap(Math.floor(x.gap / 60)))).join(' ');
      case 'wards': return `${w.wards(p.mine!)}${usual(p, few)}`;
      case 'order': { const o = j.order!; return w.order(code(o.at), pct(o.k / o.n, lang, 0), code(o.top), pct(o.topK / o.n, lang, 0)); }
      case 'build': { const b = j.build!, off = b.rows.filter((r) => r.is !== 'yes').length; return p.v === 1 ? `${b.rows.filter((r) => r.is === 'yes').map((r) => name(r.id)).join(', ')}.` : w.you(off, b.rows.length); }
    }
  };
}
function List({ title, l, line, color, none, id }: { title: string; l: Point[]; line: (p: Point) => string; color: string; none: string; id: 'good' | 'bad' }) {
  const { lang } = useStore(), w = meText[lang][id], wide = useWide();
  return (
    <View testID={`did-${id}`} style={{ flex: wide ? 1 : undefined, gap: 10, borderLeftWidth: 4, borderLeftColor: color, paddingLeft: 12 }}>
      <Tx bold size={18} color={color}>{title}</Tx>
      {l.length ? l.map((p) => <View key={p.k} testID={`${id}-${p.k}`} style={{ gap: 2 }}><Tx bold>{w[p.k]}</Tx><Tx size={15} color={c.dim}>{line(p)}</Tx></View>) : <Tx color={c.dim}>{none}</Tx>}
    </View>
  );
}
/** Their expensive items next to the guide, and whose mistake it was: theirs, or of what LastHit suggests. */
function Buys({ j, medal, slips }: { j: Judged; medal: string; slips: Slips }) {
  const { t, lang } = useStore(), all = meText[lang], w = all.one, b = j.build, g = j.g, hero = heroById.get(g.h)!, name = (k: string) => items[k][lang], slip = slips[`${g.h}:${g.pos}`] ?? [1, 1], off = b?.rows.filter((r) => r.is !== 'yes').length ?? 0, sure = j.points.some((p) => p.k === 'gpm' && p.v !== null);
  if (!b) return <Section title={w.buys}><Card><Tx testID="no-build">{w.noBuild}</Tx></Card></Section>;
  const text: string[] = b.v === 'app' ? [`${w.app} ${badly(j).length ? w.appAlso : sure ? w.appSure : w.appSome}`, w.slip(hero.name, t.posName[g.pos], ...slip)] : b.v === 'play' ? [w.play(all.bad[b.cause!])] : b.v === 'you' ? [w.you(off, b.rows.length)] : b.v === 'none' ? [w.none] : b.v === 'free' ? [g.won ? w.freeWon : w.freeLost] : [];
  if (b.v === 'app' && b.other) text.push(w.other(name(b.other.id), pct(b.other.share, lang, 0), b.side === 'pro' ? 'pro' : '7k+', num(b.other.n, lang)));
  if (b.v === 'you' && b.miss.length) text.push(w.miss(b.miss.map((x) => (x.foe && heroById.has(x.foe) ? w.vs(name(x.id), heroById.get(x.foe)!.name) : name(x.id))).join(', ')));
  return (
    <Section title={w.buys} note={w.today}>
      <Card style={{ gap: 14 }}>
        <View testID={`build-${b.v}`} style={{ gap: 6 }}><Tx bold size={18} color={b.v === 'good' ? c.good : b.v === 'you' ? c.bad : b.v === 'app' ? c.hot : c.ink}>{w.v[b.v]}</Tx>{text.map((x) => <Tx key={x}>{x}</Tx>)}</View>
        {b.rows.map((r, i) => { const by = r.high ? r.at - r.high[0] : 0, own = i === 0 && j.key?.id === r.id && j.key.usual && j.key.by !== 'any' ? w.yours(medal, clock(j.key.usual[1])) : '', ref = [own, r.high ? w.high(clock(r.high[0])) : '', r.pro ? w.pro(clock(r.pro[0])) : ''].filter(Boolean).join(', '); return (
          <View key={r.id} testID="bought" style={{ gap: 3 }}>
            <View style={s.between}><View style={{ flex: 1 }}><ItemName k={r.id} bold /></View><Head size={22}>{w.min(clock(r.at))}</Head></View>
            <Tx size={14} color={r.is === 'yes' ? c.good : c.dim}>{w.is[r.is]}</Tx>
            <Tx size={14} color={c.dim}>{`${ref || w.noRef}.${r.high && Math.abs(by) >= 60 ? ` ${(by > 0 ? w.late : w.soon)(w.gap(Math.round(Math.abs(by) / 60)))}.` : ''}`}</Tx>
          </View>); })}
        {b.rows.length > 1 ? <Tx size={13} color={c.dim}>{w.first}</Tx> : null}
      </Card>
    </Section>
  );
}
const Line = ({ label, children }: { label: string; children: ReactNode }) => <View style={[s.between, { gap: 12, alignItems: 'baseline' }]}><Tx style={{ width: 92 }}>{label}</Tx>{children}</View>;
/** Last hits and deaths of each stretch, next to their medal. */
function Phases({ j }: { j: Judged }) {
  const { lang } = useStore(), w = meText[lang].one, at = (k: string) => j.points.find((p) => p.k === k), tone = (p?: Point) => (p?.v === 1 ? c.good : p?.v === -1 ? c.bad : c.ink), few = (v: number) => (Number.isInteger(v) ? num(v, lang) : dec(v, lang));
  const rows = (label: string, names: string[], key: string) => <View style={{ gap: 6 }}><Tx bold color={c.dim}>{label}</Tx>{names.map((x, i) => { const p = at(`${key}${i}`), out = key === 'dead' ? j.dead[i].out : null; return <Line key={x} label={x}>{!p || p.mine === undefined ? <Tx size={14} color={c.dim} style={{ flex: 1 }}>{p?.no === 'record' ? w.noNorm : w.short}</Tx> : <><Tx style={{ flex: 1 }}><Tx bold color={tone(p)}>{`${w.me} ${num(p.mine, lang)}`}</Tx>{out ? <Tx size={14} color={c.dim}>{`  ${w.out(out)}`}</Tx> : null}</Tx><Tx size={14} color={c.dim}>{`${w.normal}: ${p.usual === undefined ? w.noNorm : few(p.usual)}`}</Tx></>}</Line>; })}</View>;
  return <Section title={w.phases}><Card testID="phases" style={{ gap: 14 }}>{at('lh0') ? rows(w.lhs, w.lhP, 'lh') : <Tx size={14} color={c.dim}>{w.support}</Tx>}{rows(w.deaths, w.deadP, 'dead')}</Card></Section>;
}
export function LastGame({ j, medal, late, slips }: { j: Judged; /** 1 to 8. */ medal: number; late: boolean; slips: Slips }) {
  const { t, lang } = useStore(), w = meText[lang].one, wide = useWide(), g = j.g, hero = heroById.get(g.h)!, name = t.ten.medals[medal] ?? '', line = useLine(j, name), f = j.fights;
  return (
    <View testID="last-game" style={{ gap: 28 }}>
      <Section title={w.title} note={w.only}>
        <Card style={{ gap: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Portrait hero={hero} w={92} /><View style={{ flex: 1 }}><Head size={26}>{hero.name}</Head><Tx size={14} color={c.dim}>{`${g.pos ? `${t.posName[g.pos]}, ` : ''}${day(g.t, lang)}, ${w.long(clock(g.d))}`}</Tx></View><Head size={26} color={g.won ? c.good : c.bad}>{g.won ? w.won : w.lost}</Head></View>
          {late ? <Tx testID="last-late" size={14} bold color={c.warn}>{w.newer}</Tx> : null}
          <View style={{ flexDirection: wide ? 'row' : 'column', gap: 20 }}><List id="good" title={w.well} l={well(j)} line={line} color={c.good} none={w.noWell} /><List id="bad" title={w.badly} l={badly(j)} line={line} color={c.bad} none={w.noBadly} /></View>
          <Tx testID="last-base" size={13} color={j.norm ? c.dim : c.warn}>{j.norm ? w.against(name, num(j.norm.n, lang)) : medal ? w.noMedal : w.unranked}</Tx>
        </Card>
      </Section>
      <Cols gap={28}>
        <Buys j={j} medal={name} slips={slips} />
        <Phases j={j} />
        <Section title={w.fights} note={w.fightNote}><Card testID="fights" style={{ gap: 8 }}><Tx>{!f ? w.lostFights : f.n ? w.fought(f.n, f.there, f.won, f.dead) : w.noFights}</Tx>{j.timings.slice(0, 4).map((x) => <Tx key={x.f[0]} size={15} color={x.good ? c.good : c.bad}>{(x.good ? w.fresh : w.early)(clock(x.f[0]), x.f[2], x.f[3], items[x.id][lang], w.gap(Math.floor(x.gap / 60)))}</Tx>)}</Card></Section>
        {j.order || j.picks.length ? <Section title={w.guide}><Card testID="last-guide" style={{ gap: 10 }}>
          {j.order ? <><View style={{ flexDirection: 'row', gap: 12 }}>{hero.ab.slice(0, 3).map((a, i) => <View key={a.key} style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}><Skill a={a} size={32} /><Tx bold>{j.order!.at[i]}</Tx></View>)}</View><Tx size={14} color={c.dim}>{line({ k: 'order', v: 0, z: 0 })}</Tx></> : null}
          {j.picks.map((p) => { const x = hero.tal.flat().find((y) => y.id === p.id)!; return <View key={p.level} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Talent hero={hero} t={x} size={26} /><View style={{ flex: 1 }}><Tx size={14}>{x[lang]}</Tx><Tx size={13} color={c.dim}>{w.tal(p.level, pct(p.k / p.n, lang, 0))}</Tx></View></View>; })}
        </Card></Section> : null}
      </Cols>
    </View>
  );
}
