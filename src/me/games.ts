/**
 * Brings somebody's ranked games from OpenDota to their own device, asks OpenDota to read whole the ones it has not read yet, and
 * says which ten make the summary. The device asks by itself: our server never sees the games. No React here, so tests can run it.
 */
import { readMine, TEN, type Mine, type RawMatch } from '../ten';
import type { Facts } from '../ten';

export const OPENDOTA = 'https://api.opendota.com/api';
interface Listed { match_id: number; start_time: number; duration: number; game_mode: number; lobby_type?: number; version: number | null; /** The hero they played and whether they won. Lists kept by an earlier LastHit don't have them. */ h?: number; w?: boolean }
type Told = Listed & { hero_id?: number; player_slot?: number; radiant_win?: boolean | null };
/** What stays on the device. `set`: the games of the summary on screen. `asked`: when each match was last asked for. */
export interface Kept { id: number; medal: number; at: number; list: Listed[]; games: Mine[]; bad: number[]; asked: Record<string, number>; set: number[]; /** Matches they already gave for the numbers. */ given?: number[] }
export const empty = (id: number): Kept => ({ id, medal: 0, at: 0, list: [], games: [], bad: [], asked: {}, set: [] });
/** What the page says while there is something missing. `fresh`: ranked games since the last summary. `wait`: still being read. `lost`: the replay is gone, so nobody can read them. */
export interface State { set: Mine[]; fresh: number; /** Ranked games of this patch that can be read, up to ten. */ have: number; wait: number; lost: number; /** Their games are not public, or there are none. */ none: boolean; /** OpenDota has answered at least once. */ seen: boolean }

const HOUR = 3600, /** Valve keeps replays about two weeks. */ REPLAY = 13 * 24 * HOUR, AGAIN = 6 * HOUR, /** Ranked games in the list: it takes one request, with forty or with a hundred. */ LOOK = 100;
/** Fewer readable games than this are not worth a summary. */
export const LEAST = 5;
/** Requests to read a match at each visit: each one counts as ten of the free ones of that connection. */
export const ASKS = 5;
export type Ask = <T>(path: string, method?: 'GET' | 'POST') => Promise<T>;
export class Busy extends Error {}
/** OpenDota has no such match. */
export class Gone extends Error {}
/** Asks OpenDota. It gives every internet connection some free requests a day and a minute. */
export const openDota = (get: typeof fetch): Ask => async (path, method = 'GET') => {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 40_000);
  try { const r = await get(`${OPENDOTA}${path}`, { method, signal: stop.signal, credentials: 'omit' }); if (r.status === 429) throw new Busy('busy'); if (r.status === 404) throw new Gone('gone'); if (!r.ok) throw new Error(`opendota ${r.status}`); return await r.json(); } finally { clearTimeout(timer); }
};
const fair = (x: Listed) => x.game_mode === 22 && x.duration >= 900;
/** The ones the next summary is made of: the newest ten since the last one that are read or can still be. `since`: when the patch of the numbers came out. Games of an earlier one are never compared with them. */
function plan(k: Kept, now: number, since: number) {
  const set = k.games.filter((g) => k.set.includes(g.m) && g.t >= since), last = Math.max(0, ...set.map((g) => g.t)), all = k.list.filter((x) => fair(x) && x.start_time >= since && !k.bad.includes(x.match_id)).sort((a, b) => b.start_time - a.start_time), fresh = all.filter((x) => x.start_time > last);
  const have = new Set(k.games.map((g) => g.m)), ready = (x: Listed) => have.has(x.match_id) || x.version != null, gone = (x: Listed) => !ready(x) && now - x.start_time > REPLAY;
  const due = !set.length || fresh.length >= TEN, target = fresh.filter((x) => !gone(x)).slice(0, TEN); return { set, fresh, due, target, unread: target.filter((x) => !ready(x)), missing: target.filter((x) => ready(x) && !have.has(x.match_id)), lost: fresh.slice(0, TEN).filter(gone).length };
}
export function stateOf(k: Kept, now: number, since: number): State {
  const p = plan(k, now, since); return { set: p.set, have: p.target.length, fresh: p.set.length ? p.fresh.length : 0, wait: p.unread.length + (p.due ? p.missing.length : 0), lost: p.lost, none: k.at > 0 && !k.list.some(fair), seen: k.at > 0 };
}
/** Why there is no summary yet. `few`: this account has fewer readable ranked games of the patch than it takes. */
export const whyNot = (s: State | null, busy: boolean): 'none' | 'wait' | 'few' | 'reading' => (s?.none ? 'none' : !s?.seen || busy ? 'reading' : s.wait > 0 ? 'wait' : s.have < LEAST ? 'few' : 'reading');
/** The Steam name and medal of an account, as OpenDota shows them to anybody. Only to be put on the screen: it is not kept anywhere. */
export async function whose(ask: Ask, id: number): Promise<{ name: string; medal: number } | null> {
  const x = await ask<{ rank_tier?: number | null; profile?: { personaname?: unknown } }>(`/players/${id}`), name = x.profile?.personaname; return typeof name === 'string' && name.trim() ? { name: name.trim().slice(0, 40), medal: Math.floor((x.rank_tier ?? 0) / 10) } : null;
}
/** Games of the summary read by an earlier LastHit, which did not keep how each death came. */
const old = (k: Kept) => k.games.filter((g) => k.set.includes(g.m) && g.how === undefined);
/** How long until it is worth looking again: a few minutes while OpenDota reads, a quarter of an hour before the first summary, three hours after it. */
export const pause = (k: Kept, now: number, since: number) => (old(k).length ? 60 : k.at && stateOf(k, now, since).wait > 0 ? 150 : k.set.length ? 3 * HOUR : HOUR / 4);
/** One visit. It gives back what to keep, also when something failed half way: nothing read is read twice. `save` runs after each step. */
export async function visit(k: Kept, ask: Ask, facts: Facts, now: number, since: number, save: (k: Kept) => void): Promise<Kept> {
  let next = { ...k }; const put = (x: Partial<Kept>) => { next = { ...next, ...x }; save(next); };
  const me = await ask<{ rank_tier?: number | null }>(`/players/${k.id}`), fields = ['start_time', 'duration', 'game_mode', 'lobby_type', 'version', 'hero_id', 'player_slot', 'radiant_win'].map((f) => `project=${f}`).join('&');
  const list = await ask<Told[]>(`/players/${k.id}/matches?lobby_type=7&limit=${LOOK}&${fields}`);
  put({ medal: Math.floor((me.rank_tier ?? 0) / 10), at: now, list: (Array.isArray(list) ? list : []).map(({ match_id, start_time, duration, game_mode, version, hero_id, player_slot, radiant_win }) => ({ match_id, start_time, duration, game_mode, version: version ?? null, ...(hero_id && player_slot !== undefined && typeof radiant_win === 'boolean' ? { h: hero_id, w: player_slot < 128 === radiant_win } : {}) })) });
  // First the ones nobody has read: their replays run out.
  const p = plan(next, now, since); let sent = 0;
  for (const x of p.unread) if (sent < ASKS && now - (next.asked[x.match_id] ?? 0) > AGAIN) { sent++; await ask(`/request/${x.match_id}`, 'POST'); put({ asked: { ...next.asked, [x.match_id]: now } }); }
  // The summary on screen gets what this version adds. A game that can no longer be read stays as it was.
  for (const g of old(next)) { const x = await ask<RawMatch>(`/matches/${g.m}`).then((m) => readMine(m, k.id, facts), (e) => { if (e instanceof Gone) return 'other' as const; throw e; }); put({ games: next.games.map((y) => (y.m === g.m ? (typeof x === 'string' ? { ...y, how: null } : x) : y)) }); }
  // The game they just finished doesn't wait for the other nine: it has its own page against their medal.
  const top = next.list.filter((x) => fair(x) && x.start_time >= since && !next.bad.includes(x.match_id)).sort((a, b) => b.start_time - a.start_time)[0];
  if (!p.due && top?.version != null && !next.games.some((g) => g.m === top.match_id)) { const g = await ask<RawMatch>(`/matches/${top.match_id}`).then((m) => readMine(m, k.id, facts), (e) => { if (e instanceof Gone) return 'other' as const; throw e; }); if (g === 'other') put({ bad: [...next.bad, top.match_id] }); else if (g !== 'unread') put({ games: [...next.games, g] }); }
  if (!p.due) return next;
  for (const x of p.missing) {
    const g = await ask<RawMatch>(`/matches/${x.match_id}`).then((m) => readMine(m, k.id, facts), (e) => { if (e instanceof Gone) return 'other' as const; throw e; });
    if (g === 'other') put({ bad: [...next.bad, x.match_id] }); else if (g !== 'unread') put({ games: [...next.games, g] });
  }
  const q = plan(next, now, since), ready = q.target.filter((x) => next.games.some((g) => g.m === x.match_id));
  if (!q.unread.length && !q.missing.length && ready.length >= LEAST) { const set = ready.map((x) => x.match_id); put({ set, games: next.games.filter((g) => set.includes(g.m)), asked: Object.fromEntries(Object.entries(next.asked).filter(([, t]) => now - t < REPLAY)) }); }
  return next;
}
