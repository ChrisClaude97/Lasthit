import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Plan } from '../subs';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { API_URL } from '../config';
import type { Build } from '../creators';
import type { Choice } from '../notify';
import { clean, type Keys } from '../scan/keys';
import { useShown } from '../nav';
import { useStore } from '../store';
import { say } from '../toast';
import type { Lang } from '../types';

export interface By { name: string; photo: string | null; verified: boolean }
export interface GuideCard { id: number; hero: number; pos: number; title: string; by: By; patch: string; old: boolean; lang: Lang; likes: number; comments: number; at: number; upd: number; video: { p: string; thumb: string | null } | null; state: string; week?: number }
export interface Comment { id: number; body: string; at: number; by: By; state: string; mine: boolean }
export interface Channel { p: string; name: string; url: string; ok?: boolean }
export interface Guide extends GuideCard { body: string; build: Build | null; videos: { p: string; url: string; title: string; thumb: string | null }[]; liked: boolean; following: boolean; followers: number; channels: Channel[]; mine: boolean; list: Comment[] }
export interface Person extends By { likes: number; guides: number; followers: number; since: number | null }
export interface Profile extends Person { bio: string; channels: Channel[]; mine: boolean; following: boolean; blocked: boolean; list: GuideCard[] }
export interface Me { name: string; email: string; lang: Lang; bio: string; channels: Channel[]; photo: string | null; verified: boolean; owner: boolean; linksFrom: number | null; prefs?: { fav: number[]; roles: number[] } | null; /** Which notifications they want, the same on all their devices. */ alerts?: Choice | null; /** The keys they chose for the live panel. */ keys?: Keys | null; /** The public Dota number of the account in use, if they connected Steam. */ dota?: number | null; /** All the ones they connected, each with its own games and summaries. */ dotas?: number[]; /** Whether their games may count in the numbers. */ gift?: boolean; /** Whether they can connect it yet. */ steam?: boolean }
/** What is left of today for publishing. `again`: when the next day starts. */
export interface Quota { max: number; why: string | null; /** Whether today's saved changes are used up too. */ edits?: string | null; again: number; list: { id: number; hero: number; title: string }[] }
export class ApiError extends Error { constructor(public code: string, public field?: string, public at?: number, public more: { left?: number; wait?: number; max?: number; again?: number } = {}) { super(code); } }

/** A browser stays signed in with a cookie from the server that no script can read. The installed app keeps its own key. */
const COOKIE = Platform.OS === 'web';
const KEY = 'lh.session', SOME = 'lh.guides', BASE = API_URL.replace(/\/$/, '');
/** Whether this build knows where the creators server is. */
export const CONNECTED = !!API_URL;
/** Pictures that go through our server have a short address. */
export const full = (uri: string) => (uri.startsWith('/') ? BASE + uri : uri);
/** Address people can open in a browser. */
export const site = () => (BASE || (Platform.OS === 'web' && typeof location !== 'undefined' ? location.origin : ''));

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
async function ask<T>(method: Method, path: string, token: string | null, body?: unknown): Promise<T> {
  let r: Response;
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 75_000); // The free server sleeps when nobody comes, and takes up to a minute to wake up.
  try {
    r = await fetch(BASE + path, { method, signal: stop.signal, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new ApiError('net'); } finally { clearTimeout(timer); }
  const x: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(x.error ?? 'server', x.field, x.at, x);
  return x;
}

function useApi() {
  const { ownLang: lang, fav, roles, mine, chose, loaded, door, setDoor, adopt, keys, keysNew, setKeys, keysSaved, t } = useStore();
  const [token, setToken] = useState<string | null>(null), [me, setMe] = useState<Me | null>(null), [signups, setSignups] = useState(false), [steam, setSteam] = useState(false), [guides, setGuides] = useState(false), [unread, setUnread] = useState(0), [plan, setPlan] = useState<Plan | undefined>(), [contact, setContact] = useState<string | null>(null), [state, setState] = useState<'wait' | 'ok' | 'fail'>(CONNECTED ? 'wait' : 'fail'), [fails, setFails] = useState(0);
  const now = useRef<string | null>(null), asked = useRef(false);
  const put = useCallback((t: string | null, m: Me | null) => {
    setMe(m); if (!m) setUnread(0); if (COOKIE) { setToken(m ? 'cookie' : null); return; }
    now.current = t; setToken(t); (t ? AsyncStorage.setItem(KEY, t) : AsyncStorage.removeItem(KEY)).catch(() => {});
  }, []);
  const call = useCallback(<T,>(method: Method, path: string, body?: unknown) => ask<T>(method, path, now.current, body), []);
  const refresh = useCallback(async () => {
    if (!CONNECTED) return;
    try {
      const s = await ask<{ signups: boolean; guides?: boolean; steam?: boolean; me: Me | null; unread: number; contact?: string | null; plan?: Plan }>('GET', '/api/state', now.current);
      asked.current = true; setPlan(s.plan); setSignups(s.signups); setSteam(!!s.steam); setGuides(!!s.guides); (s.guides ? AsyncStorage.setItem(SOME, '1') : AsyncStorage.removeItem(SOME)).catch(() => {}); setUnread(s.unread); setContact(s.contact ?? null); setState('ok'); setFails(0); if (COOKIE || (now.current && !s.me)) put(null, s.me); else setMe(s.me);
    } catch { setState('fail'); setFails((n) => n + 1); }
  }, [put]);
  // Until the server answers, the menu is as it was the last time on this device.
  useEffect(() => { AsyncStorage.getItem(SOME).then((x) => { if (x) setGuides((is) => is || !asked.current); }).catch(() => {}); }, []);
  useEffect(() => { if (COOKIE) { refresh(); return; } AsyncStorage.getItem(KEY).catch(() => null).then((t) => { if (t) { now.current = t; setToken(t); } refresh(); }); }, [refresh]);
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); }); return () => sub.remove(); }, [refresh]);
  // The free server may be asleep, or the connection gone: it asks again by itself instead of leaving somebody signed out on the screen.
  useEffect(() => { if (!fails || fails > 12) return; const x = setTimeout(refresh, 5000 * Math.min(fails, 6)); return () => clearTimeout(x); }, [fails, refresh]);
  // Remembers on this device whether they were in, so that a slow server never shows the sign-in to somebody who is in.
  useEffect(() => { if (!loaded) return; if (me) setDoor('in'); else if (state === 'ok' && door === 'in') setDoor(); }, [loaded, me, state, door, setDoor]);
  // Heroes, positions and language follow the account to every device. What changed here goes up; what changed on another device comes down; with both, this device wins.
  const tried = useRef('');
  useEffect(() => {
    if (!me || !loaded) return;
    const p = me.prefs ?? { fav: [], roles: [] }, sum = (f: number[], r: number[], l: Lang) => JSON.stringify([f, r, l]), theirs = sum(p.fav, p.roles, me.lang), here = sum(fav, roles, lang), base = { name: me.name, base: theirs };
    if (mine?.name !== me.name) {
      // The first time on this device. Nobody loses a hero: the two lists are joined, unless the ones here are from somebody else's account.
      const other = !!mine && (!!me.prefs || here === mine.base), all = other ? p.fav : [...new Set([...p.fav, ...fav])];
      adopt({ fav: all, roles: other || p.roles.length ? p.roles : roles, lang: chose && !mine ? lang : me.lang, mine: base });
      if (!other && p.fav.some((x) => !fav.includes(x))) say(t.say.heroesBack(p.fav.length)); return;
    }
    if (here === theirs) { tried.current = ''; if (mine.base !== theirs) adopt({ mine: base }); return; }
    if (here === mine.base) { tried.current = ''; adopt({ ...p, lang: me.lang, mine: base }); return; }
    if (tried.current === here) return; // The server keeps these lists its own way (no repeats, a maximum): once is enough.
    const x = setTimeout(() => { tried.current = here; call<Me>('PATCH', '/api/me', { lang, prefs: { fav, roles } }).then(setMe).catch(() => { tried.current = ''; }); }, 600); return () => clearTimeout(x);
  }, [me, loaded, lang, fav, roles, mine, chose, call, adopt, t]);
  // The panel's keys. A change made here goes up; without one, the account's come down to this device.
  const sent = useRef<Keys | null>(null);
  useEffect(() => {
    if (!me || !loaded) return;
    if (!keysNew || (me.keys && mine?.name !== me.name)) { if (me.keys && JSON.stringify(clean(me.keys)) !== JSON.stringify(keys ?? null)) setKeys(clean(me.keys), false); return; }
    if (!keys || sent.current === keys) return;
    const x = setTimeout(() => { sent.current = keys; call<Me>('PATCH', '/api/me', { keys }).then((m) => { setMe(m); keysSaved(keys); }).catch(() => { sent.current = null; }); }, 600); return () => clearTimeout(x);
  }, [me, loaded, keys, keysNew, mine, call, setKeys, keysSaved]);
  return useMemo(() => ({ token, me, setMe, signups, /** Somebody has published a guide: only then is Creators a section of the main menu. */ guides, /** Everybody can connect Steam, not only the owner. */ steam, /** Undefined while the overlay's plan is closed: then everybody has everything. */ plan, setPlan, contact, unread, setUnread, state, call, refresh, enter: (x: { token?: string; me: Me }) => put(x.token ?? null, x.me), /** `gone`: the account no longer exists, so there is nothing to close. Otherwise the server has to answer: a browser's session is only closed there. */
    leave: async (gone?: true) => {
      if (gone !== true) { if (me && loaded && JSON.stringify([fav, roles]) !== JSON.stringify([me.prefs?.fav ?? [], me.prefs?.roles ?? []])) await call('PATCH', '/api/me', { prefs: { fav, roles } }); if (me && keysNew && keys) await call('PATCH', '/api/me', { keys }); await call('POST', '/api/logout', {}); }
      // Their heroes are in the account and come back with it. The next person on this device doesn't get them.
      adopt({ fav: [], roles: [], mine: undefined, keys: undefined, keysNew: undefined }); put(null, null);
    } }), [token, me, signups, guides, steam, plan, contact, unread, state, call, refresh, put, loaded, fav, roles, adopt, keys, keysNew]);
}
const Context = createContext<ReturnType<typeof useApi> | null>(null);
export const ApiProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useApi()}>{children}</Context.Provider>;
export const useServer = () => useContext(Context)!;

const outdated = new Set<string>();
/** What a page underneath has on screen just changed: it shows that it is loading instead of the old text. */
export const stale = (path: string) => { outdated.add(path); };
/** Reads something from the server. `path` null = nothing to read yet. */
export function useLoad<T>(path: string | null) {
  const { call, token } = useServer(), [data, setData] = useState<T | null>(null), [error, setError] = useState<string | null>(null), last = useRef(0), was = useRef(path);
  const load = useCallback(async () => {
    if (!path || !CONNECTED) return;
    const n = ++last.current; if (was.current !== path) { was.current = path; setData(null); }
    try { const x = await call<T>('GET', path); if (n === last.current) { setData(x); setError(null); } }
    catch (e) { if (n === last.current) setError((e as ApiError).code); }
  }, [path, call]);
  useEffect(() => { load(); }, [load, token]);
  // Coming back to a page that stayed underneath brings what changed meanwhile.
  const shown = useShown(), hidden = useRef(false);
  useEffect(() => { if (!shown) hidden.current = true; else if (hidden.current) { hidden.current = false; if (path && outdated.delete(path)) setData(null); load(); } }, [shown, load, path]);
  return { data, error, load, setData };
}
