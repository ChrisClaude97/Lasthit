/**
 * Finds the ranked matches of 7,000 MMR or more, the only ranked ones the guide is made of.
 *
 * OpenDota doesn't say a match's MMR: its average medal stops at 75, and that holds from Divine 5 to the best of the world. Two things do say it:
 *  - Of the matches being watched live Valve gives the real average (/live).
 *  - Of each player OpenDota gives the place on Valve's official leaderboard: the best 5,000 of each part of the world.
 * With the first we measure what MMR each place is worth in that part of the world (`line`), and with the second we rate every other match
 * (`rate`). A player who isn't on the leaderboard counts as LOW, on purpose less than they have, and CARE is taken off everybody, so a
 * doubtful match stays out. Where there are too few live matches to measure, only the ones Valve gave the average of count.
 *
 * Account numbers are needed to ask for the next matches. They are kept locked with the key (`lock`), apart from every number of the guide.
 */
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { FLOOR, WINDOW } from '../src/config';
import { page, secret } from './opendota';

/** [match, start, seconds, Radiant won, MMR at least, part of the world, OpenDota read it whole, ten heroes: five Radiant, five Dire] */
export type High = [number, number, number, 0 | 1, number, string, 0 | 1, number[]];
/** `rank`: place on the leaderboard, 0 when not on it. `at` and `listed`: when it was looked up, and when their matches were. `k`: matches of 7,000 or more they play a day, once known. */
export interface Person { id: number; rank: number; at: number; listed: number; g: string; k?: number }
/** A live match with its real average: which one, where, the average, and the ten places. Nobody can be told from it. */
export interface Sample { m: number; g: string; mmr: number; r: number[]; t: number }
export interface World { people: Map<number, Person>; high: Map<number, High>; samples: Sample[] }

const DAY = 86400, RANKED = 7, ALL_PICK = 22, SHORT = 900, /** The leaderboard ends here. */ LAST = 5000;
/** Which part of the world a server is in. Only where it is sure which leaderboard its players are on. */
const REGIONS: Record<string, [number, number][]> = { eu: [[131, 138], [181, 193], [271, 274], [378, 378], [436, 436], [441, 447]], sea: [[151, 156]] };
export const regionOf = (cluster: number | undefined) => Object.entries(REGIONS).find(([, l]) => l.some(([a, b]) => cluster! >= a && cluster! <= b))?.[0] ?? '';
/** How many points a place is worth: each time it doubles, 268 less. Measured on December 23 in two parts of the world: -387 and -366. */
const SLOPE = -387, CARE = 100, LOW = 6500, /** Live matches needed to measure a part of the world, and known places in each. */ NEEDED = 12, KNOWN = 8;
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
const points = (rank: number, a: number) => a + SLOPE * Math.log(Math.max(rank, 1));
/** What the first place would have by this measure in one part of the world, or null when it can't be told yet. */
export function line(samples: Sample[], g: string): number | null {
  const v = samples.filter((s) => s.g === g && s.r.filter((x) => x > 0).length >= KNOWN).map((s) => s.mmr - SLOPE * mean(s.r.filter((x) => x > 0).map(Math.log))).sort((a, b) => a - b);
  return v.length < NEEDED ? null : v[Math.floor(v.length / 2)] - CARE;
}
/** The least a match can average: `ranks` of its ten players, 0 for the ones not on the leaderboard. */
export function rate(ranks: number[], a: number): number {
  const low = Math.min(LOW, points(LAST, a) - 500); return Math.round(mean(ranks.map((r) => (r > 0 ? Math.max(low, points(r, a)) : low))));
}
/** Each live match against the measure made without it: how many it took for 7k+, and how many of those weren't. */
export function proof(samples: Sample[]) {
  const out = { n: 0, taken: 0, wrong: 0, off: [] as number[] };
  for (const s of samples) { const a = line(samples.filter((x) => x !== s), s.g); if (a === null) continue; const r = rate(s.r, a); out.n++; if (r >= FLOOR) { out.taken++; if (s.mmr < FLOOR) out.wrong++; out.off.push(s.mmr - r); } }
  return out;
}

// ---------- kept between runs

const name = (k: string) => Buffer.from(k, 'hex');
/** Locked with the key: only our own job, which has it, can read it. */
export function lock(text: string): Buffer | null {
  const k = secret('people'); if (!k) return null; const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', name(k), iv), body = Buffer.concat([c.update(gzipSync(text)), c.final()]); return Buffer.concat([iv, c.getAuthTag(), body]);
}
export function unlock(b: Buffer): string | null {
  const k = secret('people'); if (!k) return null;
  try { const d = createDecipheriv('aes-256-gcm', name(k), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])).toString(); } catch { return null; }
}
export const savePeople = (w: World) => lock([...w.people.values()].map((p) => JSON.stringify([p.id, p.rank, p.at, p.listed, p.g, ...(p.k == null ? [] : [Math.round(p.k * 100) / 100])])).join('\n'));
export const readPeople = (b: Buffer): Map<number, Person> => new Map((unlock(b) ?? '').split('\n').filter(Boolean).map((x) => { const [id, rank, at, listed, g, k] = JSON.parse(x); return [id, { id, rank, at, listed, g, ...(k == null ? {} : { k }) }]; }));

// ---------- looking

type Api = { page: typeof page };
interface Seat { account_id?: number | null; hero_id: number }
interface Listed { match_id: number; start_time: number; duration: number; radiant_win: boolean; lobby_type: number; game_mode: number; cluster?: number; version?: number | null; heroes?: Record<string, Seat> | null }
interface Live { match_id: string; lobby_type: number; game_mode: number; average_mmr: number; players?: { account_id?: number }[] }
/** Live matches measured in each part of the world. More would say the same. */
const PLENTY = 120;
/** Days a place is trusted: on the leaderboard, off it. An old "off it" can only leave a match out, never let one in. */
const ON = 20, OFF = 60, /** Matches a day of somebody we know nothing about yet. */ GUESS = 0.5, /** Matches somebody should have by now to be asked about. */ WORTH = 2, /** Nobody is given up: with this they are asked about once a month. */ RARE = 0.07,
  /** Each match has eight or nine people of the leaderboard, so most lists repeat what another one gave. When a round brings fewer new matches than this for each list, twice, the rest isn't worth it. */ YIELD = 0.7, /** Requests at the same time. They still start one by one. */ AT_ONCE = 25;
const old = (p: Person | undefined, now: number) => !p || now - p.at > (p.rank ? ON : OFF) * DAY;
async function each<T>(list: T[], f: (x: T) => Promise<void>) { let i = 0; await Promise.all(Array.from({ length: Math.min(AT_ONCE, list.length) }, async () => { while (i < list.length) await f(list[i++]); })); }

/** Asks for places on the leaderboard. A failed answer is left for another time. */
async function places(w: World, list: [id: number, g: string][], now: number, api: Api) {
  await each(list, async ([id, g]) => {
    try { const x = await api.page<{ leaderboard_rank?: number | null }>(`/players/${id}`), was = w.people.get(id), rank = x.leaderboard_rank ?? 0; w.people.set(id, { ...was, id, rank: rank > LAST ? 0 : rank, at: now, listed: was?.listed ?? 0, g: g || was?.g || '' }); } catch { /* left for another time */ }
  });
}
/** The live matches whose real average Valve gives. The finished ones say where they were played; the others wait for the next run. */
export async function watch(w: World, now: number, api: Api = { page }, most = 60) {
  const live = (await api.page<Live[]>('/live')).filter((g) => g.lobby_type === RANKED && g.game_mode === ALL_PICK && g.average_mmr > 0 && g.players?.length === 10 && g.players.every((p) => p.account_id));
  const known = new Set(w.samples.map((s) => s.m)), fresh = live.filter((g) => !known.has(Number(g.match_id))).sort((a, b) => b.average_mmr - a.average_mmr).slice(0, most); let got = 0;
  await each(fresh, async (g) => {
    let m: { cluster?: number; start_time: number; duration: number; radiant_win: boolean; version?: number | null; players?: { hero_id: number; player_slot: number }[] };
    try { m = await api.page(`/matches/${g.match_id}`); } catch { return; }
    const r = regionOf(m.cluster), ids = g.players!.map((p) => p.account_id!);
    const ten = m.players?.filter((p) => p.hero_id).sort((a, b) => a.player_slot - b.player_slot).map((p) => p.hero_id) ?? [];
    if (g.average_mmr >= FLOOR && ten.length === 10 && m.duration >= SHORT) w.high.set(Number(g.match_id), [Number(g.match_id), m.start_time, m.duration, m.radiant_win ? 1 : 0, g.average_mmr, r, m.version ? 1 : 0, ten]);
    if (!r || w.samples.filter((s) => s.g === r).length >= PLENTY) return;
    await places(w, ids.filter((id) => old(w.people.get(id), now)).map((id) => [id, r]), now, api); const ranks = ids.map((id) => w.people.get(id)); if (ranks.some((p) => !p)) return;
    w.samples.push({ m: Number(g.match_id), g: r, mmr: g.average_mmr, r: ranks.map((p) => p!.rank), t: m.start_time }); got++;
  });
  return { live: live.length, got };
}
/**
 * Goes from the players on the leaderboard to their matches, and from those to the other players in them, until `budget` requests are used up
 * or there is nobody left worth asking about. `since`: nothing older. `save` is called now and then, so a job that stops loses little.
 */
export async function crawl(w: World, since: number, now: number, budget: number, save: () => void, api: Api = { page }, end = Infinity) {
  const open = new Map<number, { h: High; who: number[] }>(), lines = Object.fromEntries(Object.keys(REGIONS).map((g) => [g, line(w.samples, g)])); let used = 0, before = w.high.size, turn = 0, dry = 0; const tried = new Set<number>(), had = new Map<Person, [ids: number[], days: number]>(); const out = () => used >= budget || Date.now() > end;
  /** Known places of a match: how many are on the leaderboard, and how many haven't been looked up. */
  const look = (who: number[]) => { let on = 0, asked = 0; for (const id of who) { const p = id ? w.people.get(id) : undefined; if (!id) continue; if (old(p, now)) asked++; else if (p!.rank) on++; } return { on, asked }; };
  const settle = () => {
    for (const [id, x] of open) {
      const a = lines[x.h[5]]!, r = rate(x.who.map((i) => { const p = w.people.get(i); return p && !old(p, now) ? p.rank : 0; }), a);
      if (r >= FLOOR) { x.h[4] = r; w.high.set(id, x.h); open.delete(id); continue; }
      // Even with everybody not looked up yet among the first hundred it wouldn't get there.
      const best = rate(x.who.map((i) => { const p = w.people.get(i); return !i ? 0 : p && !old(p, now) ? p.rank : 100; }), a); if (best < FLOOR) open.delete(id);
    }
  };
  while (!out()) {
    // First the ones who should bring most: by how much they play and how long ago they were asked about.
    const due = dry >= 2 ? [] : [...w.people.values()].filter((p) => p.rank && lines[p.g] != null && !tried.has(p.id)).map((p) => [(p.k ?? GUESS) * Math.min(WINDOW, (now - Math.max(p.listed, since)) / DAY), p] as const).filter((x) => x[0] >= WORTH)
      .sort((a, b) => b[0] - a[0] || a[1].rank - b[1].rank).slice(0, Math.min(60, Math.floor((budget - used) / 2))).map((x) => x[1]); due.forEach((p) => tried.add(p.id)); let seen = 0;
    const stale = due.filter((p) => old(p, now)); used += stale.length; await places(w, stale.map((p) => [p.id, p.g]), now, api);
    used += due.length; await each(due.map((p) => w.people.get(p.id)!), async (p) => {
      const days = Math.ceil(Math.min((now - since) / DAY, p.listed ? (now - p.listed) / DAY + 1 : Infinity)); let list: Listed[];
      try { list = await api.page<Listed[]>(`/players/${p.id}/matches?lobby_type=${RANKED}&game_mode=${ALL_PICK}&date=${days}&${['heroes', 'start_time', 'duration', 'radiant_win', 'cluster', 'version'].map((x) => `project=${x}`).join('&')}`); } catch { return; }
      p.listed = now; had.set(p, [list.map((m) => Number(m.match_id)), days]);
      for (const m of list) {
        const id = Number(m.match_id), g = regionOf(m.cluster); if (w.high.has(id) || open.has(id) || m.start_time < since || m.duration < SHORT || lines[g] == null) continue;
        const seats = Object.entries(m.heroes ?? {}).sort((a, b) => Number(a[0]) - Number(b[0])).map((x) => x[1]); if (seats.length !== 10 || seats.some((x) => !x.hero_id)) continue;
        seen++; open.set(id, { h: [id, m.start_time, m.duration, m.radiant_win ? 1 : 0, 0, g, m.version ? 1 : 0, seats.map((x) => x.hero_id)], who: seats.map((x) => x.account_id ?? 0) });
      }
    });
    if (due.length) dry = seen < due.length * YIELD ? dry + 1 : 0;
    settle();
    // Who is worth asking about: the ones who play most with people on the leaderboard. At the start, when few are known, anybody who does.
    const few = [...w.people.values()].filter((p) => p.rank).length < 300;
    const weight = new Map<number, number>(), where = new Map<number, string>();
    for (const x of open.values()) { const { on } = look(x.who); if (on < (few ? 1 : 2)) continue; for (const id of x.who) if (id && old(w.people.get(id), now)) { weight.set(id, (weight.get(id) ?? 0) + on * on); where.set(id, x.h[5]); } }
    const next = [...weight].filter((x) => x[1] >= (few ? 1 : 9)).sort((a, b) => b[1] - a[1]).slice(0, Math.min(400, budget - used));
    used += next.length; await places(w, next.map(([id]) => [id, where.get(id)!]), now, api); settle();
    if (++turn % 8 === 0) save();
    if (!due.length && !next.length) break;
  }
  for (const [p, [ids, days]] of had) { const x = w.people.get(p.id); if (x) x.k = Math.max(RARE, ids.filter((id) => w.high.has(id)).length / Math.max(1, days)); }
  save(); return { used, more: w.high.size - before, open: open.size };
}
/** How often each one plays, from the matches read whole: `times` of each person in them, and which part of a month of matches they are. Only for who hasn't a better number. */
export function habits(w: World, times: Map<number, number>, part: number) {
  if (part <= 0) return; for (const p of w.people.values()) if (p.rank && p.k == null) { const n = times.get(p.id) ?? 0; p.k = Math.max(RARE, n / part / WINDOW); }
}
/** The matches that are still recent enough. */
export function forget(w: World, since: number) {
  for (const [id, h] of w.high) if (h[1] < since) w.high.delete(id);
  w.samples = w.samples.filter((s) => s.t >= since);
}
