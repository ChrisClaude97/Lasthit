/**
 * What the small row over the game shows: one square for each countdown. Everything in it comes from the clock that is read on the screen, from Valve's
 * own times, and from what the person marked with a key. Nothing here knows more than that, and what isn't known is written with a question mark.
 * Only numbers and names here, no pictures: tests can play a whole match in a moment. The drawing is in src/overlay/draw.ts.
 */
import { bigOf, KEYS, levels, marksOf, span, stateOf, tapOf, type Key, type Mark } from '../panel/live';
import { alive, coming, roshanBack, TORMENTOR, type Match, type Thing } from '../timings';
import type { Hero, Item } from '../types';

export type Rune = 'power' | 'bounty' | 'water' | 'wisdom';
export type Show = Rune | 'roshan' | 'tormentor' | Key;
export const RUNES: Rune[] = ['power', 'bounty', 'water', 'wisdom'], SHOWS: Show[] = [...RUNES, 'roshan', 'tormentor', ...KEYS];
export const SIZES = [80, 100, 125, 150] as const;
/** What each person chooses, kept in their account. The place is measured on a screen 1080 dots tall: `x` from the middle to the middle of the row, `y` from the top. */
export interface Overlay { on: boolean; size: (typeof SIZES)[number]; x: number; y: number; show: Show[]; /** Everything in sight all the time, and not only in its last 2 minutes. */ all?: true }
/** Right under the bar with the portraits, where nothing else of the game is. */
export const PLACE = { x: 0, y: 96 }, START: Overlay = { on: true, size: 100, ...PLACE, show: SHOWS };
const number = (v: unknown, or: number, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(b, Math.max(a, v))) : or);
/** Only what we know, whatever the server or an old version kept. */
export function tidy(x: unknown): Overlay {
  const v = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof Overlay, unknown>>, size = SIZES.find((s) => s === v.size) ?? START.size;
  return { on: v.on !== false, size, x: number(v.x, PLACE.x, -1920, 1920), y: number(v.y, PLACE.y, 0, 1080), show: Array.isArray(v.show) ? SHOWS.filter((s) => (v.show as unknown[]).includes(s)) : SHOWS, ...(v.all === true ? { all: true as const } : {}) };
}

/** Seconds before the end when a square changes its color: first a notice, then the last call. */
export const SOON = 30, NOW = 10;
/** Runes, Roshan, the Tormentor and buybacks only show when this many seconds are left. Ultimates and Black King Bars stay from the moment they are marked (owner, Dec 27 2026). */
export const NEAR = 120;
/** How long something that came back stays, and how many squares fit in a small row. */
export const STAY = 15, MOST = 8;
/** `calm`: a long way to go. `soon`: 30 seconds. `now`: 10 seconds. `may`: it may be back already. `back`: it is. */
export type Tone = 'calm' | 'soon' | 'now' | 'may' | 'back';
export interface Cell {
  /** The same thing keeps its name from one second to the next. */ id: string; kind: Show;
  /** The enemy, and the level that was marked. 0: nobody said it. */ hero?: number; lv?: number;
  /** Seconds until it ends, or null when there is nothing left to count. */ left: number | null; tone: Tone;
}
export interface World { hero(id: number): Hero | undefined; items: Record<string, Item> }

const tone = (left: number): Tone => (left <= NOW ? 'now' : left <= SOON ? 'soon' : 'calm');
export const near = (x: Cell) => x.kind === 'ult' || x.kind === 'bkb' || x.left === null || x.tone === 'may' || x.left <= NEAR;
/** The next one of each kind of rune. */
function runes(m: Match, now: number, o: Overlay): Cell[] {
  const on = RUNES.filter((k) => o.show.includes(k) && !m.off?.includes(k)), list = coming(m, now, on as Thing[]);
  return list.map((x) => { const left = Math.ceil(x.at - now); return { id: x.k, kind: x.k as Rune, left, tone: tone(left) }; });
}
function boss(m: Match, now: number, k: 'roshan' | 'tormentor', o: Overlay): Cell[] {
  if (!o.show.includes(k) || m.off?.includes(k)) return []; const n = m[k].length, last = m[k][n - 1], put = (left: number | null, t: Tone): Cell[] => [{ id: k, kind: k, left, tone: t }];
  if (k === 'tormentor') {
    // The first one is on the clock. After that it only counts from a fall that was marked.
    const at = n ? last + TORMENTOR.again : TORMENTOR.first, left = Math.ceil(at - now); return left > 0 ? put(left, tone(left)) : now - at < STAY ? put(null, 'back') : [];
  }
  if (!n) return []; const [a, b] = roshanBack(n), up = alive(m, k, now);
  if (up === false) { const left = Math.ceil(last + a - now); return put(left, tone(left)); }
  return up === null ? put(Math.ceil(last + b - now), 'may') : now - last - b < STAY ? put(null, 'back') : [];
}
function enemies(m: Match, now: number, o: Overlay, w: World): Cell[] {
  const taps = m.taps ?? [], seen = new Set<string>(), out: Cell[] = [];
  for (const x of taps) {
    const id = `${x.id}${x.k}`, h = w.hero(x.id); if (seen.has(id) || !h || !o.show.includes(x.k)) continue; seen.add(id);
    const s = span(h, x.k, w.items, m.lv?.[x.id], m.tal?.includes(x.id)), v = stateOf(tapOf(taps, x.id, x.k), s, now); if (!v || !s) continue;
    const gone = now - tapOf(taps, x.id, x.k)!.at - s[1], lv = x.k === 'ult' && levels(h) > 1 ? { lv: m.lv?.[x.id] ?? 0 } : {}, base = { id, kind: x.k, hero: x.id, ...lv };
    if (v.is === 'back') { if (gone < STAY) out.push({ ...base, left: null, tone: 'back' }); } else { const left = Math.ceil(v.left); out.push({ ...base, left, tone: v.is === 'may' ? 'may' : tone(left) }); }
  }
  return out;
}
const by = (a: Cell, b: Cell) => (a.left ?? 0) - (b.left ?? 0);
/** Everything that is counting: runes, then Roshan and the Tormentor, then the enemies, the soonest first. */
const every = (m: Match, now: number, o: Overlay, w: World): Cell[] => [...runes(m, now, o), ...boss(m, now, 'roshan', o), ...boss(m, now, 'tormentor', o), ...enemies(m, now, o, w).sort(by)];
/** The row at this second of the match, in that order: what is near, or everything when they asked for it. `more`: how many didn't fit. */
export function cells(m: Match, now: number, o: Overlay, w: World): { list: Cell[]; more: number } {
  const all = every(m, now, o, w).filter((x) => o.all || near(x));
  if (all.length <= MOST) return { list: all, more: 0 };
  // Too many for a small row: the ones that end first stay, in the same order as always.
  const keep = new Set([...all].sort(by).slice(0, MOST)); return { list: all.filter((x) => keep.has(x)), more: all.length - MOST };
}

/** A mark just put or taken away that the row doesn't show yet, because it is far: without a word, nobody would know that the key worked. */
export function heard(was: Match, m: Match, now: number, o: Overlay, w: World): { on: boolean; cell: Cell } | null {
  if (o.all || Math.abs(was.zero - m.zero) > 60_000) return null; const of = (x: Mark) => (x.k === 'tap' ? `${x.tap.id}${x.tap.k}` : x.k), id = (x: Mark) => `${of(x)} ${x.at}`, a = marksOf(was), b = marksOf(m), had = new Set(a.map(id)), has = new Set(b.map(id));
  const put = b.find((x) => !had.has(id(x))), mark = put ?? a.find((x) => !has.has(id(x))); if (!mark) return null;
  const cell = every(put ? m : was, now, o, w).find((x) => x.id === of(mark)); return cell && !near(cell) ? { on: !!put, cell } : null;
}

/** The row, in the measures of a screen 1080 dots tall at its normal size: the owner's own picture. */
export const BOX = { icon: 58, step: 104, pad: 14, time: 32, name: 13, tall: 122, line: 26 };
export const wide = (n: number) => Math.max(3, n) * BOX.step + 2 * BOX.pad;
/** The bar at the top is what gets read, and the middle of the screen is where the fight is: neither is ever covered. */
export const TOP = 92, FREE = { x: 330, from: 330, to: 760 };
/** The nearest place to `x`, `y` where a row of `w` by `h` may be on a screen `W` wide. Everything measured on 1080 dots tall. */
export function settle(x: number, y: number, w: number, h: number, W: number): { x: number; y: number } {
  const side = Math.max(0, (W - w) / 2), X = Math.min(side, Math.max(-side, x)); let Y = Math.min(1080 - h, Math.max(TOP, y));
  if (Math.abs(X) - w / 2 < FREE.x && Y + h > FREE.from && Y < FREE.to) Y = Y + h / 2 < (FREE.from + FREE.to) / 2 ? FREE.from - h : FREE.to;
  return { x: Math.round(X), y: Math.round(Y) };
}

/** The next square, for the key that goes from one to another. After the last one, none. What was marked goes before the runes. */
export function following(list: Cell[], on: string | null): string | null {
  const order = [...list.filter((x) => !(RUNES as string[]).includes(x.kind)), ...list.filter((x) => (RUNES as string[]).includes(x.kind))], i = order.findIndex((x) => x.id === on); return order[i + 1]?.id ?? null;
}
