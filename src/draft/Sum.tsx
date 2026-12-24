import { Fragment } from 'react';
import { View } from 'react-native';
import { Portrait } from '../art';
import { addUp, shrink, thin, why, type Suggestion } from '../stats';
import { heroById, useStore } from '../store';
import { c, num, pct, pts, Tx } from '../ui';

const tone = (v: number) => (v > 0 ? c.good : v < 0 ? c.bad : c.dim);
/** Tenths of a point: what the hero wins in general and what every pairing adds, rounded so that what is on the screen adds up to the total. */
const tenths = (r: Suggestion) => addUp(r.score, r.base, r.parts.map((p) => (p.e ? shrink(p.e) : 0)));
/** What the enemies and the allies add, each on its own. */
const sides = (r: Suggestion) => { const { parts } = tenths(r), of = (k: 'vs' | 'al') => (r.parts.some((x) => x.kind === k) ? r.parts.reduce((a, x, i) => a + (x.kind === k ? parts[i] : 0), 0) : null); return { vs: of('vs'), al: of('al') }; };
/** The points of a suggestion as the sum they are: "+5,8 en general, −1,0 por el cruce = +4,8 puntos". */
export function Sum({ r }: { r: Suggestion }) {
  const { t, lang } = useStore(), { total, base } = tenths(r), { vs, al } = sides(r), p = (x: number) => pts(x / 1000, lang), w = t.pl.pick;
  return <Tx testID="sum" size={14}><Tx size={14} bold color={tone(base)}>{p(base)}</Tx>{` ${w.base}`}{([[vs, w.cross], [al, w.allies]] as const).map(([v, label]) => (v === null ? null : <Tx key={label} size={14}>{', '}<Tx size={14} bold color={tone(v)}>{p(v)}</Tx>{` ${label}`}</Tx>))}{' '}<Tx size={14} bold>{t.ct.sum.total(p(total))}</Tx></Tx>;
}
/** How often it wins against these enemies, as a sum too, in the same words as the points: only what is left for the matchup itself gives points. */
export function Why({ r, foes }: { r: Suggestion; foes: number[] }) {
  const { t, lang, snap } = useStore(), x = why(snap, r.id, foes), w = t.pl.pick; if (!x) return null;
  const { vs } = sides(r), met = r.parts.filter((p) => p.kind === 'vs' && p.e).length, p = (v: number) => pts(v, lang).trim(), own = Math.round(1000 * x.foes) !== 0, same = Math.round(1000 * x.cross) === vs;
  const notes = `${own ? w.free(p(x.foes)) : ''}${same || vs === null ? '' : w.as(p(x.cross), p(vs / 1000))}`.trim();
  return <View style={{ gap: 2 }}><Tx testID="why" size={14}>{`${w.how} `}<Tx size={14} bold>{pct(x.base, lang)}</Tx>{` ${w.base}`}{own ? <>{', '}<Tx size={14} bold>{p(x.foes)}</Tx>{` ${(x.foes > 0 ? w.weak : w.strongFoes)(met)}`}</> : null}{', '}<Tx size={14} bold color={tone(x.cross)}>{p(x.cross)}</Tx>{` ${w.cross} `}<Tx size={14} bold>{`= ${pct(x.wr, lang)}`}</Tx></Tx>{notes ? <Tx testID="why-note" size={13} color={c.dim}>{notes}</Tx> : null}</View>;
}
/** Every pairing with what it adds: whose game it is, how often the suggestion wins it, and out of how many. */
export function Crosses({ r }: { r: Suggestion }) {
  const { t, lang } = useStore(), { parts } = tenths(r), w = t.ct.sum;
  return (
    <View testID="crosses" style={{ gap: 6 }}>
      {r.parts.map((p, i) => { const h = heroById.get(p.id)!; return (
        <Fragment key={p.kind + p.id}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 34 }}>
            <Portrait hero={h} w={46} r={5} />
            <View style={{ flex: 1 }}>
              <Tx size={14} bold>{`${p.kind === 'vs' ? t.me.foe : t.me.withAlly} ${h.name}`}</Tx>
              <Tx size={13} color={c.dim}>{p.e ? `${w.wins(pct(p.e.wr, lang), num(p.e.n, lang))}${thin({ ...r, parts: [p] }) ? `. ${w.few}` : ''}` : w.none}</Tx>
            </View>
            {p.e ? <Tx size={16} bold color={tone(parts[i])}>{pts(parts[i] / 1000, lang)}</Tx> : null}
          </View>
        </Fragment>
      ); })}
    </View>
  );
}
