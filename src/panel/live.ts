/**
 * What the live panel works out from the person's own taps. Nothing comes from the game: what they didn't see, they don't tap.
 * Recharge times are Valve's, of the patch in the guide. Buybacks: `BUYBACK`, checked against real pro matches.
 */
import { MIN } from '../config';
import { power } from '../pick';
import { answers, itemPlan, skillsOf } from '../stats';
import { FIXED, TORMENTOR, type Marked, type Match, type Thing } from '../timings';
import type { Ability, Farm, Hero, HeroView, Item, Purpose, Variants, When } from '../types';

export type Key = 'ult' | 'bkb' | 'back';
export const KEYS: Key[] = ['ult', 'bkb', 'back'];
/** Which of them sound when they are back. `foes` is the one switch there was for the three: whoever had it off keeps the three off. */
export const kindsOn = (x: { foes: boolean; kinds?: Key[] }): Key[] => (x.foes ? KEYS.filter((k) => !x.kinds || x.kinds.includes(k)) : []);
/** One of the three on or off, without touching the others. */
export const turned = (x: { foes: boolean; kinds?: Key[] }, k: Key, on: boolean) => { const kinds = KEYS.filter((y) => (y === k ? on : kindsOn(x).includes(y))); return { foes: kinds.length > 0, kinds }; };
/** One tap: whose, what, and the game clock when it was used. */
export interface Tap { id: number; k: Key; at: number }
/** Seconds until the same hero can buy back again. */
export const BUYBACK = 480;
/** Pro matches of 7.42 where somebody bought back twice, how many times, and the least seconds between two (OpenDota, December 24 of 2026). */
export const BOUGHT = { games: 183, pairs: 482, least: 480 };
/** Shorter than this nobody waits for it: it doesn't get a button. */
const LONG = 30, OTHER = 40;

const secs = (a: Ability) => (a.cd === null ? [] : [a.cd].flat().map(Number).filter((x) => x > 0));
/** The skill worth waiting for: the ultimate, or if it is passive or ready all the time, the hero's own skill that takes longest. */
export function bigOf(h: Hero): Ability | null {
  const top = (a: Ability) => (a.t === 'passive' ? 0 : Math.max(0, ...secs(a))), r = h.ab.find((a) => a.key === 'R');
  if (r && top(r) >= LONG) return r;
  const best = skillsOf(h).sort((a, b) => top(b) - top(a))[0]; return best && top(best) >= OTHER ? best : null;
}
/** Seconds a talent takes off that recharge, when it says so in seconds. */
export function sooner(h: Hero, a: Ability): number {
  for (const t of h.tal.flat()) { const m = /^-(\d+(?:\.\d+)?)s (.+) Cooldown$/.exec(t.en); if (m && m[2] === a.en) return Number(m[1]); }
  return 0;
}
/** How long until it is back: the soonest and the latest. They only differ while nobody said the level of the skill. */
export function span(h: Hero, k: Key, items: Record<string, Item>, level = 0, talent = false): [number, number] | null {
  if (k === 'back') return [BUYBACK, BUYBACK];
  if (k === 'bkb') { const cd = items.black_king_bar?.cd; return cd ? [cd, cd] : null; }
  const a = bigOf(h), less = a && talent ? sooner(h, a) : 0, l = a ? secs(a).map((x) => Math.max(1, x - less)) : []; if (!l.length) return null;
  if (level && l.length > 1) { const v = l[Math.min(level, l.length) - 1]; return [v, v]; }
  return [Math.min(...l), Math.max(...l)];
}
/** Whether its level changes anything. */
export const levels = (h: Hero) => { const a = bigOf(h); return a ? new Set(secs(a)).size : 0; };
export const tapOf = (taps: Tap[], id: number, k: Key) => { for (let i = taps.length - 1; i >= 0; i--) if (taps[i].id === id && taps[i].k === k) return taps[i]; return undefined; };
/** `away`: surely not ready. `may`: ready if the skill is at its last level. `back`: ready. */
export function stateOf(tap: Tap | undefined, s: [number, number] | null, now: number): { is: 'away' | 'may' | 'back'; left: number } | null {
  if (!tap || !s) return null; const gone = now - tap.at;
  return gone < s[0] ? { is: 'away', left: s[0] - gone } : gone < s[1] ? { is: 'may', left: s[1] - gone } : { is: 'back', left: 0 };
}
/** What came back between two moments of the clock. A jump of the clock says nothing old. */
export function returned(taps: Tap[], spans: (t: Tap) => [number, number] | null, from: number, to: number): { tap: Tap; sure: boolean }[] {
  if (to <= from || to - from > 20) return [];
  return taps.filter((x) => tapOf(taps, x.id, x.k) === x).flatMap((tap) => { const s = spans(tap), at = s ? tap.at + s[0] : NaN; return at > from && at <= to ? [{ tap, sure: s![0] === s![1] }] : []; });
}
/** A second tap within this time is the same finger, not another use. */
export const TWICE = 3;
export function tapped(taps: Tap[], x: Tap): Tap[] { const old = tapOf(taps, x.id, x.k); return old && Math.abs(x.at - old.at) < TWICE ? taps : [...taps, x]; }
/** Something the person marked: a boss that fell, or what an enemy used. */
export type Fall = 'roshan' | 'tormentor' | 'glyph';
export type Mark = { k: Fall; at: number } | { k: 'tap'; tap: Tap; at: number };
/** Everything marked in this match, the newest first. Two of the same second keep the order they came in. */
export const marksOf = (m: Match): Mark[] => [...(m.taps ?? []).map((tap): Mark => ({ k: 'tap', tap, at: tap.at })).reverse(), ...(['roshan', 'tormentor', 'glyph'] as const).flatMap((k) => (m[k] ?? []).map((at): Mark => ({ k, at })).reverse())].sort((a, b) => b.at - a.at);
/** The last thing marked, whatever it was, to take it back. */
export const lastMark = (m: Match): Mark | null => marksOf(m)[0] ?? null;
/** The match without one of its marks: any of them, not only the last. */
export function without(m: Match, x: Mark): Match {
  if (x.k === 'tap') { const i = (m.taps ?? []).findIndex((y) => y.id === x.tap.id && y.k === x.tap.k && y.at === x.tap.at); return i < 0 ? m : { ...m, taps: m.taps!.filter((_, j) => j !== i) }; }
  const l = m[x.k] ?? [], i = l.indexOf(x.at); return i < 0 ? m : { ...m, [x.k]: l.filter((_, j) => j !== i) };
}

/** What the person decides, as it is now. */
const marked = (m: Match): Marked => ({ roshan: m.roshan, tormentor: m.tormentor, glyph: m.glyph, holder: m.holder, taps: m.taps, lv: m.lv, tal: m.tal, off: m.off });
/** How many steps back it remembers. */
const STEPS = 20;
/** The same match after a change that can be undone. Nothing changed: nothing to undo. */
export const step = (m: Match, next: Match): Match => (next === m ? m : { ...next, past: [...(m.past ?? []).slice(1 - STEPS), marked(m)] });
/** Undoes the last change, whatever it was: a mark, one taken away, a correction or a level. The clock is left alone. */
export function undone(m: Match): Match { const past = m.past ?? [], x = past[past.length - 1]; return x ? { ...m, ...x, past: past.slice(0, -1) } : m; }
/** A mark that was made late or early: `sec` more or less until it ends. Never in the future, and never before the match. */
export function moved(m: Match, x: Mark, sec: number, now: number): Match {
  const at = Math.min(now, Math.max(0, x.at + sec)); if (at === x.at) return m;
  if (x.k === 'tap') return { ...m, taps: (m.taps ?? []).map((y) => (y.id === x.tap.id && y.k === x.tap.k && y.at === x.tap.at ? { ...y, at } : y)) };
  return { ...m, [x.k]: (m[x.k] ?? []).map((v) => (v === x.at ? at : v)).sort((a, b) => a - b) };
}
/** The mark behind one of the squares of the row: the last one of that enemy and that skill, or the last death. */
export function markBehind(m: Match, id: string): Mark | null {
  return marksOf(m).find((x) => (x.k === 'tap' ? `${x.tap.id}${x.tap.k}` : x.k) === id) ?? null;
}

/** One stretch of the farm route: what is normal when it ends, how much of it comes in this stretch, the items that arrive in it and what the map gives. */
export interface Leg { from: number; to: number; lh: number; more: number; gold: number | null; items: { k: string; at: number; n: number }[]; map: { k: Thing; at: number[] }[] }
const MARK = [5, 10, 15, 20, 25, 30];
export function route(f: Farm, h: HeroView | undefined, items: Record<string, Item>): Leg[] {
  const plan = itemPlan(h, items), goods = plan ? [...plan.early, ...plan.core].filter((e) => items[e.k]?.c >= 1000).sort((a, b) => a.at - b.at) : [];
  return MARK.flatMap((to, i) => {
    const lh = f.lh[i], was = i ? f.lh[i - 1] : 0; if (lh == null || was == null) return [];
    const from = to - 5, inside = (s: number) => s >= from * 60 && s < to * 60, map: Leg['map'] = [];
    for (const k of ['power', 'bounty', 'wisdom'] as const) { const [first, every, times] = FIXED[k]!, at: number[] = []; for (let n = 0, s = first; s < to * 60 && (!times || n < times); n++, s += every) if (inside(s)) at.push(s); if (at.length) map.push({ k, at }); }
    if (inside(TORMENTOR.first)) map.push({ k: 'tormentor', at: [TORMENTOR.first] });
    return [{ from, to, lh, more: lh - was, gold: f.gold[i] ?? null, items: goods.filter((e) => inside(e.at)).map((e) => ({ k: e.k, at: e.at, n: e.n })), map }];
  });
}

/** An item players of this hero buy more against one of these enemies, with its games. `at`: its normal second. */
export interface Answer { k: string; at: number; w: When }
/** The ones that change most, first. One line an item: its clearest enemy. */
export function bought(v: Variants | null, foes: number[], items: Record<string, Item>): Answer[] {
  const own = (v?.items.l ?? []).flatMap((x) => { const w = (x.vs ?? []).filter((y) => typeof y[0] === 'number' && foes.includes(y[0]) && power(y) > 0).sort((a, b) => power(b) - power(a))[0]; return w && items[x.id] ? [{ k: x.id, at: x.at, w }] : []; });
  // A piece of another item on the list isn't told twice.
  return own.filter((x) => !own.some((y) => y !== x && items[y.k].of.includes(x.k))).sort((a, b) => power(b.w) - power(a.w));
}
/** Items this hero really buys that do something about a skill of these enemies, by Valve's own words. Two for each purpose at most, the most bought first. */
export function useful(foes: Hero[], h: HeroView | undefined, items: Record<string, Item>, purposes: Record<Purpose, string[]>) {
  const plan = itemPlan(h, items); if (!plan) return [];
  return answers(foes).flatMap(({ purpose, why }) => {
    const rows = purposes[purpose].map((k) => plan.by.get(k)).flatMap((e) => (e && e[1] >= MIN.item ? [{ k: e[0], n: e[1], share: e[1] / plan.n, at: e[3] }] : [])).sort((a, b) => b.n - a.n).slice(0, 2);
    return rows.length ? [{ purpose, why, rows }] : [];
  });
}
/** Before this second of the match an ultimate marked without its level asks for a second tap: it is learned at level 6. Whoever set the level already knows. */
export const EARLY = 240;
/** The same with a Black King Bar: with what it costs, nearly nobody has it before this second. */
export const NO_BKB = 480;
export const tooSoon = (m: Match, id: number, k: Key, now: number) => (k === 'ult' && now < EARLY && !m.lv?.[id]) || (k === 'bkb' && now < NO_BKB);
