import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { DATA_URL } from './config';
import { bundled, pairs, rest } from './data/bundle';
import { withPairs } from './quick';
import { download, due, keep, kept, newer, oneLabel } from './download';
import { strings } from './i18n';
import type { Keys } from './scan/keys';
import { say } from './toast';
import { askedIn, setLanguage } from './language';
import type { Data, Hero, Lang, StaticData } from './types';
import { blend, fill, isLight, whole, type Big } from './whole';

export let heroes: Hero[] = [], items: StaticData['items'] = {}, purposes: StaticData['purposes'] = bundled.static.purposes, heroById = new Map<number, Hero>();
/** A new patch can bring new heroes and items, so these change with the numbers, never apart from them. */
function use(d: Data) {
  heroes = d.static.heroes; items = d.static.items; purposes = d.static.purposes;
  heroById = new Map(heroes.map((h) => [h.id, h]));
}
use(bundled);

/** The heroes of a draft and what goes with them. */
export interface Picks { foes: number[]; mates: number[]; pos: number; me?: number; rival?: number[]; seat?: Record<number, number>; /** One more, from before the one put aside. */ was?: Picks }
export const NOBODY: Picks = { foes: [], mates: [], pos: 0, me: undefined, rival: [], seat: undefined };
export const inDraft = (d?: Picks) => (d ? d.foes.length + d.mates.length + (d.me ? 1 : 0) : 0);
/** Whether the draft on this device was touched since the page opened. If not, it is from another day. */
let touched = false;
export const draftIsNew = () => touched;
/** `roles`: positions they play, 1 to 5. `door`: how they came in the last time on this device, with their account or on purpose without one. Nothing: the app opens on the sign-in. */
interface Prefs { lang: Lang; roles: number[]; door?: 'in' | 'guest'; /** In Spanish, also the English name of skills and items below their own. */ both?: boolean; fav: number[]; recent: number[]; foes: number[]; mates: number[]; pos: number; /** The draft of another day, put aside when they opened an empty one. */ was?: Picks; /** In the live panel: their own hero, and the enemies in their lane. */ me?: number; rival?: number[]; /** Positions of enemies they put right themselves: hero, position. */ seat?: Record<number, number>; /** The keys of the live panel, and whether the account doesn't have the last change yet. */ keys?: Keys; keysNew?: true; /** Who invited them, until they create their account. */ from?: string; /** They chose the language on this device. */ chose?: true; /** The account these choices belong to, and what it had the last time both agreed. */ mine?: { name: string; base: string } }
const PREFS = 'lh.prefs';
/** What the person chose. If the browser refuses to keep it they are told, once per visit. */
let told = false;
const save = (key: string, value: Prefs) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => { if (told) return; told = true; say(strings[value.lang].say.storeFail, true); });
const load = async (key: string) => { try { return JSON.parse((await AsyncStorage.getItem(key)) ?? 'null'); } catch { return null; } };

function useApp() {
  const [data, setData] = useState(bundled);
  const [origin, setOrigin] = useState<'bundled' | 'saved' | 'fresh'>('bundled');
  const [offline, setOffline] = useState(false);
  /** The published data needs a newer version of the app. */
  const [oldApp, setOldApp] = useState(false), lastTry = useRef(0);
  /** The phone's saved choices were read. */ const [loaded, setLoaded] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>({ lang: 'es', roles: [], fav: [], recent: [], foes: [], mates: [], pos: 0 });
  /** A shared link can change something before the saved choices were read. Those changes wait, or they would erase what was saved. */
  const early = useRef<((p: Prefs) => Prefs)[] | null>([]);
  /** The language of the link they opened. It counts for this visit, over what this device had saved, until they choose one themselves. */
  const [linked, setLinked] = useState<Lang | null>(() => (typeof location === 'undefined' ? null : askedIn(location.search ?? ''))), lang = linked ?? prefs.lang;
  const change = useCallback((fn: (p: Prefs) => Prefs) => { early.current?.push(fn); setPrefs((p) => { const next = fn(p); if (!early.current) save(PREFS, next); return next; }); }, []);

  /** What is on screen now. */ const held = useRef(bundled), [stuck, setStuck] = useState(false);
  const put = useCallback((d: Data, from: 'saved' | 'fresh' | null, numbers: boolean) => { held.current = d; use(d); setData(d); if (numbers && from) setOrigin(from); }, []);
  /** Saves for the next visit, only when every piece is here. */
  const store = useCallback((d: Data) => { if (whole(d)) keep(AsyncStorage, d).catch((e) => console.warn('The data could not be saved on this device', e)); }, []);
  const refresh = useCallback(async () => {
    const now = Date.now() / 1000, current = held.current;
    if (!DATA_URL || !due(now, lastTry.current)) return;
    lastTry.current = now;
    try {
      const { next, app } = await download(DATA_URL, current);
      setOffline(false); setOldApp(!!app);
      if (next) { const d = blend(next, held.current); put(d, 'fresh', next.snapshot !== current.snapshot); store(d); }
    } catch { lastTry.current = 0; setOffline(true); }
  }, [put, store]);
  /** The website opens with the first part. This brings the rest: when a page needs it, or a moment after opening. */
  const coming = useRef<Promise<void> | null>(null);
  const needAll = useCallback(() => {
    if (whole(held.current) || coming.current) return;
    setStuck(false);
    // Which heroes win against which comes first and on its own: picking a hero needs nothing else, and it weighs a tenth of the rest.
    if (!held.current.snapshot.pairs) pairs().then((p) => { const d = held.current; if (p && isLight(d.snapshot)) put({ ...d, snapshot: withPairs(d.snapshot, p) }, null, false); }).catch(() => {});
    coming.current = (async () => {
      // If newer numbers are out, those are the ones to bring. Its answer is one small file, so nobody waits long for it.
      await Promise.race([refresh(), new Promise((ok) => setTimeout(ok, 2500))]);
      const site = rest, fresh = async (n: Big) => { if (!DATA_URL) return null; const r = await fetch(`${DATA_URL}${n}.json`); return r.ok ? r.json() : null; };
      for (let i = 0; i < 3 && !whole(held.current); i++) { const d = blend(await fill(held.current, [site, fresh]), held.current); if (d.snapshot.generatedAt >= held.current.snapshot.generatedAt) { put(d, null, false); store(d); } }
    })().catch(() => setStuck(true)).finally(() => { coming.current = null; });
  }, [put, refresh, store]);

  useEffect(() => {
    (async () => {
      const p = await load(PREFS);
      const did = early.current ?? []; early.current = null;
      setPrefs((old) => {
        // Who has never chosen a language keeps the one of the link that brought them.
        const adopts = !!linked && !p?.chose && !p?.mine && (p?.lang ?? old.lang) !== linked;
        if (!p) { const x = adopts ? { ...old, lang: linked } : old; if (did.length || adopts) save(PREFS, x); return x; }
        const next = did.reduce((x, fn) => fn(x), { ...old, ...p, ...(adopts ? { lang: linked } : {}), recent: p.recent ?? [], door: p.door ?? (p.mine ? 'in' : undefined) } as Prefs); if (did.length || adopts) save(PREFS, next); return next;
      });
      setLoaded(true);
      const stored = await kept(AsyncStorage, bundled).catch(() => null);
      if (stored) put(stored, 'saved', stored.snapshot.generatedAt !== bundled.snapshot.generatedAt);
      if (whole(held.current)) refresh(); else setTimeout(needAll, 3000);
    })();
  }, [refresh, put, needAll]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') { if (whole(held.current)) refresh(); else needAll(); } });
    return () => sub.remove();
  }, [refresh, needAll]);

  // Before anything is drawn in it: links and texts outside of the store read it too.
  if (loaded || linked) setLanguage(lang);
  const adopt = useCallback((x: Partial<Pick<Prefs, 'fav' | 'roles' | 'lang' | 'mine' | 'keys' | 'keysNew'>>) => change((p) => ({ ...p, ...x })), [change]);
  const setKeys = useCallback((keys: Keys, mine = true) => change((p) => ({ ...p, keys, keysNew: mine || undefined })), [change]), keysSaved = useCallback((keys: Keys) => change((p) => (p.keys === keys ? { ...p, keysNew: undefined } : p)), [change]);
  const { snapshot: snap, notes } = data;
  /** One label of the patch on every page. The small status file can arrive a moment before the numbers do, already with a new letter: until they come, all the pages say the letter of the numbers they show. */
  const status = useMemo(() => oneLabel(data.status, snap), [data.status, snap]);
  return useMemo(() => ({
    ...prefs, lang, /** The one they chose, also while a link shows another. */ ownLang: prefs.lang, loaded, snap, status, notes, origin, offline, oldApp, t: strings[lang],
    /** Every number is here, not only the first part. */ full: whole(data), /** The games of every pair of heroes are here. */ paired: whole(data) || !!data.snapshot.pairs, stuck, needAll,
    /** A newer patch is out, and these numbers are from the one before. */
    late: newer(status.live.id, snap.patch.id),
    /** One name for the patch everywhere: the current one always carries its letter (7.42 is written 7.42a). */
    named: (id: string) => (id === snap.patch.id ? snap.patch.latest : id),
    setLang: (lang: Lang) => { setLinked(null); change((p) => ({ ...p, lang, chose: true })); },
    both: lang === 'es' && !!prefs.both, setBoth: (both: boolean) => change((p) => ({ ...p, both })),
    /** What the person's account brought from another device. */
    adopt,
    toggleFav: (id: number) => change((p) => ({ ...p, fav: p.fav.includes(id) ? p.fav.filter((x) => x !== id) : [...p.fav, id] })),
    setRoles: (roles: number[]) => change((p) => ({ ...p, roles: [...roles].sort() })),
    setFrom: (from: string) => change((p) => ({ ...p, from })),
    setDoor: (door?: 'in' | 'guest') => change((p) => (p.door === door ? p : { ...p, door })),
    visit: (id: number) => change((p) => ({ ...p, recent: [id, ...p.recent.filter((x) => x !== id)].slice(0, 8) })),
    /** `mine`: they changed them here, so the account has to hear it. */
    setKeys, /** The account has these. */ keysSaved,
    setDraft: (d: Partial<Pick<Prefs, 'foes' | 'mates' | 'pos' | 'me' | 'rival' | 'seat' | 'was'>>) => { touched = true; change((p) => ({ ...p, ...d })); },
    /** Everything this device remembers of what they chose and opened. With an account, its heroes and positions are the account's: they stay. */
    /** What `forget` took away, back where it was. */ restore: (x: Partial<Prefs>) => { touched = true; change((p) => ({ ...p, ...x })); },
    forget: (all: boolean) => { touched = true; change((p) => ({ ...p, ...NOBODY, was: undefined, recent: [], ...(all ? { fav: [], roles: [] } : {}) })); },
  }), [prefs, lang, loaded, data, origin, offline, oldApp, stuck, needAll, change, adopt, setKeys, keysSaved]);
}
const Context = createContext<ReturnType<typeof useApp> | null>(null);
export const StoreProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useApp()}>{children}</Context.Provider>;
export const useStore = () => useContext(Context)!;
