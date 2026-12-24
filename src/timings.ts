/**
 * When things appear on the map, and the clock that warns about them.
 * The rules come from Valve's patch notes (7.33, 7.38 and 7.42) and were checked against real pro matches of `PATCH`.
 * The daily job checks them again with every new batch of matches (`broken`) and tells the owner if one stops being true.
 */
export const PATCH = '7.42';
/** Pro matches the rules were checked with, and how many times Roshan died again in them. */
export const CHECKED = { games: 702, roshan: 674, tormentor: 171 };

export type Thing = 'water' | 'power' | 'bounty' | 'wisdom' | 'roshan' | 'tormentor' | 'stack';
export const THINGS: Thing[] = ['roshan', 'tormentor', 'power', 'bounty', 'wisdom', 'water', 'stack'];
const MIN = 60;
/** Fixed times: first one, then every so often, and how many (0 = the whole match). Stacks: camps fill at every full minute if they are empty. */
export const FIXED: Partial<Record<Thing, [first: number, every: number, times: number]>> = { water: [2 * MIN, 2 * MIN, 2], power: [6 * MIN, 2 * MIN, 0], bounty: [0, 4 * MIN, 0], wisdom: [7 * MIN, 7 * MIN, 0], stack: [2 * MIN, MIN, 0] };
export const TORMENTOR = { first: 15 * MIN, again: 10 * MIN };
/** Seconds until Roshan may be back after his nth death: 8 minutes, one less each time, never under 5. At most 3 minutes more. */
export const roshanBack = (deaths: number): [number, number] => { const a = Math.max(5, 9 - deaths) * MIN; return [a, a + 3 * MIN]; };

export interface Match { /** Moment (ms) when the game clock was at 0:00. */ zero: number; /** The clock when it was paused, in seconds. */ held: number | null; roshan: number[]; tormentor: number[]; /** What enemies used, by the person's own taps (src/panel/live.ts), and the level of each one's ultimate when they said it. */ taps?: { id: number; k: 'ult' | 'bkb' | 'back'; at: number }[]; lv?: Record<number, number> }
export const clockOf = (m: Match, now: number) => m.held ?? (now - m.zero) / 1000;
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
/** Things whose warning moment (`lead` seconds before) falls after `from` and up to `to`. A jump of the clock warns about nothing old. */
export function warnings(m: Pick<Match, 'roshan' | 'tormentor'>, from: number, to: number, lead: number, on: Thing[]): Next[] {
  if (to <= from || to - from > 20) return [];
  return coming(m, from + lead + 0.001, on).filter((x) => x.at - lead <= to);
}
/** "12:34", "12.34", "1234" or "12" as seconds. null if it isn't a time. */
export function readClock(text: string): number | null {
  const m = /^\s*(\d{1,5})(?:\s*[:.,\s]\s*(\d{1,2}))?\s*$/.exec(text); if (!m) return null;
  if (m[2] === undefined && m[1].length > 2) return readClock(`${m[1].slice(0, -2)}:${m[1].slice(-2)}`);
  const s = Number(m[2] ?? 0); return s < 60 ? Number(m[1]) * 60 + s : null;
}

/** Looks for matches that break the rules. One odd match can be a recording error; three can't. */
export function broken(matches: { obj: { t: number; k: string }[] | null }[]): string[] {
  const bad = { back: 0, early: 0, first: 0 };
  for (const x of matches) {
    const at = (k: string) => (x.obj ?? []).filter((o) => o.k === k).map((o) => o.t), r = at('CHAT_MESSAGE_ROSHAN_KILL'), t = at('CHAT_MESSAGE_MINIBOSS_KILL');
    if (r.some((v, i) => i && v - r[i - 1] < roshanBack(i)[0])) bad.back++;
    if (t.some((v, i) => i && v - t[i - 1] < TORMENTOR.again)) bad.early++;
    if (t.length && t[0] < TORMENTOR.first) bad.first++;
  }
  const say = (n: number, what: string) => (n >= 3 ? [`${what} en ${n} partidas profesionales. Los tiempos de src/timings.ts pueden haber cambiado.`] : []);
  return [...say(bad.back, 'Roshan volvió antes de lo que dice la app'), ...say(bad.early, 'El Tormentor volvió antes de los 10 minutos'), ...say(bad.first, 'El Tormentor cayó antes del minuto 15')];
}
