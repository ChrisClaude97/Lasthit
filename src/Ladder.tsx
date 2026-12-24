import { View } from 'react-native';
import { Point, Tree } from './art';
import { ladder } from './creators';
import { ladders } from './ladderText';
import { useStore } from './store';
import type { Hero } from './types';
import { c, Tx } from './ui';

/**
 * A skill order with every level in its place. A level without a skill point is there too, saying why: the attributes the game gives by
 * itself, or nothing. A gap in the numbers looked like something was missing. `foot`: what goes below one point. `by`: who wrote it.
 */
export function Ladder({ hero, order, size = 42, foot, by }: { hero: Hero; order: string; size?: number; foot?: (i: number) => string; by: 'data' | 'author' | 'editor' }) {
  const { t, lang } = useStore(), w = ladders[lang], steps = ladder(hero, order), auto = steps.filter((x) => x.auto), tal = steps.filter((x) => x.talent), last = steps.at(-1)?.level ?? 0, whole = last === 25;
  const name = (k: string) => (k === 'S' ? t.stats : hero.ab.find((a) => a.key === k)?.[lang] ?? k), twice = steps.some((x) => x.at.length > 1);
  if (!steps.length) return null;
  const more = [twice ? w.twice[hero.key] : '', auto.length ? w.autoNote(auto.map((x) => x.level), auto[0].level > 14) : '', tal.length ? w.talNote(tal.map((x) => x.level)) : '', whole ? w.after : by === 'data' ? w.stop(last) : by === 'author' ? w.stopBy(last) : ''].filter(Boolean);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 5, rowGap: 8 }}>
        {steps.map((x) => {
          const two = x.at.length > 1, none = !x.at.length && !x.auto, say = [...x.at.map((i) => name(order[i])), ...(x.auto ? [w.auto] : none && !(x.level === 25) ? [w.none] : []), ...(x.talent ? [w.talent] : [])].join(', ');
          return (
            <View key={x.level} testID="skill-level" accessible accessibilityLabel={`${t.level} ${x.level}: ${say}`} style={[{ alignItems: 'center', gap: 2 }, two ? { borderRadius: 11, backgroundColor: c.raised } : null]}>
              <Tx size={13} bold={two} color={two ? c.ink : c.dim}>{x.level}</Tx>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {x.at.map((i) => <View key={i} style={{ width: size, alignItems: 'center', gap: 2 }}><Point hero={hero} k={order[i]} size={size} />{foot ? <Tx size={13} color={c.dim}>{foot(i)}</Tx> : null}</View>)}
                {x.auto ? <View testID="auto-level" style={{ width: size, alignItems: 'center', gap: 2 }}><View style={{ width: size, height: size, borderRadius: Math.round(size / 5), borderWidth: 1.5, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }}><Tx bold size={Math.round(0.36 * size)} color={c.dim}>+2</Tx></View>{foot ? <Tx size={13} color={c.dim}>{w.alone}</Tx> : null}</View> : null}
                {none ? <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>{x.talent ? <Tree size={Math.round(0.72 * size)} /> : <View style={{ width: 14, height: 2, backgroundColor: c.line }} />}</View> : null}
              </View>
              {x.talent && !none ? <Tree size={19} /> : null}
            </View>
          );
        })}
      </View>
      <View testID="ladder-note" style={{ gap: 4 }}>{more.map((l) => <Tx key={l} size={14} color={c.dim}>{l}</Tx>)}</View>
    </View>
  );
}
