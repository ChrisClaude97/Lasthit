/** Notifications on this phone. The phone's own question comes only after the person said yes to ours, and ours only at their first favorite or their first follow. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useServer } from './creators/api';
import { KINDS, START, type Choice, type Kind } from './notify';
import { phone } from './phone';
import { useStore } from './store';

const KEY = 'lh.push', WEEK = 7 * 86_400_000;
/** `asked`: our question was shown, once per reason. `opens`: how many times the app was opened. `sent`: what the server has, and since when. */
interface Saved { on: boolean; choice: Choice; asked: { fav?: true; follow?: true }; opens: number; token?: string; /** The key the server gave this device. */ secret?: string; sent?: string; sentAt?: number }
const FIRST: Saved = { on: false, choice: START, asked: {}, opens: 0 };

function useAlertsState() {
  const { lang, fav, setup, loaded, mine } = useStore(), { call, token: session, state: server } = useServer();
  const [saved, setSaved] = useState<Saved>(FIRST), [ready, setReady] = useState(false), [may, setMay] = useState<'ask' | 'yes' | 'no'>('ask'), [ask, setAsk] = useState<{ why: 'fav' | 'follow'; name?: string } | null>(null), [failed, setFailed] = useState(false);
  const change = useCallback((fn: (s: Saved) => Saved) => setSaved((s) => { const next = fn(s); AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {}); return next; }), []);
  useEffect(() => { if (phone) AsyncStorage.getItem(KEY).catch(() => null).then((x) => { let old: Partial<Saved> = {}; try { old = JSON.parse(x ?? '{}'); } catch { /* Starts again. */ } change((s) => ({ ...s, ...old, choice: { ...START, ...old.choice }, opens: (old.opens ?? 0) + 1 })); setReady(true); }); }, [change]);
  const look = useCallback(() => { phone?.state().then(setMay).catch(() => {}); }, []);
  useEffect(() => { look(); const sub = AppState.addEventListener('change', (s) => { if (s === 'active') look(); }); return () => sub.remove(); }, [look]);

  /** Our own question, before the phone's. Once per reason, and never when notifications are already on. */
  const offer = useCallback((why: 'fav' | 'follow', name?: string) => { if (phone && ready && !saved.on && !saved.asked[why] && may !== 'no') { change((s) => ({ ...s, asked: { ...s.asked, [why]: true } })); setAsk({ why, name }); } }, [ready, saved.on, saved.asked, may, change]);
  // The first favorite. Heroes chosen on the first screen don't count: that is the first open. The home screen asks the next time.
  const had = useRef<number | null>(null), from = useRef(mine);
  useEffect(() => { if (!loaded || !setup) return; const was = had.current; had.current = fav.length; const came = from.current !== mine; from.current = mine; if (was === 0 && fav.length === 1 && !came) offer('fav'); }, [fav, mine, loaded, setup, offer]);

  const on = saved.on && may === 'yes', wanted = on && KINDS.some((k) => saved.choice[k]);
  const allow = useCallback(async (only?: Kind) => {
    setAsk(null); if (!phone) return false; const ok = await phone.allow().catch(() => false); look();
    change((s) => ({ ...s, on: ok, asked: { fav: true, follow: true }, choice: only ? { ...s.choice, patch: false, creators: false, mine: false, [only]: true } : s.choice })); return ok;
  }, [change, look]);
  const set = useCallback((c: Partial<Choice>) => change((s) => ({ ...s, choice: { ...s.choice, ...c } })), [change]);

  // A browser changes its own address now and then. Looked at once per visit.
  const looked = useRef(false);
  useEffect(() => { if (!phone || !ready || !on || !saved.token || looked.current) return; looked.current = true; phone.token().then((x) => { if (x && x !== saved.token) change((s) => ({ ...s, sent: undefined })); }).catch(() => {}); }, [ready, on, saved.token, change]);

  // Tells the server what changed, with this device's own key, and once a week that the phone is still here.
  useEffect(() => {
    if (!phone || !ready || !loaded || server === 'wait') return;
    const p = phone, tz = Intl.DateTimeFormat().resolvedOptions().timeZone, now = JSON.stringify([session, lang, tz, fav, saved.choice]);
    if (wanted ? saved.sent === now && Date.now() - (saved.sentAt ?? 0) < WEEK : !saved.token) return;
    const timer = setTimeout(async () => {
      try {
        if (!wanted) { await call('DELETE', '/api/push', { token: saved.token, secret: saved.secret }); change((s) => ({ ...s, token: undefined, secret: undefined, sent: undefined })); setFailed(false); return; }
        await p.names(lang); const token = await p.token(); if (!token) throw new Error('no address');
        if (saved.token && saved.token !== token) await call('DELETE', '/api/push', { token: saved.token, secret: saved.secret }).catch(() => {});
        const mine = saved.token === token ? saved.secret : undefined, x = await call<{ secret?: string }>('PUT', '/api/push', { token, secret: mine, lang, tz, fav, ...saved.choice });
        change((s) => ({ ...s, token, secret: x.secret ?? mine, sent: now, sentAt: Date.now() })); setFailed(false);
      } catch { setFailed(true); }
    }, 1500);
    return () => clearTimeout(timer);
  }, [ready, loaded, server, session, lang, fav, saved, wanted, call, change]);

  /** Heroes were chosen on the first open: a card on the home screen asks from the second one. */
  const card = ready && !saved.on && !saved.asked.fav && may === 'ask' && saved.opens > 1 && fav.length > 0 && !!phone;
  const refuse = useCallback(() => { setAsk(null); change((s) => ({ ...s, asked: { ...s.asked, fav: true } })); }, [change]);
  return useMemo(() => ({ available: !!phone, on, may, choice: saved.choice, ask, card, failed, offer, allow, refuse, close: () => setAsk(null), set }), [on, may, saved.choice, ask, card, failed, offer, allow, refuse, set]);
}
const Context = createContext<ReturnType<typeof useAlertsState> | null>(null);
export const AlertsProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useAlertsState()}>{children}</Context.Provider>;
export const useAlerts = () => useContext(Context)!;
