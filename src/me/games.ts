/**
 * Brings somebody's ranked games from OpenDota to their own device and asks OpenDota to read whole the ones it has not read yet.
 * The device asks by itself: our server never sees the games, only the counts of each ten (src/me/general.ts). No React here, so tests can run it.
 */
import { readMine, TEN, type Mine, type RawMatch } from '../ten';
import type { Facts } from '../ten';
import type { Block, Mark, Slips } from './general';

export const OPENDOTA = 'https://api.opendota.com/api';
interface Listed { match_id: number; start_time: number; duration: number; game_mode: number; lobby_type?: number; version: number | null; /** The hero they played and whether they won. Lists kept by an earlier LastHit don't have them. */ h?: number; w?: boolean; /** Kills, deaths, assists, last hits, damage to heroes and to towers: what the end of the game shows. */ e?: [k: number, d: number, a: number, cs: number, hd: number, td: number] }
type Told = Listed & { kills?: number | null; deaths?: number | null; assists?: number | null; last_hits?: number | null; hero_damage?: number | null; tower_damage?: number | null; hero_id?: number; player_slot?: number; radiant_win?: boolean | null };
/** What stays on the device. `games`: the last one, whole, and the ones read since it was last counted. `done`: games already counted. `marks`: the ones of the block that is not full yet, a line of numbers each. `blocks`: the general summaries. `from`: the first second that counts. `asked`: when each match was last asked for. */
export interface Kept { v: 2; id: number; medal: number; at: number; list: Listed[]; games: Mine[]; done: number[]; marks: Mark[]; blocks: Block[]; slips: Slips; from: number; bad: number[]; asked: Record<string, number>; /** Matches they already gave for the numbers. */ given?: number[]; /** The position of each game of the last ten, by match. */ pos?: Record<string, number>; /** The ones they corrected by hand: they win over the ones read. */ fix?: Record<string, number> }
export const empty = (id: number): Kept => ({ v: 2, id, medal: 0, at: 0, list: [], games: [], done: [], marks: [], blocks: [], slips: {}, from: 0, bad: [], asked: {} });
/** What an earlier LastHit kept: ten games whole, without the fights or the last hits of each stretch. They are read again. */
export const kept = (x: Partial<Kept> | null, id: number): Kept => (x?.id !== id ? empty(id) : x.v === 2 ? { ...empty(id), ...x } : { ...empty(id), medal: x.medal ?? 0, list: x.list ?? [], given: x.given });
/** What the page says while there is something missing. `last`: the game of the summary. `late`: they have played another one since. `wait`: still being read. `lost`: the replay is gone, so nobody can read them. `have`: games counted for the next general summary. */
/** Their last ten ranked games of this patch, the newest first, read whole or not. */
export const latest = (k: Kept, since: number) => k.list.filter((x) => fair(x) && x.start_time >= since && x.h !== undefined && x.w !== undefined).sort((a, b) => b.start_time - a.start_time).slice(0, TEN);
/** The position they played in a game: the one they corrected, or the one read. 0: not known. */
export const posOf = (k: Kept, m: number) => k.fix?.[m] ?? k.games.find((g) => g.m === m)?.pos ?? k.marks.find((x) => x.m === m)?.p ?? k.pos?.[m] ?? 0;
export interface State { last: Mine | null; late: boolean; have: number; wait: number; lost: number; /** Their games are not public, or there are none. */ none: boolean; /** They have ranked games, but none of this patch. */ few: boolean; /** OpenDota has answered at least once. */ seen: boolean }

const HOUR = 3600, /** Valve keeps replays about two weeks. */ REPLAY = 13 * 24 * HOUR, AGAIN = 6 * HOUR, /** Ranked games in the list: it takes one request, with forty or with a hundred. */ LOOK = 100, /** A block waits this long for a game that OpenDota is reading. */ HOLD = 48 * HOUR;
/** Requests to read a match at each visit: each one counts as ten of the free ones of that connection. */
export const ASKS = 5;
/** Matches read at each visit. */
export const READS = 12;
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
/** Their ranked games that count and are not here yet, the newest first. `since`: when the patch of the numbers came out. Games of an earlier one are never compared with them. */
function plan(k: Kept, now: number, since: number) {
  const have = new Set([...k.done, ...k.games.map((g) => g.m)]), gone = (x: Listed) => x.version == null && now - x.start_time > REPLAY, all = k.list.filter((x) => fair(x) && x.start_time >= Math.max(since, k.from) && !k.bad.includes(x.match_id)).sort((a, b) => b.start_time - a.start_time), todo = all.filter((x) => !have.has(x.match_id));
  return { all, unread: todo.filter((x) => x.version == null && !gone(x)), ready: todo.filter((x) => x.version != null), lost: todo.filter(gone).length };
}
/** Whether a game from before second `t` can still come in: the block of ten waits for it, two days at most. */
export const held = (k: Kept, now: number, since: number) => (t: number) => { const p = plan(k, now, since); return p.ready.some((x) => x.start_time < t) || p.unread.some((x) => x.start_time < t && now - x.start_time < HOLD); };
export function stateOf(k: Kept, now: number, since: number): State {
  const p = plan(k, now, since), last = k.games.filter((g) => g.t >= since).reduce<Mine | null>((a, g) => (!a || g.t > a.t ? g : a), null);
  return { last, late: !!last && [...p.unread, ...p.ready].some((x) => x.start_time > last.t), have: k.marks.filter((x) => x.t >= since).length, wait: p.unread.length + p.ready.length, lost: p.lost, none: k.at > 0 && !k.list.some(fair), few: !p.all.length, seen: k.at > 0 };
}
/** Why there is no summary yet. `few`: this account has no ranked game of the patch that can be read. */
export const whyNot = (s: State | null, busy: boolean): 'none' | 'wait' | 'few' | 'reading' => (s?.none ? 'none' : !s?.seen || busy ? 'reading' : s.wait > 0 ? 'wait' : s.few || s.lost ? 'few' : 'reading');
/** The Steam name and medal of an account, as OpenDota shows them to anybody. Only to be put on the screen: it is not kept anywhere. */
export async function whose(ask: Ask, id: number): Promise<{ name: string; medal: number } | null> {
  const x = await ask<{ rank_tier?: number | null; profile?: { personaname?: unknown } }>(`/players/${id}`), name = x.profile?.personaname; return typeof name === 'string' && name.trim() ? { name: name.trim().slice(0, 40), medal: Math.floor((x.rank_tier ?? 0) / 10) } : null;
}
/** How long until it is worth looking again: a few minutes while OpenDota reads, a quarter of an hour before the first summary, and half an hour after it, less than a game takes. */
export const pause = (k: Kept, now: number, since: number) => (k.at && stateOf(k, now, since).wait > 0 ? 150 : k.games.length ? HOUR / 2 : HOUR / 4);
/** One visit. It gives back what to keep, also when something failed half way: nothing read is read twice. `save` runs after each step. */
export async function visit(k: Kept, ask: Ask, facts: Facts, now: number, since: number, save: (k: Kept) => void): Promise<Kept> {
  let next = { ...k }; const put = (x: Partial<Kept>) => { next = { ...next, ...x }; save(next); };
  const me = await ask<{ rank_tier?: number | null }>(`/players/${k.id}`), fields = ['start_time', 'duration', 'game_mode', 'lobby_type', 'version', 'hero_id', 'player_slot', 'radiant_win', 'kills', 'deaths', 'assists', 'last_hits', 'hero_damage', 'tower_damage'].map((f) => `project=${f}`).join('&');
  const told = await ask<Told[]>(`/players/${k.id}/matches?lobby_type=7&limit=${LOOK}&${fields}`);
  const list = (Array.isArray(told) ? told : []).map(({ match_id, start_time, duration, game_mode, version, hero_id, player_slot, radiant_win, kills: k, deaths: d, assists: a, last_hits: cs, hero_damage: hd, tower_damage: td }): Listed => ({ match_id, start_time, duration, game_mode, version: version ?? null, ...(hero_id && player_slot !== undefined && typeof radiant_win === 'boolean' ? { h: hero_id, w: player_slot < 128 === radiant_win } : {}), ...(k != null && d != null && a != null && cs != null && hd != null && td != null ? { e: [k, d, a, cs, hd, td] } : {}) }));
  // The first general summary is made of the last ten games that can be read. From there on, every game counts. After a new patch, every game of it.
  const first = list.filter((x) => fair(x) && x.start_time >= since && (x.version != null || now - x.start_time <= REPLAY)).sort((a, b) => b.start_time - a.start_time)[TEN - 1];
  put({ medal: Math.floor((me.rank_tier ?? 0) / 10), at: now, list, from: next.from >= since ? next.from : next.from ? since : first?.start_time ?? since });
  // First the ones nobody has read: their replays run out.
  const p = plan(next, now, since); let sent = 0;
  for (const x of p.unread) if (sent < ASKS && now - (next.asked[x.match_id] ?? 0) > AGAIN) { sent++; await ask(`/request/${x.match_id}`, 'POST'); put({ asked: { ...Object.fromEntries(Object.entries(next.asked).filter(([, t]) => now - t < REPLAY)), [x.match_id]: now } }); }
  // Everything up to their last game is already in the account's summary: that one is read again, only to show it.
  const top = Math.max(0, ...next.games.map((g) => g.t)), seen = !p.ready.length && list.filter((x) => fair(x) && x.version != null && x.start_time >= since && x.start_time < next.from && x.start_time > top && !next.bad.includes(x.match_id)).sort((a, b) => b.start_time - a.start_time)[0];
  if (seen) { const g = await ask<RawMatch>(`/matches/${seen.match_id}`).then((m) => readMine(m, k.id, facts), (e) => { if (e instanceof Gone) return 'other' as const; throw e; }); put(typeof g === 'string' ? { bad: [...next.bad, seen.match_id].slice(-LOOK) } : { games: [g], done: [...next.done, g.m] }); }
  // The game they just finished, and then the rest in the order they were played.
  for (const x of [...p.ready.slice(0, 1), ...p.ready.slice(1).reverse()].slice(0, READS)) {
    const g = await ask<RawMatch>(`/matches/${x.match_id}`).then((m) => readMine(m, k.id, facts), (e) => { if (e instanceof Gone) return 'other' as const; throw e; });
    // Read without its record of deaths or purchases: two days later nobody waits for it any more.
    if (g === 'other' || (g === 'unread' && now - x.start_time > HOLD)) put({ bad: [...next.bad, x.match_id].slice(-LOOK) }); else if (g !== 'unread') put({ games: [...next.games, next.fix?.[g.m] ? { ...g, pos: next.fix[g.m] } : g] });
  }
  // On another device the games already counted in the account are not read again, only the position of the ones on the list of ten.
  for (const x of latest(next, since)) {
    if (x.version == null || posOf(next, x.match_id) || next.pos?.[x.match_id] === 0 || next.bad.includes(x.match_id)) continue;
    const g = await ask<RawMatch>(`/matches/${x.match_id}`).then((m) => readMine(m, k.id, facts), (e) => { if (e instanceof Gone) return 'other' as const; throw e; }); put({ pos: { ...next.pos, [x.match_id]: typeof g === 'string' ? 0 : g.pos } });
  }
  return next;
}
