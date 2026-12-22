import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { API_URL } from '../config';
import type { Build } from '../creators';
import { useShown } from '../nav';
import { useStore } from '../store';
import type { Lang } from '../types';

export interface By { name: string; photo: string | null; verified: boolean }
export interface GuideCard { id: number; hero: number; pos: number; title: string; by: By; patch: string; old: boolean; lang: Lang; likes: number; comments: number; at: number; upd: number; video: { p: string; thumb: string | null } | null; state: string; week?: number }
export interface Comment { id: number; body: string; at: number; by: By; state: string; mine: boolean }
export interface Channel { p: string; name: string; url: string }
export interface Guide extends GuideCard { body: string; build: Build | null; videos: { p: string; url: string; title: string; thumb: string | null }[]; liked: boolean; following: boolean; followers: number; channels: Channel[]; mine: boolean; list: Comment[] }
export interface Person extends By { likes: number; guides: number; followers: number; since: number | null }
export interface Profile extends Person { bio: string; channels: Channel[]; mine: boolean; following: boolean; blocked: boolean; list: GuideCard[] }
export interface Me { name: string; lang: Lang; bio: string; channels: Channel[]; photo: string | null; verified: boolean; owner: boolean; linksFrom: number | null }
export class ApiError extends Error { constructor(public code: string, public field?: string, public at?: number) { super(code); } }

const KEY = 'lh.session', BASE = API_URL.replace(/\/$/, '');
/** Whether this build knows where the creators server is. */
export const CONNECTED = !!API_URL;
/** Address people can open in a browser. */
export const site = () => (BASE || (Platform.OS === 'web' && typeof location !== 'undefined' ? location.origin : ''));

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
async function ask<T>(method: Method, path: string, token: string | null, body?: unknown): Promise<T> {
  let r: Response;
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20_000);
  try {
    r = await fetch(BASE + path, { method, signal: stop.signal, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  } catch { throw new ApiError('net'); } finally { clearTimeout(timer); }
  const x: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(x.error ?? 'server', x.field, x.at);
  return x;
}

function useApi() {
  const { lang } = useStore();
  const [token, setToken] = useState<string | null>(null), [me, setMe] = useState<Me | null>(null), [signups, setSignups] = useState(false), [unread, setUnread] = useState(0), [state, setState] = useState<'wait' | 'ok' | 'fail'>(CONNECTED ? 'wait' : 'fail');
  const now = useRef<string | null>(null);
  const put = useCallback((t: string | null, m: Me | null) => { now.current = t; setToken(t); setMe(m); if (!t) setUnread(0); (t ? AsyncStorage.setItem(KEY, t) : AsyncStorage.removeItem(KEY)).catch(() => {}); }, []);
  const call = useCallback(<T,>(method: Method, path: string, body?: unknown) => ask<T>(method, path, now.current, body), []);
  const refresh = useCallback(async () => {
    if (!CONNECTED) return;
    try {
      const s = await ask<{ signups: boolean; me: Me | null; unread: number }>('GET', '/api/state', now.current);
      setSignups(s.signups); setUnread(s.unread); setState('ok'); if (now.current && !s.me) put(null, null); else setMe(s.me);
    } catch { setState('fail'); }
  }, [put]);
  useEffect(() => { AsyncStorage.getItem(KEY).catch(() => null).then((t) => { if (t) { now.current = t; setToken(t); } refresh(); }); }, [refresh]);
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); }); return () => sub.remove(); }, [refresh]);
  // The server writes notices in the language of the app.
  useEffect(() => { if (me && me.lang !== lang) call<Me>('PATCH', '/api/me', { lang }).then(setMe).catch(() => {}); }, [me, lang, call]);
  return useMemo(() => ({ token, me, setMe, signups, unread, setUnread, state, call, refresh, enter: put, leave: async () => { await call('POST', '/api/logout', {}).catch(() => {}); put(null, null); } }), [token, me, signups, unread, state, call, refresh, put]);
}
const Context = createContext<ReturnType<typeof useApi> | null>(null);
export const ApiProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useApi()}>{children}</Context.Provider>;
export const useServer = () => useContext(Context)!;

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
  useEffect(() => { if (!shown) hidden.current = true; else if (hidden.current) { hidden.current = false; load(); } }, [shown, load]);
  return { data, error, load, setData };
}
