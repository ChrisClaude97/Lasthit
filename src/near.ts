import { fold } from './ui-text';

/** Letters to change, add, take out or swap to turn one text into the other. */
export function steps(a: string, b: string): number {
  let old: number[] = [], row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, old[j - 2] + 1);
      next.push(v);
    }
    old = row; row = next;
  }
  return row[b.length];
}
/** How far a name is from what somebody typed, counting from the start of any of its words. Infinity when it is another word and not a mistake. */
export function far(typed: string, name: string): number {
  const t = fold(typed), most = t.length < 3 ? 0 : t.length < 7 ? 1 : t.length < 11 ? 2 : 3; if (!most) return Infinity;
  let best = Infinity; const words = name.split(/[\s'’-]+/).filter(Boolean), same = (x: string) => [...x].sort().join('');
  words.forEach((_, i) => {
    const from = fold(words.slice(i).join(''));
    // Three letters are one mistake away from half the list. They count only with the same first letter, or with the same letters in another order.
    if (t.length === 3 && from[0] !== t[0] && same(from.slice(0, 3)) !== same(t)) return;
    for (const n of [t.length - 1, t.length, t.length + 1]) if (n > 0 && (t.length > 3 || n >= 3 || n === from.length) && n <= from.length + 1) best = Math.min(best, steps(t, from.slice(0, n)));
  });
  return best <= most ? best : Infinity;
}
/** How good a guess a name is, the less the better. At the same distance: first a word that ends where the typed one ends (Puck before Pudge for "puk"), and the name that starts with the same letter, because few people miss the first one. */
function guess(typed: string, name: string): number {
  const d = far(typed, name), t = fold(typed), words = name.split(/[\s'’-]+/).map(fold).filter(Boolean); if (d === Infinity) return d;
  return d - ([...words, words.join('')].some((w) => steps(t, w) <= d) ? 0.2 : 0) + (words[0][0] === t[0] ? 0 : words.some((w) => w[0] === t[0]) ? 0.3 : 0.5);
}
/** The closest ones, or none. */
export function nearest<T>(typed: string, list: T[], names: (x: T) => string[]): T[] {
  const rows = list.map((x) => ({ x, d: Math.min(...names(x).map((n) => guess(typed, n))) })).filter((r) => r.d < Infinity), top = Math.min(...rows.map((r) => r.d));
  return rows.filter((r) => r.d === top).map((r) => r.x);
}
