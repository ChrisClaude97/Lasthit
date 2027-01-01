/**
 * When things appear on the map, and the clock that warns about them.
 * The rules come from Valve's patch notes (7.33, 7.38 and 7.42). The daily job checks them with every pro match the app uses (`checked`), writes
 * what it saw next to those matches, and tells the owner if a rule stops being true (`broken`).
 */
export const PATCH = '7.42';

export type Thing = 'water' | 'power' | 'bounty' | 'wisdom' | 'roshan' | 'tormentor' | 'stack';
/** What can be put away until the next match: also what is only drawn. */
export type Off = Thing | 'lotus' | 'sky' | 'aegis' | 'glyph';
export const THINGS: Thing[] = ['roshan', 'tormentor', 'power', 'bounty', 'wisdom', 'water', 'stack'];
const MIN = 60;
/** Fixed times: first one, then every so often, and how many (0 = the whole match). Stacks: camps fill at every full minute if they are empty. */
export const FIXED: Partial<Record<Thing, [first: number, every: number, times: number]>> = { water: [2 * MIN, 2 * MIN, 2], power: [6 * MIN, 2 * MIN, 0], bounty: [0, 4 * MIN, 0], wisdom: [7 * MIN, 7 * MIN, 0], stack: [2 * MIN, 2 * MIN, 4] };
/** From here on nobody is told to stack a camp: it belongs to the first minutes (owner, Dec 28 2026: "solo los primeros 5-10 minutos, luego no más"). */
export const STACKS = 10 * MIN;
/** Not warned by voice, only drawn over the game. A lotus every 3 minutes in each pool. Day and night change every 5: the first night is at 5:00, and from 15:00 on Roshan's pit goes with them. The Aegis is gone 5 minutes after it was taken. The enemy fortification: 2 uses, 6 minutes each. */
export const LOTUS = 3 * MIN, SKY = 5 * MIN, AEGIS = 5 * MIN, GLYPH = { uses: 2, again: 6 * MIN };
/** How many uses of the enemy fortification are left by the ones the player marked, and when the next one is back. They come back one after another. */
export function glyphs(used: number[], now: number): { left: number; back: number | null } {
  let left = GLYPH.uses, back: number | null = null; const on = (t: number) => { while (back !== null && back <= t) { left++; back = left < GLYPH.uses ? back + GLYPH.again : null; } };
  for (const t of [...used].sort((a, b) => a - b)) { if (t > now) break; on(t); if (left > 0) left--; back ??= t + GLYPH.again; } on(now); return { left, back };
}
export const TORMENTOR = { first: 15 * MIN, again: 10 * MIN };
/** Seconds until Roshan may be back after his nth death: 8 minutes, one less each time, never under 5. At most 3 minutes more. */
export const roshanBack = (deaths: number): [number, number] => { const a = Math.max(5, 9 - deaths) * MIN; return [a, a + 3 * MIN]; };

export interface Match { /** The clock over the other pages was put away. */ hid?: boolean; /** Items the player has: their own taps, or their own six slots seen by the program for Windows. */ got?: string[]; /** Moment (ms) when the game clock was at 0:00. */ zero: number; /** The clock when it was paused, in seconds. */ held: number | null; roshan: number[]; tormentor: number[]; /** When the enemy used their fortification. */ glyph?: number[]; /** Who took the Aegis of the nth Roshan. */ holder?: { n: number; id: number }; /** What enemies used, by the person's own taps (src/panel/live.ts), and the level of each one's ultimate when they said it. */ taps?: { id: number; k: 'ult' | 'bkb' | 'back'; at: number }[]; lv?: Record<number, number>; /** Enemies the person saw with the talent that brings their ultimate sooner. */ tal?: number[]; /** Put away for this match with a key. */ off?: Off[]; /** The last second at which the person said, or showed with a mark, that the match goes on. Only for a clock that nobody checks on the screen. */ sure?: number; /** Whoever looked at the screen stopped at this second: it asks right away. */ asks?: number; /** What was marked before each of the last changes, to go back. */ past?: Marked[] }
/** Everything in a match that a person decides, not the clock. */
export type Marked = Pick<Match, 'roshan' | 'tormentor' | 'glyph' | 'holder' | 'taps' | 'lv' | 'tal' | 'off'>;
export const clockOf = (m: Match, now: number) => m.held ?? (now - m.zero) / 1000;
type Doubt = Pick<Match, 'sure' | 'asks'>;
/** A clock started by hand can't see the end of the match. About 4 of every 100 matches of the guide get to this minute, so from here on it goes quiet and asks. A yes, or a mark, is good for a while; without an answer it ends by itself. */
export const LATEST = 55 * MIN, GOOD_FOR = 15 * MIN, UNANSWERED = 30 * MIN;
const asksAt = (m: Doubt) => m.asks ?? Math.max(LATEST, (m.sure ?? -Infinity) + GOOD_FOR);
export const unsure = (m: Doubt, t: number) => t >= asksAt(m);
export const forgotten = (m: Doubt, t: number) => t >= asksAt(m) + UNANSWERED;
export interface Next { k: Thing; at: number; /** Roshan: from here on he may be back, or he surely is. */ kind?: 'may' | 'sure' }

/** What comes from second `t` on, soonest first. One entry per thing, two for Roshan while he is away. */
export function coming(m: Pick<Match, 'roshan' | 'tormentor'>, t: number, on: Thing[] = THINGS): Next[] {
  const out: Next[] = [];
  for (const k of on) {
    const f = FIXED[k];
    if (f) { const i = Math.max(0, Math.ceil((t - f[0]) / f[1])); if (!f[2] || i < f[2]) out.push({ k, at: f[0] + i * f[1] }); }
    else if (k === 'tormentor') { const last = m.tormentor[m.tormentor.length - 1], at = last === undefined ? TORMENTOR.first : last + TORMENTOR.again; if (at >= t) out.push({ k, at }); }
    else if (m.roshan.length) { const [a, b] = roshanBack(m.roshan.length), last = m.roshan[m.roshan.length - 1]; if (last + a >= t) out.push({ k, at: last + a, kind: 'may' }); if (last + b >= t) out.push({ k, at: last + b, kind: 'sure' }); }
  }
  return out.sort((x, y) => x.at - y.at || THINGS.indexOf(x.k) - THINGS.indexOf(y.k));
}
/** Is it there right now? null = Roshan may or may not be back. */
export function alive(m: Pick<Match, 'roshan' | 'tormentor'>, k: 'roshan' | 'tormentor', t: number): boolean | null {
  const last = m[k][m[k].length - 1];
  if (k === 'tormentor') return t >= (last === undefined ? TORMENTOR.first : last + TORMENTOR.again);
  if (last === undefined) return true;
  const [a, b] = roshanBack(m.roshan.length); return t < last + a ? false : t >= last + b ? true : null;
}
/** Camps fill every minute. Stacking takes walking there: warned 15 seconds before there is no time to reach a camp, so camps are always warned this early, whatever lead the person chose for the rest. */
export const STACK_LEAD = 30;
export const leadOf = (k: Thing, lead: number) => (k === 'stack' ? STACK_LEAD : lead);
/** Things whose warning moment (`lead` seconds before) falls after `from` and up to `to`. A jump of the clock warns about nothing old. */
/** The thousandth of a second left out at the start of a look belongs to the one before: without it there, a warning that fell in it was never said. */
export function warnings(m: Pick<Match, 'roshan' | 'tormentor'>, from: number, to: number, lead: number, on: Thing[]): Next[] {
  if (to <= from || to - from > 20) return [];
  return [...new Set(on.map((k) => leadOf(k, lead)))].sort((a, b) => b - a).flatMap((n) => coming(m, from + n + 0.001, on.filter((k) => leadOf(k, lead) === n)).filter((x) => x.at - n < to + 0.001));
}
/** "12:34", "12.34", "1234" or "12" as seconds. null if it isn't a time. */
/** No match has lasted this many minutes. */
export const LONGEST = 300;
export function readClock(text: string): number | null {
  const m = /^\s*(\d{1,5})(?:\s*[:.,\s]\s*(\d{1,2}))?\s*$/.exec(text); if (!m) return null;
  if (m[2] === undefined && m[1].length > 2) return readClock(`${m[1].slice(0, -2)}:${m[1].slice(-2)}`);
  const s = Number(m[2] ?? 0); return s < 60 && Number(m[1]) <= LONGEST ? Number(m[1]) * 60 + s : null;
}
/** Why a clock can't be read: it isn't written like one, or it is and one of its numbers is out of range. */
export function clockFault(text: string): { k: 'shape' } | { k: 'secs' | 'mins'; n: number } | null {
  if (readClock(text) !== null) return null; const m = /^\s*(\d{1,5})(?:\s*[:.,\s]\s*(\d{1,2}))?\s*$/.exec(text); if (!m) return { k: 'shape' };
  const whole = m[2] === undefined && m[1].length > 2, secs = Number(whole ? m[1].slice(-2) : m[2] ?? 0), mins = Number(whole ? m[1].slice(0, -2) : m[1]); return secs > 59 ? { k: 'secs', n: secs } : { k: 'mins', n: mins };
}

type Seen = { obj: { t: number; k: string }[] | null }[];
/** How many times Roshan and the Tormentor died again in these matches, and in how many matches some time doesn't fit the rules. */
function look(matches: Seen) {
  const bad = { back: 0, early: 0, first: 0 }, n = { roshan: 0, tormentor: 0, odd: 0 };
  for (const x of matches) {
    const at = (k: string) => (x.obj ?? []).filter((o) => o.k === k).map((o) => o.t), r = at('CHAT_MESSAGE_ROSHAN_KILL'), t = at('CHAT_MESSAGE_MINIBOSS_KILL');
    const back = r.some((v, i) => i && v - r[i - 1] < roshanBack(i)[0]), early = t.some((v, i) => i && v - t[i - 1] < TORMENTOR.again), first = !!t.length && t[0] < TORMENTOR.first;
    if (back) bad.back++; if (early) bad.early++; if (first) bad.first++;
    n.roshan += Math.max(0, r.length - 1); n.tormentor += Math.max(0, t.length - 1); if (back || early || first) n.odd++;
  }
  return { bad, n };
}
export const checked = (matches: Seen) => look(matches).n;
/** One odd match can be a recording error; three can't. */
export const ODD = 3;
export function broken(matches: Seen): string[] {
  const { bad } = look(matches);
  const say = (n: number, what: string) => (n >= ODD ? [`${what} en ${n} partidas profesionales. Los tiempos de src/timings.ts pueden haber cambiado.`] : []);
  return [...say(bad.back, 'Roshan volvió antes de lo que dice la app'), ...say(bad.early, 'El Tormentor volvió antes de los 10 minutos'), ...say(bad.first, 'El Tormentor cayó antes del minuto 15')];
}
