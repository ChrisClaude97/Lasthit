import { Fragment } from 'react';
import { View } from 'react-native';
import { Portrait } from '../art';
import { addUp, shrink, thin, type Suggestion } from '../stats';
import { heroById, useStore } from '../store';
import { c, num, pct, pts, Tx } from '../ui';

const tone = (v: number) => (v > 0 ? c.good : v < 0 ? c.bad : c.dim);
/** Tenths of a point: what the hero wins in general and what every pairing adds, rounded so that what is on the screen adds up to the total. */
const tenths = (r: Suggestion) => addUp(r.score, r.base, r.parts.map((p) => (p.e ? shrink(p.e) : 0)));
/** The points of a suggestion as the sum they are: "+5,8 en general −1,0 con los que pusiste = +4,8 puntos". */
export function Sum({ r }: { r: Suggestion }) {
  const { t, lang } = useStore(), { total, base, parts } = tenths(r), rest = parts.reduce((a, x) => a + x, 0), p = (x: number) => pts(x / 1000, lang);
  return <Tx testID="sum" size={14}><Tx size={14} bold color={tone(base)}>{p(base)}</Tx>{` ${t.ct.sum.base}, `}<Tx size={14} bold color={tone(rest)}>{p(rest)}</Tx>{` ${t.ct.sum.rest} `}<Tx size={14} bold>{t.ct.sum.total(p(total))}</Tx></Tx>;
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
