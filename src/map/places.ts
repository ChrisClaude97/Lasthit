/**
 * Where things are on the real map of patch 7.42.
 * OpenDota writes positions in cells of 128 units. The two pictures (the overhead photo and the minimap) are cut to the same square,
 * so one conversion serves both: percent from the left and from the top.
 */
const STEP = 0.73712;
export type Dot = [x: number, y: number];
export const place = (cx: number, cy: number): Dot => [50 + (cx - 128) * STEP, 50 - (cy - 127.75) * STEP];
/** Older spots came in percent of 140 cells, from the Radiant corner. */
export const fromSpot = (x: number, y: number): Dot => place(128 + (x - 50) * 1.4, 128 + (y - 50) * 1.4);
/** The middle of the river and of the two lane crossings, from left to right, as the official minimap draws them: a slope only in the center. */
const BORDER: Dot[] = [[-5, 31.5], [20, 31.5], [28, 33], [34, 38], [42, 45], [50, 53], [58, 60], [66, 66.5], [74, 67.5], [80, 68], [105, 68]];
/** How far from that line it still counts as the river, in percent of the map. */
export const RIVER = 3.8;
/** Whose ground a spot is on: null in the river. */
export function groundOf([x, y]: Dot): 'r' | 'd' | null {
  let far = Infinity, line = 0;
  for (let i = 1; i < BORDER.length; i++) {
    const [ax, ay] = BORDER[i - 1], [bx, by] = BORDER[i], dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    far = Math.min(far, Math.hypot(x - ax - k * dx, y - ay - k * dy)); if (x >= ax && x <= bx) line = ay + ((x - ax) / dx) * dy;
  }
  return far <= RIVER ? null : y > line ? 'r' : 'd';
}
/** 0 on your half, 1 around the river, 2 on the enemy half. */
export const zoneOf = (cx: number, cy: number, radiant: boolean) => { const g = groundOf(place(cx, cy)); return g === null ? 1 : (g === 'r') === radiant ? 0 : 2; };

export type Side = 'r' | 'd';
/** Seconds an observer and a sentry stay up when nobody breaks them. */
export const LIFE = { obs: 360, sen: 420 };
/** A ward that goes away this close to its last second wasn't broken: it ran out. */
export const WHOLE = 5;
/** What each camp is called on screen. `small` and `large` are the two beside the safe lane, the ones that get blocked. */
export type Camp = 'small' | 'large' | 'ledge' | 'stream' | 'upper' | 'mid' | 'ancient' | 'triangle' | 'rim' | 'rim2' | 'far' | 'gate' | 'high';
/** Neutral camps, read one by one from the marks on the ground in the photo of 7.42. */
export const CAMPS: Record<Side, Record<Camp, Dot>> = {
  r: { small: [73.7, 79.7], large: [77.3, 71.9], ledge: [60.7, 73.8], stream: [51.5, 80.1], upper: [38.2, 77.8], mid: [41.4, 69.3], ancient: [21.1, 50.6], triangle: [26.6, 44.3], rim: [1.8, 53.4], rim2: [3.4, 60.4], far: [45.7, 95], gate: [35.9, 98], high: [89.3, 94.3] },
  d: { small: [26.9, 21.2], large: [21.5, 26.7], ledge: [34.7, 27.5], stream: [44.9, 21.7], upper: [57.7, 25.2], mid: [56.3, 34.9], ancient: [74.6, 49.6], triangle: [69.8, 57.8], rim: [98.5, 42.1], rim2: [96, 50.7], far: [52.4, 5.2], gate: [61.8, 4.1], high: [12.6, 4.2] },
};
export type Mark = 'roshan' | 'power' | 'lotus' | 'tormentor' | 'wisdom' | 'bounty' | 'twin';
/** Other places everybody knows, from the same photo. */
export const MARKS: [Mark, Dot][] = [
  ['roshan', [31.5, 36.5]], ['roshan', [67.5, 65]], ['power', [40.5, 43.3]], ['power', [56.8, 57.2]], ['bounty', [44.1, 24.1]], ['bounty', [53.4, 77.2]],
  ['lotus', [6, 25.4]], ['lotus', [93.8, 75.8]], ['tormentor', [5.2, 13]], ['tormentor', [95.2, 86.6]], ['wisdom', [2.8, 45.4]], ['wisdom', [97.7, 56.7]], ['twin', [32.7, 1]], ['twin', [66, 99]],
];
export const away = (a: Dot, b: Dot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The camp a spot belongs to, or null when none is near. */
export function campAt(at: Dot, far = 5): { side: Side; camp: Camp; d: number } | null {
  let best: { side: Side; camp: Camp; d: number } | null = null;
  for (const side of ['r', 'd'] as const) for (const [camp, p] of Object.entries(CAMPS[side]) as [Camp, Dot][]) { const d = away(at, p); if (d <= far && (!best || d < best.d)) best = { side, camp, d }; }
  return best;
}
/** Where a round pin of this size goes on a map: over its place, and moved in when it would be cut by an edge. It never leaves its place uncovered: it moves half of its own size at most. Null when the place isn't on this part of the map. */
export function pinAt(x: number, y: number, d: number, size: number): { left: number; top: number } | null {
  if (x < 0 || y < 0 || x > size || y > size) return null; const put = (v: number) => Math.max(1, Math.min(size - d - 1, v - d / 2)); return { left: put(x), top: put(y) };
}
/** Where all the pins of a map go: each one over its place, and two that would cover each other are moved apart until both can be read and tapped. `far`: it moved enough to need a line to its real place. */
export function pinsAt(list: { x: number; y: number; d: number }[], size: number): ({ left: number; top: number; far: boolean } | null)[] {
  const at = list.map((p) => { const s = pinAt(p.x, p.y, p.d, size); return s && { x: s.left + p.d / 2, y: s.top + p.d / 2 }; }), keep = (v: number, d: number) => Math.max(d / 2 + 1, Math.min(size - d / 2 - 1, v));
  for (let turn = 0, hit = true; hit && turn < 200; turn++) {
    hit = false;
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
      const a = at[i], b = at[j]; if (!a || !b) continue; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); const need = (list[i].d + list[j].d) / 2 + 2; if (d >= need - 0.01) continue;
      if (d < 0.01) { dx = Math.cos(j * 2.4); dy = Math.sin(j * 2.4); d = 1; } const by = (need - Math.hypot(b.x - a.x, b.y - a.y)) / 2; hit = true;
      a.x = keep(a.x - (dx / d) * by, list[i].d); a.y = keep(a.y - (dy / d) * by, list[i].d); b.x = keep(b.x + (dx / d) * by, list[j].d); b.y = keep(b.y + (dy / d) * by, list[j].d);
    }
  }
  return at.map((p, i) => p && { left: p.x - list[i].d / 2, top: p.y - list[i].d / 2, far: Math.hypot(p.x - list[i].x, p.y - list[i].y) > 7 });
}
/** `spot`: the landmark itself. `low`: there are two of each on the map, and this is the one further down. */
export type Near = { mark: Mark; low: boolean; spot: Dot } | { side: Side; camp: Camp; spot: Dot } | { lane: 'top' | 'mid' | 'bottom'; side: Side | null };
/** What a spot is next to, for the list under the map. Far from everything known, only its part of the map. */
export function near(at: Dot): Near {
  const camp = campAt(at, 8.5), mark = MARKS.map(([m, p]) => [m, away(at, p), p] as const).sort((a, b) => a[1] - b[1])[0];
  if (mark[1] <= 8.5 && (!camp || mark[1] <= camp.d)) return { mark: mark[0], low: MARKS.some(([m, p]) => m === mark[0] && p[1] < mark[2][1]), spot: mark[2] };
  if (camp) return { side: camp.side, camp: camp.camp, spot: CAMPS[camp.side][camp.camp] };
  const across = at[0] - (100 - at[1]); // Along the river, from the top left corner to the bottom right one.
  return { lane: across < -26 ? 'top' : across > 26 ? 'bottom' : 'mid', side: groundOf(at) };
}
/** Which way a spot is from another one, in eight directions: 0 is up, and it goes clockwise. */
export const wayTo = (from: Dot, at: Dot) => (Math.round(Math.atan2(at[0] - from[0], from[1] - at[1]) / (Math.PI / 4)) + 8) % 8;
/** For a list of spots, what tells apart the ones beside the same landmark: which side of it each one is on. Null for a spot with a name of its own. */
export function apart(list: Dot[], name: (at: Dot) => string): (number | null)[] {
  const all = list.map(name), out: (number | null)[] = list.map(() => null);
  for (const n of new Set(all)) {
    const l = list.flatMap((at, i) => (all[i] === n ? [i] : [])); if (l.length < 2) continue;
    const by = (from: (i: number) => Dot) => { const w = l.map((i) => wayTo(from(i), list[i])); return new Set(w).size === l.length ? w : null; };
    const mid: Dot = [0, 1].map((k) => l.reduce((a, i) => a + list[i][k], 0) / l.length) as Dot, one = by((i) => { const x = near(list[i]); return 'spot' in x ? x.spot : mid; }) ?? by(() => mid);
    l.forEach((i, k) => { out[i] = one ? one[k] : wayTo(mid, list[i]); });
  }
  return out;
}
