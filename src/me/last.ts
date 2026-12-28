/**
 * One game of theirs next to what is normal for players of their own medal in that same position. Numbers side by side, never a score: each
 * one says on which side of the middle it falls, and out of how many games that middle comes. No React here: the tests run it.
 */
import type { Snapshot } from '../types';
import { ten, type Facts, type Mine, type Ten } from '../ten';

/** Where one number falls. `top`: better than three of every four. `over`: better than half. `same`: as usual. `under` and `low`, the other way round. */
export type Place = 'top' | 'over' | 'same' | 'under' | 'low';
export interface Gap { k: 'lh' | 'gpm' | 'dead' | 'key' | 'wards'; mine: number; usual: number; /** Half of the players are between these two. Deaths and wards only have their mean. */ q?: [number, number]; n: number; place: Place; /** How far, always positive when it is better. */ z: number; /** The item, for `key`. */ id?: string; /** `any`: with whatever item came first. It is a reference, so it is never what to improve. */ by?: string }
export interface Last { g: Mine; d: Ten; gaps: Gap[]; best: Gap | null; worst: Gap | null }
const quart = (x: number, [a, b, c]: [number, number, number], less = false): { place: Place; z: number } => {
  const s = less ? -1 : 1, z = c > a ? (s * (x - b) * 1.349) / (c - a) : 0;
  return { z, place: (less ? x <= a : x >= c) ? 'top' : (less ? x >= c : x <= a) ? 'low' : x === b ? 'same' : (x > b) === !less ? 'over' : 'under' };
};
/** Next to a mean: within one time what chance alone moves it, it is as usual. */
const mean = (x: number, u: number, less: boolean): { place: Place; z: number } => { const z = ((less ? u - x : x - u) / Math.sqrt(Math.max(u, 0.5))); return { z, place: Math.abs(z) < 0.67 ? 'same' : z > 0 ? 'over' : 'under' }; };
export function lastOf(g: Mine, snap: Snapshot, facts: Facts, medal: number): Last | null {
  const d = ten([g], snap, facts, medal); if (!d) return null;
  const norm = d.rows[0]?.norm, gaps: Gap[] = [];
  if (norm) {
    if (g.pos < 4 && g.lh10 !== null) gaps.push({ k: 'lh', mine: g.lh10, usual: norm.lh10[1], q: [norm.lh10[0], norm.lh10[2]], n: norm.n, ...quart(g.lh10, norm.lh10) });
    gaps.push({ k: 'gpm', mine: g.gpm, usual: norm.gpm[1], q: [norm.gpm[0], norm.gpm[2]], n: norm.n, ...quart(g.gpm, norm.gpm) });
    if (d.dead.norm) { const u = d.dead.norm.reduce((a, x) => a + x, 0); gaps.push({ k: 'dead', mine: g.dead.length, usual: u, n: norm.n, ...mean(g.dead.length, u, true) }); }
    if (g.pos > 3) { const u = norm.wards[0] + norm.wards[1]; gaps.push({ k: 'wards', mine: g.obs + g.sen, usual: u, n: norm.n, ...mean(g.obs + g.sen, u, false) }); }
  }
  const key = d.keys[0]; if (key?.usual) gaps.push({ k: 'key', id: key.id, by: key.by, mine: key.at, usual: key.usual[1], q: [key.usual[0], key.usual[2]], n: key.n, ...quart(key.at, key.usual, true) });
  const fair = gaps.filter((x) => x.by !== 'any').sort((a, b) => b.z - a.z), best = fair[0], worst = fair[fair.length - 1];
  return { g, d, gaps, best: best && best.z > 0.2 && best.place !== 'same' ? best : null, worst: worst && worst.z < -0.2 && worst.place !== 'same' ? worst : null };
}
