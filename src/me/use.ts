/** Their games on this device: read once, shared by the pages that show them, and looked at again now and then while LastHit is open. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useServer } from '../creators/api';
import { heroes, items, purposes, useStore } from '../store';
import { ownOf, type Own } from '../draft/five';
import { markOf, settle } from './general';
import { empty, Busy, held, kept as shelf, openDota, pause, stateOf, visit, whose, type Kept } from './games';
import { judge, type Judged } from './match';


const KEY = 'lh.games', HALF = 1_800_000;
interface Now { kept: Kept | null; busy: boolean; fail: 'busy' | 'net' | null }
let now: Now = { kept: null, busy: false, fail: null }, last = 0, run = 0, tries = 0; const ears = new Set<() => void>();
const set = (x: Partial<Now>) => { now = { ...now, ...x }; ears.forEach((f) => f()); }, hear = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
const save = (k: Kept) => { set({ kept: k }); AsyncStorage.setItem(KEY, JSON.stringify(k)).catch(() => {}); };
async function open(id: number) {
  if (now.kept?.id === id) return now.kept;
  const old: Kept | null = JSON.parse((await AsyncStorage.getItem(KEY).catch(() => null)) ?? 'null'), k = shelf(old, id); set({ kept: k }); return k;
}
/** Looks for new games. `soon`: they asked, so it doesn't wait for its hour. */
export async function look(id: number, since: number, soon = false) {
  const mine = ++run, k = await open(id).catch(() => empty(id)); if (now.busy || mine !== run) return;
  if (!soon && (Date.now() - last < 60_000 || Date.now() / 1000 - k.at < pause(k, Date.now() / 1000, since))) return;
  last = Date.now(); set({ busy: true, fail: null });
  try { await visit(k, openDota(fetch), { heroes, items, purposes }, Math.floor(Date.now() / 1000), since, (x) => { if (now.kept?.id === id) save(x); }); set({ busy: false }); }
  catch (e) { set({ busy: false, fail: e instanceof Busy ? 'busy' : 'net' }); }
}
/** Whoever opens their summary has probably just played: it looks now, unless it did three minutes ago. */
export const lookNow = (id: number, since: number) => { if (Date.now() / 1000 - (now.kept?.id === id ? now.kept.at : 0) > 180) look(id, since, true); };
/** Disconnected: nothing of theirs stays here either. */
export function forget() { run++; now = { kept: null, busy: false, fail: null }; set({}); AsyncStorage.removeItem(KEY).catch(() => {}); }
let who: { id: number; is: Promise<{ name: string; medal: number } | null> } | null = null;
/** The Steam name of the connected account, asked again each time the app opens: we don't keep it. */
export function useWhose(id: number) {
  const [is, setIs] = useState<{ id: number; name: string; medal: number } | null>(null);
  useEffect(() => { let on = true; if (who?.id !== id) who = { id, is: whose(openDota(fetch), id).catch(() => { who = null; return null; }) }; who.is.then((x) => { if (on) setIs(x && { id, ...x }); }); return () => { on = false; }; }, [id]);
  return is?.id === id ? is : null;
}
/** What this device knows about the games of whoever is signed in. It keeps itself up to date while a page that uses it is open. */
export function useGames() {
  const { me, call } = useServer(), { full, needAll, snap } = useStore(), x = useSyncExternalStore(hear, () => now, () => now), id = me?.steam ? me.dota ?? null : null, gift = !!me?.gift, kept = id && x.kept?.id === id ? x.kept : null, since = snap.patch.since;
  useEffect(() => { if (id && !full) needAll(); }, [id, full, needAll]);
  useEffect(() => { if (!id || !full) return; look(id, since); const t = setInterval(() => look(id, since), HALF); return () => clearInterval(t); }, [id, full, since]);
  // While OpenDota reads their games, the page looks again by itself for half an hour: nobody has to come back or press anything.
  const wait = kept && !x.busy && x.fail !== 'busy' && stateOf(kept, Math.floor(Date.now() / 1000), since).wait > 0 ? kept.at : 0;
  useEffect(() => { if (!id || !full || !wait || tries >= 12) return; const t = setTimeout(() => { tries++; look(id, since); }, Math.max(5000, (wait + 152) * 1000 - Date.now())); return () => clearTimeout(t); }, [id, full, since, wait]);
  // With their permission, only the numbers of the matches go, once each.
  const give = gift && kept ? kept.done.filter((m) => !(kept.given ?? []).includes(m)).slice(-10).join() : '';
  useEffect(() => { if (!give) return; const list = give.split(',').map(Number); call('POST', '/api/steam/games', { matches: list }).then(() => { if (now.kept) save({ ...now.kept, given: [...(now.kept.given ?? []), ...list].slice(-200) }); }).catch(() => {}); }, [give, call]);
  // Each game that comes in is counted once, with the numbers of today, and only the last one stays whole.
  useEffect(() => {
    if (!kept || !full || x.busy) return; const facts = { heroes, items, purposes }, at = Math.floor(Date.now() / 1000), y = settle(kept, (g) => markOf(judge(g, snap, facts, kept.medal)), since, snap.patch.latest, held(kept, at, since)); if (y !== kept) save(y);
  }, [kept, full, x.busy, snap, since]);
  return useMemo(() => {
    const state = kept ? stateOf(kept, Math.floor(Date.now() / 1000), since) : null, last: Judged | null = state?.last && full ? judge(state.last, snap, { heroes, items, purposes }, kept!.medal) : null, blocks = kept?.blocks ?? [];
    return { id, kept, state, busy: x.busy, fail: x.fail, last, block: blocks[blocks.length - 1] ?? null, before: blocks[blocks.length - 2] };
  }, [id, kept, x.busy, x.fail, full, snap, since]);
}
/** LastHit's own mistakes with this hero in this position on this device, and out of how many games with its suggestion. */
export function useSlip(hero: number, pos: number): [number, number] | null { const x = useSyncExternalStore(hear, () => now, () => now), id = useServer().me?.dota; useMedal(); return (id && x.kept?.id === id && x.kept.slips?.[`${hero}:${pos}`]) || null; }
let asked = false;
/** The medal of the connected account, 1 to 8, out of what this device already has: it asks nobody. null: not known. */
export function useMedal(): number | null {
  const { me } = useServer(), x = useSyncExternalStore(hear, () => now, () => now), id = me?.steam ? me.dota ?? null : null;
  useEffect(() => { if (id && !asked && now.kept?.id !== id) { asked = true; AsyncStorage.getItem(KEY).then((v) => { const k: Kept | null = JSON.parse(v ?? 'null'); if (k?.id === id && !now.kept) set({ kept: shelf(k, id) }); }).catch(() => {}); } }, [id]);
  return id && x.kept?.id === id && x.kept.medal ? x.kept.medal : null;
}
const NONE: Own[] = [];
/** Their ranked games of this patch by hero, for the heroes to pick. It comes from the list on this device: our server never sees it. */
export function useOwn(): Own[] {
  const { me } = useServer(), { snap } = useStore(), x = useSyncExternalStore(hear, () => now, () => now), id = me?.steam ? me.dota ?? null : null, since = snap.patch.since, list = id && x.kept?.id === id ? x.kept.list : null;
  useEffect(() => { if (id) look(id, since, !!list?.length && list.every((y) => y.h === undefined)); }, [id, since, list]);
  return useMemo(() => (list ? ownOf(list, since) : NONE), [list, since]);
}
