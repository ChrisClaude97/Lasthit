/**
 * Turns one look after another into a match: ten heroes, whose side is yours, and the clock. A single look never decides anything that isn't plain:
 * two have to agree. No pictures here, only what was read on them, so tests can play a whole match in a moment.
 */
import type { Seen } from './see';

/** What one look read. `at`: when, in ms. `side`: 0 Radiant, 1 Dire. */
export interface Look { at: number; seats: Seen[]; side: 0 | 1 | null; mine: number | null; clock: number | null }
export interface Found {
  /** Ten hero ids, Radiant first, in the order of the screen. 0: nobody we know for sure. */ ids: number[];
  side: 0 | 1 | null; me: number | null;
  /** The game clock at a moment, in seconds, and whether it was running. Before the horn it is negative. */ clock: { sec: number; at: number; still: boolean; /** How much more it can be, up to a second. */ slack?: number } | null;
  /** Goes up with each new match. */ match: number;
}
export interface Mind { found: Found | null; votes: Map<number, number>[]; mine: Map<number, number>; sides: [number, number]; odd: number; last: { clock: number; at: number } | null; empty: number; /** Looks with a clock and still something missing: a portrait of a special skin, or whose side. */ short: number }
export const mind = (): Mind => ({ found: null, votes: Array.from({ length: 10 }, () => new Map()), mine: new Map(), sides: [0, 0], odd: 0, last: null, empty: 0, short: 0 });

/** Enough heroes to be sure that a match is on the screen. With fewer players, two of them and the clock. */
export const FULL = 6;
export const playing = (l: Pick<Look, 'seats' | 'clock'>) => { const n = l.seats.filter((x) => x.id).length; return n >= FULL || (n >= 2 && l.clock !== null); };
const top = (m: Map<number, number>) => [...m].sort((a, b) => b[1] - a[1])[0];
const add = (m: Map<number, number>, k: number, n = 1) => m.set(k, (m.get(k) ?? 0) + n);

type Clock = NonNullable<Found['clock']>;
/**
 * The game writes whole seconds, so 15:26 can be nearly 15:27. Each look leaves less room for doubt, and after a few of them the clock here is right to a
 * fraction of a second. `sec` is the least it can be at `at`, and `slack` how much more.
 */
function finer(was: Clock | null, sec: number, at: number): Clock {
  const plain = { sec, at, still: false }; if (!was || was.still || was.sec < 0 || sec < 0) return plain;
  const due = was.sec + (at - was.at) / 1000, slack = was.slack ?? 1, lo = Math.max(due, sec), hi = Math.min(due + slack, sec + 1); if (hi - lo < 0.05) return hi - lo > -0.15 ? was : plain;
  return lo - due > 0.04 || due + slack - hi > 0.04 ? { sec: lo, at, still: false, slack: hi - lo } : was;
}
/** Takes one look in. Gives back a new state, never touches the old one. */
export function look(old: Mind, l: Look): Mind {
  if (!playing(l)) return { ...old, empty: old.empty + 1, last: null };
  let m: Mind = { ...old, empty: 0, votes: old.votes.map((v) => new Map(v)), mine: new Map(old.mine), sides: [...old.sides] }; const was = old.found;
  // Three heroes that aren't the ones we had, twice in a row: another match.
  if (was) {
    const strange = l.seats.filter((x, i) => x.id && was.ids[i] && x.id !== was.ids[i]).length;
    if (strange >= 3) { if (!old.odd) return { ...old, odd: 1, empty: 0, last: null }; m = { ...mind(), found: { ids: Array(10).fill(0), side: null, me: null, clock: null, match: was.match + 1 } }; } else m.odd = 0;
  }
  // The heroes. One plain look is enough; a doubtful one waits for a second that says the same.
  l.seats.forEach((x, i) => { if (x.id) add(m.votes[i], x.id, x.v >= 0.9 ? 2 : 1); });
  const ids = m.votes.map((v) => { const a = top(v); return a && a[1] >= 2 ? a[0] : 0; });
  // The same hero can't be there twice: the one with fewer votes goes back to being a question.
  ids.forEach((id, i) => { if (id) ids.forEach((o, j) => { if (j !== i && o === id && (m.votes[j].get(id) ?? 0) < (m.votes[i].get(id) ?? 0)) ids[j] = 0; }); });
  // Yours: a selected enemy also shows at the bottom, so it takes two looks and most of them.
  if (l.mine) add(m.mine, l.mine); if (l.side !== null) m.sides[l.side] += 2;
  const best = top(m.mine), all = [...m.mine.values()].reduce((a, b) => a + b, 0), me = best && best[1] >= 2 && best[1] >= all * 0.6 ? best[0] : null, seat = me ? ids.indexOf(me) : -1;
  const side = m.sides[0] !== m.sides[1] ? (m.sides[0] > m.sides[1] ? 0 : 1) : seat >= 0 ? (seat < 5 ? 0 : 1) : null;
  const own = me && seat >= 0 && (side === null || (seat < 5 ? 0 : 1) === side) ? me : null;
  // The clock counts down before the horn and up after it, both without a sign: only two looks tell which.
  let clock = m.found?.clock ?? null;
  if (l.clock !== null) {
    if (m.last) {
      const real = (l.at - m.last.at) / 1000, went = l.clock - m.last.clock;
      if (l.clock < 0) clock = { sec: l.clock, at: l.at, still: false };
      else if (real >= 0.8 && Math.abs(went - real) <= 1.3 && went > 0) clock = finer(clock, l.clock, l.at);
      else if (real >= 0.8 && Math.abs(went + real) <= 1.3 && went < 0) clock = { sec: -l.clock, at: l.at, still: false };
      else if (real >= 2.5 && went === 0) clock = { sec: clock && clock.sec < 0 ? -l.clock : l.clock, at: l.at, still: true };
    }
    // While it doesn't move, the first look that saw it stays: a panel opened in the middle of a pause has to notice the pause.
    if (m.last?.clock !== l.clock) m.last = { clock: l.clock, at: l.at };
  }
  m.found = { ids, side, me: own, clock, match: m.found?.match ?? 1 }; m.short = !clock ? 0 : missing(m.found) ? m.short + 1 : 0; return m;
}
const missing = (f: Found) => f.ids.includes(0) || f.side === null;
/** After this many looks, a minute of them, what is missing isn't going to show by itself: the whole bar is read as seldom as when nothing is missing, and the game gets its computer back. */
export const ENOUGH = 15;
/** Nothing to hurry for: only the clock is followed closely. */
export const calm = (m: Mind): boolean => !!m.found?.clock && (!missing(m.found) || m.short >= ENOUGH);
/** Seconds until the next look. Quick while something is missing, then only now and then: each one costs the computer a little. */
export function next(m: Mind): number {
  const f = m.found; if (!f) return 3; if (m.empty) return 5; if (m.odd) return 2;
  if (!f.clock || f.clock.still) return 1.5;
  return calm(m) ? 20 : 4;
}
/** The clock on the screen can't be read any more. `sec`: what it said when it was last read, at `at`. `off`: the portraits aren't there either. */
export interface Lost { sec: number; at: number; off: boolean }
/** Seconds between two looks at the clock alone, and how long (ms) it may go unread before it counts as lost: a flash or a menu over it lasts less. */
export const QUICK = 8, PATIENT = 8_000;
/** Follows whether the clock that is counted here is still the one on the screen. */
export function watchClock() {
  let good: { sec: number; at: number } | null = null, off = false, game = 0;
  const x = {
    /** Looks in a row that didn't read it, or read another time. */ missed: 0,
    /** `is`: whether the picture can be of that second, for a screen where it can't be read outright. */
    take(l: { at: number; clock: number | null }, f: Found | null, there: boolean, is?: (sec: number) => boolean): Lost | null {
      if (!f?.clock || f.match !== game) { game = f?.match ?? 0; good = null; off = false; x.missed = 0; if (!f?.clock) return null; }
      const due = f.clock.still ? f.clock.sec : f.clock.sec + (l.at - f.clock.at) / 1000;
      if (l.clock !== null ? Math.abs(Math.abs(l.clock) - Math.abs(due)) <= 1.6 : is && [0, -1, 1].some((d) => is(Math.round(due) + d))) { good = { sec: due, at: l.at }; off = false; x.missed = 0; return null; }
      x.missed++; good ??= { sec: f.clock.sec, at: f.clock.at }; off = !there; return x.missed >= 2 && l.at - good.at > PATIENT ? { ...good, off } : null;
    },
  };
  return x;
}
/** What one look says about the match: it is there, the screen shows something else, or no picture came (the game is minimised or closed). */
export type Sight = 'there' | 'else' | 'none';
/** How long (ms) the bar of the match has to be gone to call it over: with the screen in sight, and without any picture. Nothing is lost if it comes back. */
export const OVER = 60_000, BLIND = 180_000;
/** Follows whether the match is still on the screen. True once it has been gone for long enough. */
export function watchEnd() {
  let gone: number | null = null, plain: number | null = null, looks = 0;
  return { take(at: number, s: Sight): boolean {
    if (s === 'there') { gone = plain = null; looks = 0; return false; }
    gone ??= at; plain = s === 'else' ? plain ?? at : null; looks++; return looks >= 3 && ((plain !== null && at - plain >= OVER) || at - gone >= BLIND);
  } };
}
/** The match that was called over is on the screen again: its clock can only have stood still or gone on since `was`. A clock that went back is another match. */
export const sameMatch = (was: { sec: number; at: number }, now: { sec: number; at: number }) => now.sec >= was.sec - 5 && now.sec <= was.sec + (now.at - was.at) / 1000 + 5;
/** How the panel gets it: rivals, the others of your team, and you. Before the side is known there are no rivals to show. */
export function teams(f: Found): { foes: number[]; mates: number[]; me?: number } | null {
  if (f.side === null) return null; const [a, b] = [f.ids.slice(0, 5), f.ids.slice(5)], [us, them] = f.side ? [b, a] : [a, b];
  return { foes: them.filter(Boolean), mates: us.filter((x) => x && x !== f.me).slice(0, f.me ? 4 : 5), ...(f.me ? { me: f.me } : {}) };
}
