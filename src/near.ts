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
  const t = fold(typed), most = t.length < 4 ? 0 : t.length < 7 ? 1 : t.length < 11 ? 2 : 3; if (!most) return Infinity;
  let best = Infinity; const words = name.split(/[\s'’-]+/).filter(Boolean);
  words.forEach((_, i) => { const from = fold(words.slice(i).join('')); for (const n of [t.length - 1, t.length, t.length + 1]) if (n > 0 && n <= from.length + 1) best = Math.min(best, steps(t, from.slice(0, n))); });
  return best <= most ? best : Infinity;
}
/** The closest ones, or none. */
export function nearest<T>(typed: string, list: T[], names: (x: T) => string[]): T[] {
  const rows = list.map((x) => ({ x, d: Math.min(...names(x).map((n) => far(typed, n))) })).filter((r) => r.d < Infinity), top = Math.min(...rows.map((r) => r.d));
  return rows.filter((r) => r.d === top).map((r) => r.x);
}
