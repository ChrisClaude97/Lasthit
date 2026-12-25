/** The map of the pro matches: where wards go, by moment and part of the map, which camps get blocked and where the farmers stand. */
import { away, campAt, CAMPS, LIFE, place, WHOLE, zoneOf, type Camp } from '../src/map/places';
import type { Block, Moments, Post, Walk, Walks } from '../src/types';
import type { ProPlayer, Step } from './fetch';

export const MOMENTS = [0, 600, 1200, 2100];
/** First neutral creeps: a sentry in the camp before this keeps them from coming out. */
export const FIRST_CAMPS = 60;
const NEAR = 2.6, APART = 5, KEEP = 6, FEW = 8;
interface Ward { m: number; t: number; x: number; y: number; life: number | null }
const read = (m: number, log: string | null | undefined): Ward[] => (log ?? '').split(',').filter(Boolean).map((w) => { const [t, x, y, end] = w.split(':'); return { m, t: Number(t), x: Number(x), y: Number(y), life: end ? Number(end) - Number(t) : null }; }).filter((w) => Number.isFinite(w.x) && Number.isFinite(w.y));
const mid = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? Math.round(s[Math.floor((s.length - 1) / 2)]) : null; };
const round = (v: number, d = 1) => Number(v.toFixed(d)), sum = (v: number[]) => v.reduce((a, b) => a + b, 0);

/** The busiest spots: each one takes the wards within a few steps, and the next one has to be clearly somewhere else. */
export function posts(list: Ward[], keep = KEEP, few = FEW, /** Seconds this ward stays up when nobody breaks it. */ life = 0): Post[] {
  const cells = new Map<string, { x: number; y: number; w: Ward[] }>(), out: Post[] = [], taken: [number, number][] = [];
  for (const w of list) { const x = Math.round(w.x), y = Math.round(w.y), k = `${x}|${y}`, c = cells.get(k); if (c) c.w.push(w); else cells.set(k, { x, y, w: [w] }); }
  while (out.length < keep && cells.size) {
    let best: { x: number; y: number } | null = null, most = 0;
    for (const a of cells.values()) {
      let n = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j <= NEAR * NEAR) n += cells.get(`${a.x + i}|${a.y + j}`)?.w.length ?? 0;
      if (n > most || (n === most && best && (a.x - best.x || a.y - best.y) < 0)) { most = n; best = a; }
    }
    if (!best || most < few) break;
    const at = best, near = [...cells.entries()].filter(([, c]) => Math.hypot(c.x - at.x, c.y - at.y) <= NEAR), w = near.flatMap(([, c]) => c.w); near.forEach(([k]) => cells.delete(k));
    const x = sum(w.map((v) => v.x)) / w.length, y = sum(w.map((v) => v.y)) / w.length;
    if (taken.some(([a, b]) => Math.hypot(a - x, b - y) < APART)) continue;
    taken.push([x, y]); const ends = w.flatMap((v) => (v.life === null ? [] : [v.life]));
    out.push([round(x), round(y), w.length, mid(w.map((v) => v.t))!, mid(ends), ...(life ? [ends.length, ends.filter((v) => v >= life - WHOLE).length] : [])] as Post);
  }
  return out;
}
export function sights(all: Pick<ProPlayer, 'm' | 's' | 'wards' | 'sens'>[], n: number) {
  const of = (rad: boolean, k: 'wards' | 'sens') => all.filter((p) => p.s < 128 === rad).flatMap((p) => read(p.m, p[k]));
  const moments = (list: Ward[], rad: boolean, life: number): Moments => [0, 1, 2, 3, 4].map((ph) => {
    const now = list.filter((w) => MOMENTS.filter((c) => w.t >= c).length === ph);
    return [0, 1, 2].map((z) => { const here = now.filter((w) => zoneOf(w.x, w.y, rad) === z); return { n: here.length, l: posts(here, KEEP, FEW, life) }; });
  });
  const block = (list: Ward[]): Block[] => {
    const by = new Map<string, Ward[]>();
    for (const w of list) if (w.t < FIRST_CAMPS) { const c = campAt(place(w.x, w.y)); if (c) by.set(`${c.side}|${c.camp}`, [...(by.get(`${c.side}|${c.camp}`) ?? []), w]); }
    return [...by].map(([k, w]) => { const [side, camp] = k.split('|'); return [side, camp, new Set(w.map((x) => x.m)).size, posts(w, 2, FEW, LIFE.sen)] as Block; }).filter((b) => b[2] >= Math.max(FEW, n * 0.02) && b[3].length).sort((a, b) => b[2] - a[2]);
  };
  const sen = { r: of(true, 'sens'), d: of(false, 'sens') };
  if (!sen.r.length && !sen.d.length) return {};
  return { vision: { n, r: { obs: moments(of(true, 'wards'), true, LIFE.obs), sen: moments(sen.r, true, LIFE.sen) }, d: { obs: moments(of(false, 'wards'), false, LIFE.obs), sen: moments(sen.d, false, LIFE.sen) } }, blocks: { n, r: block(sen.r), d: block(sen.d) } };
}
/** Beside a camp: close enough to hit its creeps. */
const BESIDE = 2.6, HEAT = 45, BIN = 3;
export function walks(steps: Step[]): Walks {
  const one = (rad: boolean, role: number): Walk | null => {
    const mine = steps.filter((s) => s.rad === rad && s.role === role), games = (won: boolean) => sum(mine.filter((s) => s.x < 0 && s.won === won).map((s) => s.n)), cells = mine.filter((s) => s.x >= 0), n: [number, number] = [games(true), games(false)], all = sum(cells.map((s) => s.n));
    if (!n[0] || !n[1] || !all) return null;
    const share = (won: boolean) => { const c = cells.filter((s) => s.won === won), t = sum(c.map((s) => s.n)); return [0, 1, 2].map((z) => round(sum(c.filter((s) => zoneOf(s.x, s.y, rad) === z).map((s) => s.n)) / t, 4)) as [number, number, number]; };
    const camps = (['r', 'd'] as const).flatMap((side) => (Object.keys(CAMPS[side]) as Camp[]).map((camp) => [side, camp, Math.round(sum(cells.filter((s) => away(place(s.x, s.y), CAMPS[side][camp]) <= BESIDE).map((s) => s.n)) / (n[0] + n[1]))] as ['r' | 'd', string, number])).filter((c) => c[2] >= 2).sort((a, b) => b[2] - a[2]).slice(0, 5);
    const heat = new Map<string, number>(); for (const s of cells) { const k = `${Math.floor(s.x / BIN)}|${Math.floor(s.y / BIN)}`; heat.set(k, (heat.get(k) ?? 0) + s.n); }
    return { n, sec: Math.round(all / (n[0] + n[1])), won: share(true), lost: share(false), camps, heat: [...heat].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, HEAT).map(([k, v]) => { const [x, y] = k.split('|').map(Number); return [x * BIN + (BIN - 1) / 2, y * BIN + (BIN - 1) / 2, round(v / all, 4)]; }) };
  };
  const team = (rad: boolean) => Object.fromEntries([1, 2, 3].flatMap((r) => { const w = one(rad, r); return w ? [[r, w]] : []; }));
  return { r: team(true), d: team(false) };
}
