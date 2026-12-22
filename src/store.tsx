import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { SNAPSHOT_URL } from './config';
import rawPrevious from './data/previous.json';
import rawSnapshot from './data/snapshot.json';
import rawStatic from './data/static.json';
import { download, due, keep, kept } from './download';
import { strings } from './i18n';
import type { Hero, Lang, Previous, Snapshot, StaticData } from './types';

const facts = rawStatic as unknown as StaticData;
const bundled = rawSnapshot as unknown as Snapshot;
/** Pro games of the patch before. Read it only through pick.ts. */
export const previous = rawPrevious as unknown as Previous;
export const heroes = facts.heroes, items = facts.items, purposes = facts.purposes;
export const heroById = new Map<number, Hero>(heroes.map((h) => [h.id, h]));

interface Prefs { lang: Lang; fav: number[]; recent: number[]; foes: number[]; mates: number[]; pos: number }
const PREFS = 'lh.prefs';
const save = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
const load = async (key: string) => { try { return JSON.parse((await AsyncStorage.getItem(key)) ?? 'null'); } catch { return null; } };

function useApp() {
  const [snap, setSnap] = useState(bundled);
  const [origin, setOrigin] = useState<'bundled' | 'saved' | 'fresh'>('bundled');
  const [offline, setOffline] = useState(false);
  /** A patch this version of the app doesn't know yet. */
  const [newPatch, setNewPatch] = useState<string | null>(null), lastTry = useRef(0);
  const [prefs, setPrefs] = useState<Prefs>({ lang: 'es', fav: [], recent: [], foes: [], mates: [], pos: 0 });
  const change = useCallback((fn: (p: Prefs) => Prefs) => setPrefs((p) => { const next = fn(p); save(PREFS, next); return next; }), []);

  const refresh = useCallback(async (current: Snapshot) => {
    const now = Date.now() / 1000;
    if (!SNAPSHOT_URL || !due(current, now, lastTry.current)) return;
    lastTry.current = now;
    try {
      const { next, patch } = await download(SNAPSHOT_URL, current);
      setOffline(false); setNewPatch(patch ?? null);
      if (next) { setSnap(next); setOrigin('fresh'); keep(AsyncStorage, next).catch(() => {}); }
    } catch { lastTry.current = 0; setOffline(true); }
  }, []);

  useEffect(() => {
    (async () => {
      const p = await load(PREFS);
      if (p) setPrefs((old) => ({ ...old, ...p }));
      let current = bundled;
      const stored = await kept(AsyncStorage, bundled);
      if (stored) { current = stored; setSnap(stored); setOrigin('saved'); }
      refresh(current);
    })();
  }, [refresh]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') refresh(snap); });
    return () => sub.remove();
  }, [refresh, snap]);

  return useMemo(() => ({
    ...prefs, snap, origin, offline, newPatch, t: strings[prefs.lang],
    setLang: (lang: Lang) => change((p) => ({ ...p, lang })),
    toggleFav: (id: number) => change((p) => ({ ...p, fav: p.fav.includes(id) ? p.fav.filter((x) => x !== id) : [...p.fav, id] })),
    visit: (id: number) => change((p) => ({ ...p, recent: [id, ...p.recent.filter((x) => x !== id)].slice(0, 8) })),
    setDraft: (d: Partial<Pick<Prefs, 'foes' | 'mates' | 'pos'>>) => change((p) => ({ ...p, ...d })),
  }), [prefs, snap, origin, offline, newPatch, change]);
}
const Context = createContext<ReturnType<typeof useApp> | null>(null);
export const StoreProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useApp()}>{children}</Context.Provider>;
export const useStore = () => useContext(Context)!;
