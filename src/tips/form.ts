/**
 * How the player is doing, only from what the game writes on their own screen: their kills, deaths, assists and last hits, and the score of both teams.
 * The same rule sorts the matches of 7k or more and pro (pipeline/form.ts), so the numbers of "players who were doing badly" are about the same thing. Pure.
 */
export type Form = 'well' | 'even' | 'badly';
export const FORMS: Form[] = ['badly', 'even', 'well'];
/** What was read from the screen. null: it couldn't be read, and then nothing is said about it. `us`, `them`: the score, the player's own team first. */
export interface Stats { k: number | null; d: number | null; a: number | null; lh: number | null; dn: number | null; us: number | null; them: number | null; gold: number | null }
export const NONE: Stats = { k: null, d: null, a: null, lh: null, dn: null, us: null, them: null, gold: null };
/** The minutes at which the matches say how many last hits and deaths there were. */
export const MARKS = [5, 10, 15, 20, 25, 30];
/** Before this second nothing has happened yet that tells how somebody is doing. */
export const EARLY = 240;
/** A number at any second, out of the ones of every five minutes. After the last one it goes on growing the same. */
export function usual(l: (number | null | undefined)[], t: number): number | null {
  const m = t / 60; let a = 0, x = 0; for (let i = 0; i < MARKS.length; i++) { const b = MARKS[i], y = l[i]; if (y == null) return null; if (m <= b || i === MARKS.length - 1) return x + ((y - x) * (m - a)) / (b - a); a = b; x = y; } return null;
}
/** `d`: deaths, against the usual of the position. `ratio`: last hits against the usual of the hero, or null for supports and when nobody knows. `gap`: kills of the team less kills of the other. */
export function points(d: number, normal: number, ratio: number | null, gap: number): number {
  const e = d - normal, lh = ratio === null ? 0 : ratio < 0.6 ? -2 : ratio < 0.8 ? -1 : ratio > 1.12 ? 1 : 0;
  return (e >= 3 ? -2 : e >= 1.5 ? -1 : e <= -1 ? 1 : 0) + lh + (gap <= -10 ? -2 : gap <= -5 ? -1 : gap >= 10 ? 2 : gap >= 5 ? 1 : 0);
}
export const named = (p: number): Form => (p >= 2 ? 'well' : p <= -2 ? 'badly' : 'even');

/** What the matches say: made by pipeline/form.ts, a file of its own that only comes with the tips. */
export interface Next { /** Item. */ k: string; /** Players like this one who didn't have it yet, and how many bought it next. */ n: number; took: number; /** The same of the players who weren't doing badly (or well), in hundredths. null: too few. */ rest: number | null; /** Clearly more than the rest. */ more?: true }
export interface FormData {
  patch: string; from: number; to: number; /** Matches. */ n: number;
  /** Deaths by then, by position, at MARKS. */ dead: Record<string, number[]>;
  /** At MARKS: players like that and how many of them won. */ won: Record<Form, [number, number][]>;
  /** By hero and position ("18:1"): the next expensive purchase of who was doing badly and well at 10:00, 15:00 and 20:00. */ next: Record<string, Partial<Record<'badly' | 'well', Next[][]>>>;
}
export const STOPS = [10, 15, 20];
/** Players a purchase needs behind it. */
export const LEAST = 30;

export interface Ask { stats: Stats; pos: number; data: Pick<FormData, 'dead'> | null; /** The usual last hits of the hero in this position, at MARKS. */ hits: number[] | null; /** How many the player's medal gets for each one of 7k or more. null: their medal isn't known, and then few last hits don't count against them. */ level: number | null }
/** null: too soon, or their deaths can't be read. */
export function formOf({ stats: s, pos, data, hits, level }: Ask, t: number): Form | null {
  const normal = data?.dead[pos] && usual(data.dead[pos], t); if (t < EARLY || s.d === null || normal == null) return null;
  const all = pos <= 3 && s.lh !== null && hits ? usual(hits, t) : null, r = all ? s.lh! / (all * (level ?? 1)) : null, p = points(s.d, normal, r !== null && level === null && r < 1 ? null : r, s.us !== null && s.them !== null ? s.us - s.them : 0);
  // Whoever takes part in many kills for each death is paying for them: that isn't doing badly.
  return named(p < 0 && s.k !== null && s.a !== null && s.k + s.a >= 3 * Math.max(1, s.d) ? p + 1 : p);
}
/** Where the numbers of the next purchase start counting for this second. */
export const stopAt = (t: number) => (t < 600 || t >= 1800 ? -1 : t < 900 ? 0 : t < 1200 ? 1 : 2);
