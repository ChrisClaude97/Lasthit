import { bigParts, type Big } from './pick';
import { items, useStore } from './store';
import { num } from './ui';

/** The first big item with where the rest of the games went. The goals, the summary, the farm page, the comparison and the panel say it with these same words, so nobody finds games missing. `who`: whose games they are. */
export function useBigSum() {
  const { t, lang } = useStore(), n = (x: number) => num(x, lang);
  return (b: Pick<Big, 'k' | 'n' | 'of'>, all: number, who: string) => { const p = bigParts(b, all); return t.ex.big(items[b.k]?.[lang] ?? b.k, n(p.n), n(p.other), n(p.none), n(p.n + p.other + p.none), who); };
}
