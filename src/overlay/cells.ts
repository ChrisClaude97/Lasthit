/**
 * What the small row over the game shows: one square for each countdown. Everything in it comes from the clock that is read on the screen, from Valve's
 * own times, and from what the person marked with a key. Nothing here knows more than that, and what isn't known is written with a question mark.
 * Only numbers and names here, no pictures: tests can play a whole match in a moment. The drawing is in src/overlay/draw.ts.
 */
import { bigOf, kindsOn, KEYS, levels, marksOf, span, stateOf, tapOf, type Key, type Mark } from '../panel/live';
import { AEGIS, alive, coming, glyphs, LOTUS, roshanBack, SKY, TORMENTOR, type Match, type Thing } from '../timings';
import type { Hero, Item } from '../types';

export type Rune = 'power' | 'bounty' | 'water' | 'wisdom';
/** `sky`: day or night, whichever comes next. `aegis`: 5 minutes from the Roshan they marked. `glyph`: the uses of the enemy fortification they saw. */
export type Show = Rune | 'lotus' | 'sky' | 'roshan' | 'aegis' | 'tormentor' | 'glyph' | Key;
export const RUNES: Rune[] = ['power', 'bounty', 'water', 'wisdom'], MAPS: Show[] = [...RUNES, 'lotus', 'sky'], SHOWS: Show[] = [...MAPS, 'roshan', 'aegis', 'tormentor', 'glyph', ...KEYS];
/** What only comes from something the player marked: it never bothers whoever doesn't mark. */
const MARKED: Show[] = ['roshan', 'aegis', 'tormentor', 'glyph', ...KEYS];
/** What is worth knowing in each position, and until which minute: the rest of the match nobody of that position goes for it (owner, Dec 28 2026: "defaults sensatos por posición, sin spam"). Without a position, the runes. */
const BY: Record<number, Partial<Record<Show, number>>> = { 0: { power: 0, bounty: 0, water: 0, wisdom: 0 }, 1: { bounty: 20, wisdom: 0, lotus: 20 }, 2: { power: 0, water: 0, bounty: 10 }, 3: { bounty: 20, wisdom: 0, lotus: 20 }, 4: { power: 0, water: 0, bounty: 0, wisdom: 0, lotus: 20, sky: 0 }, 5: { bounty: 0, wisdom: 0, lotus: 20, sky: 0 } };
export function usual(pos: number): Pick<Overlay, 'show' | 'till'> { const b = BY[pos] ?? BY[0]; return { show: SHOWS.filter((k) => k in b || MARKED.includes(k)), till: Object.fromEntries(Object.entries(b).filter(([, v]) => v)) }; }
/** Their own choice, or the usual of the position they play. */
export const forPos = (o: Overlay, pos: number): Overlay => (o.own ? o : { ...o, ...usual(pos) });
export const BEFORE = [30, 60, 120] as const, TILL = [0, 10, 20, 30] as const, FADES = [100, 80, 60] as const;
export const SIZES = [80, 100, 125, 150] as const;
/** What each person chooses, kept in their account. The place is measured on a screen 1080 dots tall: `x` from the middle to the middle of the row, `y` from the top. */
export interface Overlay { on: boolean; size: (typeof SIZES)[number]; x: number; y: number; show: Show[]; /** Until which minute of the match each one is said. Without it, all of it. */ till?: Partial<Record<Show, number>>; /** They chose what shows: their position no longer decides. */ own?: true; /** How many seconds before. Without it, 120. */ before?: 30 | 60; /** How solid it is drawn, in %. */ fade?: 80 | 60; /** Everything in sight all the time, and not only in its last 2 minutes. */ all?: true }
/** Right under the bar with the portraits, where nothing else of the game is. */
export const PLACE = { x: 0, y: 96 }, START: Overlay = { on: true, size: 100, ...PLACE, ...usual(0) };
const number = (v: unknown, or: number, a: number, b: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(b, Math.max(a, v))) : or);
/** Only what we know, whatever the server or an old version kept. */
export function tidy(x: unknown): Overlay {
  const v = (x && typeof x === 'object' ? x : {}) as Partial<Record<keyof Overlay, unknown>>, size = SIZES.find((s) => s === v.size) ?? START.size;
  // Before December 29 there were nine kinds and no positions: whoever had taken one off keeps their choice, with the new ones that need a mark.
  const nine: Show[] = [...RUNES, 'roshan', 'tormentor', ...KEYS], had = Array.isArray(v.show) ? (v.show as unknown[]) : null, own = v.own === true || (!!had && v.own === undefined && v.till === undefined && !had.includes('aegis') && nine.some((k) => !had.includes(k))), old = own && v.own !== true, t = (v.till && typeof v.till === 'object' ? v.till : {}) as Record<string, unknown>;
  const till = Object.fromEntries(MAPS.flatMap((k) => { const m = TILL.find((x) => x && x === t[k]); return m ? [[k, m]] : []; })) as Overlay['till'], before = BEFORE.find((x) => x === v.before && x < 120) as 30 | 60 | undefined, fade = FADES.find((x) => x === v.fade && x < 100) as 80 | 60 | undefined;
  return { on: v.on !== false, size, x: number(v.x, PLACE.x, -1920, 1920), y: number(v.y, PLACE.y, 0, 1080), ...(own ? { show: SHOWS.filter((s) => had?.includes(s) || (old && (s === 'aegis' || s === 'glyph'))), till: till!, own: true as const } : usual(0)), ...(before ? { before } : {}), ...(fade ? { fade } : {}), ...(v.all === true ? { all: true as const } : {}) };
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
  /** The enemy, and the level that was marked. 0: nobody said it. */ hero?: number; lv?: number; /** What comes is the night. */ night?: true; /** Uses of the fortification left. */ uses?: number;
  /** Seconds until it ends, or null when there is nothing left to count. */ left: number | null; tone: Tone;
}
export interface World { hero(id: number): Hero | undefined; items: Record<string, Item> }

const tone = (left: number): Tone => (left <= NOW ? 'now' : left <= SOON ? 'soon' : 'calm');
export const near = (x: Cell, before = NEAR) => x.kind === 'ult' || x.kind === 'bkb' || x.left === null || x.tone === 'may' || x.left <= (x.kind === 'sky' ? Math.min(SOON, before) : before);
/** Still worth saying at this minute, by their position or their own choice. */
/** What is chosen to be seen over the game, and until which minute. */
export type Shown = Pick<Overlay, 'show' | 'till'>;
/** What is said out loud: only what is on the same list as the row, so one switch turns both (owner, Dec 29 2026). The camps to stack are only said. `l` null: the list hasn't come yet. */
export function spoken(x: { on: Thing[]; foes: boolean; kinds?: Key[] }, l: Shown | null): { on: Thing[]; foes: boolean; kinds: Key[] } {
  const has = (k: string) => !l || l.show.includes(k as Show), kinds = kindsOn(x).filter(has); return { on: x.on.filter((k) => k === 'stack' || has(k)), foes: kinds.length > 0, kinds };
}
export const open = (o: Shown, k: Show, at: number) => !o.till?.[k] || at <= o.till[k]! * 60;
/** The next one of each kind of rune. */
function runes(m: Match, now: number, o: Overlay): Cell[] {
  const on = RUNES.filter((k) => o.show.includes(k) && !m.off?.includes(k)), list = coming(m, now, on as Thing[]);
  const out: Cell[] = list.filter((x) => open(o, x.k as Rune, x.at)).map((x) => { const left = Math.ceil(x.at - now); return { id: x.k, kind: x.k as Rune, left, tone: tone(left) }; });
  const put = (k: 'lotus' | 'sky', every: number) => { const n = Math.max(1, Math.ceil(now / every)), at = n * every, left = Math.ceil(at - now); if (o.show.includes(k) && !m.off?.includes(k) && open(o, k, at)) out.push({ id: k, kind: k, left, tone: tone(left), ...(k === 'sky' && n % 2 ? { night: true as const } : {}) }); };
  put('lotus', LOTUS); put('sky', SKY); return out;
}
/** What they marked and isn't of one enemy: the Aegis of the last Roshan and the enemy fortification. */
function marked(m: Match, now: number, o: Overlay): Cell[] {
  const out: Cell[] = [], n = m.roshan.length, last = m.roshan[n - 1], left = n ? Math.ceil(last + AEGIS - now) : 0;
  if (n && left > 0 && now >= last && o.show.includes('aegis') && !m.off?.includes('aegis')) out.push({ id: 'aegis', kind: 'aegis', left, tone: tone(left), ...(m.holder?.n === n ? { hero: m.holder.id } : {}) });
  if (m.glyph?.length && o.show.includes('glyph') && !m.off?.includes('glyph')) { const g = glyphs(m.glyph, now); if (g.back !== null) { const l = Math.ceil(g.back - now); out.push({ id: 'glyph', kind: 'glyph', left: l, tone: g.left ? 'calm' : tone(l), uses: g.left }); } }
  return out;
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
const every = (m: Match, now: number, o: Overlay, w: World): Cell[] => [...runes(m, now, o), ...boss(m, now, 'roshan', o), ...boss(m, now, 'tormentor', o), ...marked(m, now, o), ...enemies(m, now, o, w).sort(by)];
/** The row at this second of the match, in that order: what is near, or everything when they asked for it. `more`: how many didn't fit. */
export function cells(m: Match, now: number, o: Overlay, w: World): { list: Cell[]; more: number } {
  const all = every(m, now, o, w).filter((x) => o.all || near(x, o.before) || (x.kind === 'glyph' && !x.uses));
  if (all.length <= MOST) return { list: all, more: 0 };
  // Too many for a small row: the ones that end first stay, in the same order as always.
  const keep = new Set([...all].sort(by).slice(0, MOST)); return { list: all.filter((x) => keep.has(x)), more: all.length - MOST };
}

/** A mark just put or taken away that the row doesn't show yet, because it is far: without a word, nobody would know that the key worked. */
export function heard(was: Match, m: Match, now: number, o: Overlay, w: World): { on: boolean; cell: Cell } | null {
  if (o.all || Math.abs(was.zero - m.zero) > 60_000) return null; const of = (x: Mark) => (x.k === 'tap' ? `${x.tap.id}${x.tap.k}` : x.k), id = (x: Mark) => `${of(x)} ${x.at}`, a = marksOf(was), b = marksOf(m), had = new Set(a.map(id)), has = new Set(b.map(id));
  const put = b.find((x) => !had.has(id(x))), mark = put ?? a.find((x) => !has.has(id(x))); if (!mark) return null;
  const cell = every(put ? m : was, now, o, w).find((x) => x.id === of(mark)); return cell && !near(cell, o.before) ? { on: !!put, cell } : null;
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
  const order = [...list.filter((x) => !MAPS.includes(x.kind)), ...list.filter((x) => MAPS.includes(x.kind))], i = order.findIndex((x) => x.id === on); return order[i + 1]?.id ?? null;
}

/** The chips under the portraits of the bar: what each hero used and who has the Aegis. `i`: their place in the bar, 0 to 9. Three at most, the one that ends first on top. They need the window of version 1.4; before it they go in the row. */
export interface Chips { i: number; list: Cell[] }
export const CHIP = { y: 57, w: 58, h: 24, gap: 3, most: 3 };
export function chips(m: Match, now: number, o: Overlay, w: World, bar: number[]): Chips[] {
  const all = [...marked(m, now, o).filter((x) => x.hero), ...enemies(m, now, o, w)]; return bar.flatMap((id, i) => { const list = id ? all.filter((x) => x.hero === id && x.left !== null).sort(by).slice(0, CHIP.most) : []; return list.length ? [{ i, list }] : []; });
}
/** What goes under a portrait doesn't also go in the row. */
export const notIn = (list: Cell[], c: Chips[]) => { const has = new Set(c.flatMap((x) => x.list.map((y) => y.id))); return list.filter((x) => !has.has(x.id)); };
