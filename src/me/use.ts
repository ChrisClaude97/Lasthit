/** Their games on this device: read once, shared by the pages that show them, and looked at again now and then while LastHit is open. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useServer } from '../creators/api';
import { heroes, items, purposes, useStore } from '../store';
import { ownOf, type Own } from '../draft/five';
import { corrected, endOf, join, markOf, savedFrom, savedOf, settle } from './general';
import { lately } from './latest';
import { empty, Busy, held, kept as shelf, openDota, pause, stateOf, visit, whose, type Kept } from './games';
import { judge, type Judged } from './match';

/** Each Dota account has its own drawer on this device. The first versions kept only one, without its number in the name. */
const OLD = 'lh.games', keyOf = (id: number) => `${OLD}.${id}`, HALF = 1_800_000;
interface Now { kept: Kept | null; busy: boolean; fail: 'busy' | 'net' | null; /** What the server answered the last time: how many general summaries the account has there, of how many games, and since when. `no`: it didn't answer. */ there: There | 'no' | null }
export interface There { id: number; n: number; games: number; at: number | null }
let now: Now = { kept: null, busy: false, fail: null, there: null }, run = 0, tries = 0; const last = new Map<number, number>(), /** Whose games are being read right now. */ reading = new Set<number>(); const ears = new Set<() => void>();
const set = (x: Partial<Now>) => { now = { ...now, ...x }; ears.forEach((f) => f()); }, hear = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
const save = (k: Kept) => { set({ kept: k }); AsyncStorage.setItem(keyOf(k.id), JSON.stringify(k)).catch(() => {}); };
const drawer = async (id: number): Promise<Kept | null> => {
  const mine = await AsyncStorage.getItem(keyOf(id)).catch(() => null); if (mine) return JSON.parse(mine);
  const v = await AsyncStorage.getItem(OLD).catch(() => null), old: Kept | null = JSON.parse(v ?? 'null'); if (old?.id !== id) return null;
  await AsyncStorage.setItem(keyOf(id), v!).then(() => AsyncStorage.removeItem(OLD)).catch(() => {}); return old;
};
async function open(id: number) {
  if (now.kept?.id === id) return now.kept;
  const k = shelf(await drawer(id), id); set({ kept: k, busy: reading.has(id), fail: null }); return k;
}
type Call = ReturnType<typeof useServer>['call']; const PATH = '/api/steam/tens';
/** The general summaries in their account. `end`: the last second that the account's copy covers, once it is known. */
let server: Call | null = null, cloud: { id: number; end: number } | null = null, going: Promise<boolean> | null = null;
/** Who is signed in. Somebody else: what the account has is asked again. */
let owner: string | null = null; const as = (call: Call, name: string | null) => { server = call; if (owner !== name) { owner = name; cloud = null; now = { ...now, there: null }; } };
/** The account's copy, as it is now: it counts here too. */
const got = (id: number, name: string | null) => (x: { kept: unknown; at?: number | null }) => { if (now.kept?.id !== id || owner !== name) return; const s = savedFrom(x.kept), k = join(now.kept, s), b = s?.blocks ?? []; cloud = { id, end: endOf(b) }; set({ there: { id, n: b.length, games: b.reduce((a, y) => a + y.n, 0), at: x.at ?? null } }); if (k !== now.kept) save(k); };
const talk = (x: Promise<unknown>) => (going = x.then(() => true, () => { set({ there: 'no' }); return false; }).finally(() => { going = null; }));
/** Once each time the app opens: what the account has comes down before anything is counted here. Without an answer this device goes on alone, and asks the next time it looks. */
const pull = async (id: number) => { while (going) await going; if (server && cloud?.id !== id && now.kept?.id === id) await talk(server<{ kept: unknown }>('GET', `${PATH}?id=${id}`).then(got(id, owner))); };
/** Ten more games: their counts go up. If another device got there first, its copy comes down instead, and what goes on from it goes up. */
async function push(id: number) {
  for (let i = 0; i < 2; i++) { const k = now.kept; if (!server || going || now.busy || cloud?.id !== id || k?.id !== id || endOf(k.blocks) <= cloud.end) return; if (!(await talk(server<{ kept: unknown }>('POST', PATH, { id, was: cloud.end, ...savedOf(k) }).then(got(id, owner))))) return; }
}
/** Looks for new games. `soon`: they asked, so it doesn't wait for its hour. */
export async function look(id: number, since: number, soon = false) {
  const mine = ++run; await open(id).catch(() => {}); await pull(id); await push(id); const k = now.kept?.id === id ? now.kept : empty(id); if (reading.has(id) || mine !== run) return;
  // A list kept by an earlier LastHit doesn't say how each game ended: it is asked again right away.
  const old = k.at > 0 && k.list.length > 0 && !k.list.some((x) => x.e); if (!soon && !old && (Date.now() - (last.get(id) ?? 0) < 60_000 || Date.now() / 1000 - k.at < pause(k, Date.now() / 1000, since))) return;
  last.set(id, Date.now()); reading.add(id); set({ busy: true, fail: null }); const end = (x: Partial<Now>) => { reading.delete(id); if (now.kept?.id === id || !now.kept) set({ busy: false, ...x }); };
  try { await visit(k, openDota(fetch), { heroes, items, purposes }, Math.floor(Date.now() / 1000), since, (x) => { if (now.kept?.id === id) save(x); }); end({}); }
  catch (e) { end({ fail: e instanceof Busy ? 'busy' : 'net' }); }
}
/** They correct the position of a game: what depends on it is counted again, reading the game once more if it is not here whole. */
export function fixPos(m: number, pos: number, since: number) { const k = now.kept; if (!k) return; const next = corrected(k, m, pos); save(next); if (next.done.length < k.done.length && !next.games.some((g) => g.m === m)) look(k.id, since, true); }
/** Whoever opens their summary has probably just played: it looks now, unless it did three minutes ago. */
export const lookNow = (id: number, since: number) => { if (Date.now() / 1000 - (now.kept?.id === id ? now.kept.at : 0) > 180) look(id, since, true); };
/** One account disconnected: nothing of it stays here either. The other ones are not touched. */
export function forget(id: number) { if (now.kept?.id === id) { run++; cloud = null; now = { kept: null, busy: false, fail: null, there: null }; set({}); } last.delete(id); drawer(id).then(() => AsyncStorage.removeItem(keyOf(id))).catch(() => {}); }
const who = new Map<number, Promise<{ name: string; medal: number } | null>>();
/** The Steam name of the connected account, asked again each time the app opens: we don't keep it. */
export function useWhose(id: number) {
  const [is, setIs] = useState<{ id: number; name: string; medal: number } | null>(null);
  useEffect(() => { let on = true; if (!who.has(id)) who.set(id, whose(openDota(fetch), id).catch(() => { who.delete(id); return null; })); who.get(id)!.then((x) => { if (on) setIs(x && { id, ...x }); }); return () => { on = false; }; }, [id]);
  return is?.id === id ? is : null;
}
/** What this device knows about the games of whoever is signed in. It keeps itself up to date while a page that uses it is open. */
export function useGames() {
  const { me, call } = useServer(), { full, needAll, snap } = useStore(), x = useSyncExternalStore(hear, () => now, () => now), id = me?.steam ? me.dota ?? null : null, gift = !!me?.gift, name = me?.name ?? null, kept = id && x.kept?.id === id ? x.kept : null, since = snap.patch.since;
  useEffect(() => { if (id && !full) needAll(); }, [id, full, needAll]);
  useEffect(() => { if (!id || !full) return; as(call, name); look(id, since); const t = setInterval(() => look(id, since), HALF); return () => clearInterval(t); }, [id, full, since, call, name]);
  // While OpenDota reads their games, the page looks again by itself for half an hour: nobody has to come back or press anything.
  const wait = kept && !x.busy && x.fail !== 'busy' && stateOf(kept, Math.floor(Date.now() / 1000), since).wait > 0 ? kept.at : 0;
  useEffect(() => { if (!id || !full || !wait || tries >= 12) return; const t = setTimeout(() => { tries++; look(id, since); }, Math.max(5000, (wait + 152) * 1000 - Date.now())); return () => clearTimeout(t); }, [id, full, since, wait]);
  // With their permission, only the numbers of the matches go, once each.
  const give = gift && kept ? kept.done.filter((m) => !(kept.given ?? []).includes(m)).slice(-10).join() : '';
  useEffect(() => { if (!give || !id) return; const list = give.split(',').map(Number); call('POST', '/api/steam/games', { matches: list }).then(() => { if (now.kept?.id === id) save({ ...now.kept, given: [...(now.kept.given ?? []), ...list].slice(-200) }); }).catch(() => {}); }, [give, call, id]);
  // Each game that comes in is counted once, with the numbers of today, and only the last one stays whole.
  useEffect(() => {
    if (!kept || !full || x.busy) return; const facts = { heroes, items, purposes }, at = Math.floor(Date.now() / 1000), y = settle(kept, (g) => markOf(judge(g, snap, facts, kept.medal)), since, snap.patch.latest, held(kept, at, since)); if (y !== kept) save(y);
  }, [kept, full, x.busy, snap, since]);
  const end = kept ? endOf(kept.blocks) : 0; useEffect(() => { if (id && end) { as(call, name); push(id); } }, [id, end, x.busy, call, name]);
  return useMemo(() => {
    const state = kept ? stateOf(kept, Math.floor(Date.now() / 1000), since) : null, last: Judged | null = state?.last && full ? judge(state.last, snap, { heroes, items, purposes }, kept!.medal) : null, blocks = kept?.blocks ?? [];
    return { id, kept, ten: kept ? lately(kept, snap, since) : null, state, busy: x.busy, fail: x.fail, last, there: x.there === 'no' || x.there?.id === id ? x.there : null, block: blocks[blocks.length - 1] ?? null, before: blocks[blocks.length - 2] };
  }, [id, kept, x.busy, x.fail, x.there, full, snap, since]);
}
/** LastHit's own mistakes with this hero in this position on this device, and out of how many games with its suggestion. */
export function useSlip(hero: number, pos: number): [number, number] | null { const x = useSyncExternalStore(hear, () => now, () => now), id = useServer().me?.dota; useMedal(); return (id && x.kept?.id === id && x.kept.slips?.[`${hero}:${pos}`]) || null; }
let asked = 0;
/** The medal of the connected account, 1 to 8, out of what this device already has: it asks nobody. null: not known. */
export function useMedal(): number | null {
  const { me } = useServer(), x = useSyncExternalStore(hear, () => now, () => now), id = me?.steam ? me.dota ?? null : null;
  useEffect(() => { if (id && asked !== id && now.kept?.id !== id) { asked = id; drawer(id).then((k) => { if (k && now.kept?.id !== id && asked === id) set({ kept: shelf(k, id), busy: reading.has(id), fail: null }); }).catch(() => {}); } }, [id]);
  return id && x.kept?.id === id && x.kept.medal ? x.kept.medal : null;
}
const NONE: Own[] = [];
/** Their ranked games of this patch by hero, for the heroes to pick. It comes from the list on this device: our server never sees it. */
export function useOwn(): Own[] {
  const { me, call } = useServer(), { snap } = useStore(), x = useSyncExternalStore(hear, () => now, () => now), id = me?.steam ? me.dota ?? null : null, since = snap.patch.since, name = me?.name ?? null, list = id && x.kept?.id === id ? x.kept.list : null;
  useEffect(() => { if (id) { as(call, name); look(id, since, !!list?.length && list.every((y) => y.h === undefined)); } }, [id, since, list, call, name]);
  return useMemo(() => (list ? ownOf(list, since) : NONE), [list, since]);
}
