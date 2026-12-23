import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { DATA_URL } from './config';
import rawNotes from './data/notes.json';
import rawPrevious from './data/previous.json';
import rawSnapshot from './data/snapshot.json';
import rawStatic from './data/static.json';
import rawStatus from './data/status.json';
import { download, due, keep, kept, newer } from './download';
import { strings } from './i18n';
import type { Data, Hero, Lang, Previous, StaticData } from './types';

const bundled = { snapshot: rawSnapshot, static: rawStatic, previous: rawPrevious, notes: rawNotes, status: rawStatus } as unknown as Data;
/** Pro games of the patch before. Read it only through pick.ts. */
export let previous: Previous = bundled.previous;
export let heroes: Hero[] = [], items: StaticData['items'] = {}, purposes: StaticData['purposes'] = bundled.static.purposes, heroById = new Map<number, Hero>();
/** A new patch can bring new heroes and items, so these change with the numbers, never apart from them. */
function use(d: Data) {
  previous = d.previous; heroes = d.static.heroes; items = d.static.items; purposes = d.static.purposes;
  heroById = new Map(heroes.map((h) => [h.id, h]));
}
use(bundled);

/** `roles`: positions they play, 1 to 5. `setup`: they already saw the first questions. */
interface Prefs { lang: Lang; roles: number[]; setup: boolean; fav: number[]; recent: number[]; foes: number[]; mates: number[]; pos: number; /** Who invited them, until they create their account. */ from?: string }
const PREFS = 'lh.prefs';
const save = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
const load = async (key: string) => { try { return JSON.parse((await AsyncStorage.getItem(key)) ?? 'null'); } catch { return null; } };

function useApp() {
  const [data, setData] = useState(bundled);
  const [origin, setOrigin] = useState<'bundled' | 'saved' | 'fresh'>('bundled');
  const [offline, setOffline] = useState(false);
  /** The published data needs a newer version of the app. */
  const [oldApp, setOldApp] = useState(false), lastTry = useRef(0);
  /** The phone's saved choices were read. */ const [loaded, setLoaded] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({ lang: 'es', roles: [], setup: false, fav: [], recent: [], foes: [], mates: [], pos: 0 });
  /** A shared link can change something before the saved choices were read. Those changes wait, or they would erase what was saved. */
  const early = useRef<((p: Prefs) => Prefs)[] | null>([]);
  const change = useCallback((fn: (p: Prefs) => Prefs) => { early.current?.push(fn); setPrefs((p) => { const next = fn(p); if (!early.current) save(PREFS, next); return next; }); }, []);

  const put = useCallback((d: Data, from: 'saved' | 'fresh', numbers: boolean) => { use(d); setData(d); if (numbers) setOrigin(from); }, []);
  const refresh = useCallback(async (current: Data) => {
    const now = Date.now() / 1000;
    if (!DATA_URL || !due(now, lastTry.current)) return;
    lastTry.current = now;
    try {
      const { next, app } = await download(DATA_URL, current);
      setOffline(false); setOldApp(!!app);
      if (next) { put(next, 'fresh', next.snapshot !== current.snapshot); keep(AsyncStorage, next).catch(() => {}); }
    } catch { lastTry.current = 0; setOffline(true); }
  }, [put]);

  useEffect(() => {
    (async () => {
      const p = await load(PREFS);
      // Somebody who already saved heroes doesn't need the questions.
      const did = early.current ?? []; early.current = null;
      setPrefs((old) => { if (!p) { if (did.length) save(PREFS, old); return old; } const next = did.reduce((x, fn) => fn(x), { ...old, ...p, recent: p.recent ?? [], setup: p.setup ?? !!p.fav?.length } as Prefs); if (did.length) save(PREFS, next); return next; });
      setLoaded(true);
      const stored = await kept(AsyncStorage, bundled).catch(() => null);
      if (stored) put(stored, 'saved', stored.snapshot !== bundled.snapshot);
      refresh(stored ?? bundled);
    })();
  }, [refresh, put]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') refresh(data); });
    return () => sub.remove();
  }, [refresh, data]);

  const { snapshot: snap, status, notes } = data;
  return useMemo(() => ({
    ...prefs, loaded, snap, status, notes, origin, offline, oldApp, t: strings[prefs.lang],
    /** A newer patch is out, and these numbers are from the one before. */
    late: newer(status.live.id, snap.patch.id),
    setLang: (lang: Lang) => change((p) => ({ ...p, lang })),
    toggleFav: (id: number) => change((p) => ({ ...p, fav: p.fav.includes(id) ? p.fav.filter((x) => x !== id) : [...p.fav, id] })),
    setRoles: (roles: number[]) => change((p) => ({ ...p, roles: [...roles].sort(), pos: roles.length === 1 ? roles[0] : p.pos })),
    setFrom: (from: string) => change((p) => ({ ...p, from })),
    finishSetup: () => change((p) => ({ ...p, setup: true })),
    visit: (id: number) => change((p) => ({ ...p, recent: [id, ...p.recent.filter((x) => x !== id)].slice(0, 8) })),
    setDraft: (d: Partial<Pick<Prefs, 'foes' | 'mates' | 'pos'>>) => change((p) => ({ ...p, ...d })),
  }), [prefs, loaded, snap, status, notes, origin, offline, oldApp, change]);
}
const Context = createContext<ReturnType<typeof useApp> | null>(null);
export const StoreProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useApp()}>{children}</Context.Provider>;
export const useStore = () => useContext(Context)!;
