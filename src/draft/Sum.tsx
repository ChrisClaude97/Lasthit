import { Fragment } from 'react';
import { View } from 'react-native';
import { Portrait } from '../art';
import { higher, margins, weight, why, worth, type Suggestion } from '../stats';
import { heroById, useStore } from '../store';
import { c, num, pct, pts, Tx } from '../ui';
import { usualOf } from './usual';

const tone = (v: number) => (v > 0 ? c.good : v < 0 ? c.bad : c.dim);
/** Tenths of a point: what the hero wins in general and what every pairing adds. The total is their sum, made with these same tenths. */
const tenths = (r: Suggestion) => ({ total: Math.round(1000 * r.score) + 0, base: Math.round(1000 * r.base) + 0, parts: r.parts.map((p) => (p.e ? worth(p.e) : 0)) });
/** What the enemies and the allies add, each on its own. */
const sides = (r: Suggestion) => { const { parts } = tenths(r), of = (k: 'vs' | 'al') => (r.parts.some((x) => x.kind === k) ? r.parts.reduce((a, x, i) => a + (x.kind === k ? parts[i] : 0), 0) : null); return { vs: of('vs'), al: of('al') }; };
/** Right under the title of the ones with a big sample: who has more points in the other list. Three names at most, and how many more. */
export function Higher({ big, small }: { big: Suggestion[]; small: Suggestion[] }) {
  const { t, lang } = useStore(), l = higher(big, small); if (!l.length) return null;
  const names = l.slice(0, 3).map((r) => `${heroById.get(r.id)!.name} ${pts(r.score, lang)}`), rest = l.length - names.length, all = rest ? [...names, t.ck.draft.more(rest)] : names;
  return <Tx testID="higher" size={15} bold color={c.all}>{t.ck.draft.higher(all.length > 1 ? `${all.slice(0, -1).join(', ')} ${t.ck.and} ${all[all.length - 1]}` : all[0], l.length === 1)}</Tx>;
}
/** The points of a suggestion as the sum they are: "+5,8 en general, −1,0 por el cruce = +4,8 puntos". */
export function Sum({ r }: { r: Suggestion }) {
  const { t, lang } = useStore(), { total, base } = tenths(r), { vs, al } = sides(r), p = (x: number) => pts(x / 1000, lang), w = t.pl.pick;
  return <Tx testID="sum" size={14}><Tx size={14} bold color={tone(base)}>{p(base)}</Tx>{` ${w.base}`}{([[vs, w.cross(r.parts.filter((x) => x.kind === 'vs' && x.e).length)], [al, w.allies]] as const).map(([v, label]) => (v === null ? null : <Tx key={label} size={14}>{', '}<Tx size={14} bold color={tone(v)}>{p(v)}</Tx>{` ${label}`}</Tx>))}{' '}<Tx size={14} bold>{t.ct.sum.total(p(total))}</Tx></Tx>;
}
/** How often it wins against these enemies, as a sum too, in the same words as the points: only what is left for the matchup itself gives points. */
export function Why({ r, foes }: { r: Suggestion; foes: number[] }) {
  const { t, lang, snap } = useStore(), x = why(snap, r.id, foes), w = t.pl.pick; if (!x) return null;
  const { vs } = sides(r), on = r.parts.flatMap((p) => (p.kind === 'vs' && p.e ? [p.e] : [])), met = on.length, p = (v: number) => pts(v, lang).trim(), own = Math.round(1000 * x.foes) !== 0, same = Math.round(1000 * x.cross) === vs;
  const notes = `${own ? w.free(p(x.foes)) : ''}${same || vs === null ? '' : met === 1 ? w.one(p(x.cross), weight(on[0].n), p(vs / 1000)) : w.apiece(p(x.cross), on.map((e) => p(worth(e) / 1000)), p(vs / 1000))}`.trim();
  return <View style={{ gap: 2 }}><Tx testID="why" size={14}>{`${w.how} `}<Tx size={14} bold>{pct(x.base, lang)}</Tx>{` ${w.base}`}{own ? <>{', '}<Tx size={14} bold>{p(x.foes)}</Tx>{` ${(x.foes > 0 ? w.weak : w.strongFoes)(met)}`}</> : null}{', '}<Tx size={14} bold color={tone(x.cross)}>{p(x.cross)}</Tx>{` ${w.mean(met)} `}<Tx size={14} bold>{`= ${pct(x.wr, lang)}`}</Tx></Tx>{notes ? <Tx testID="why-note" size={13} color={c.dim}>{notes}</Tx> : null}</View>;
}
/** Every pairing with what it adds: whose game it is, how often the suggestion wins it, and out of how many. */
export function Crosses({ r }: { r: Suggestion }) {
  const { t, lang, snap } = useStore(), { parts } = tenths(r), w = t.ct.sum, x = t.cs.draft, m = margins(snap, r), a = (v: number) => pts(v / 1000, lang).slice(1), on = m.parts.filter((_, i) => r.parts[i].e);
  return (
    <View testID="crosses" style={{ gap: 6 }}>
      {r.parts.map((p, i) => { const h = heroById.get(p.id)!; return (
        <Fragment key={p.kind + p.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 34, paddingVertical: 3 }}>
            <Portrait hero={h} w={46} r={5} />
            <View style={{ flex: 1 }}>
              <Tx size={14} bold>{`${p.kind === 'vs' ? t.me.foe : t.me.withAlly} ${h.name}`}</Tx>
              <Tx size={13} color={c.dim}>{p.e ? w.wins(pct(p.e.wr, lang), num(p.e.n, lang)) : w.none}</Tx>
              {p.e ? <Tx testID="steps" size={13}>{w.steps(pct(usualOf(p.e), lang), pts(p.e.lift, lang), weight(p.e.n), pts(parts[i] / 1000, lang))}</Tx> : null}
              {p.e ? <Tx testID="part-margin" size={13} color={c.dim}>{x.part(a(m.own[i]), weight(p.e.n), a(m.parts[i]))}</Tx> : null}
            </View>
            {p.e ? <Tx size={16} bold color={tone(parts[i])}>{pts(parts[i] / 1000, lang)}</Tx> : null}
          </View>
        </Fragment>
      ); })}
      {on.length ? <Tx testID="margin-sum" size={13}><Tx size={13} bold>{x.sum(a(m.base), on.map(a), a(m.total))}</Tx>{` ${x.sumWhy(a(m.base))}`}</Tx> : null}
    </View>
  );
}
/** Who has numbers against this draft and isn't on the lists, with the reason. Without it, eight with data and five on the page looked like three were lost. */
export function Rest({ all, shown, most }: { all: Suggestion[]; shown: Suggestion[]; most: number }) {
  const { t, lang } = useStore(), w = t.cs.draft, left = all.filter((r) => !shown.includes(r)); if (!left.length) return null;
  const names = (l: Suggestion[]) => { const k = l.slice(0, 6).map((r) => `${heroById.get(r.id)!.name} (${pts(r.score, lang)})`), more = l.length - k.length, x = more ? [...k, t.ck.draft.more(more)] : k; return x.length > 1 ? `${x.slice(0, -1).join(', ')} ${t.ck.and} ${x[x.length - 1]}` : x[0]; };
  const late = left.filter((r) => r.score > 0), lose = left.filter((r) => r.score <= 0);
  return <Tx testID="rest" size={14}>{[w.rest(left.length, shown.length, all.length), ...(late.length ? [w.late(names(late), late.length, most)] : []), ...(lose.length ? [w.lose(names(lose), lose.length)] : [])].join(' ')}</Tx>;
}
