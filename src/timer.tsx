import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable } from 'react-native';
import { useNav } from './nav';
import { useStore } from './store';
import { clockOf, coming, THINGS, warnings, type Match, type Next, type Thing } from './timings';
import type { Strings } from './i18n';
import { c, Head, Tx } from './ui';
import { buzz, speak } from './voice';

export const LEADS = [10, 15, 30, 60];
interface Setup { lead: number; voice: boolean; buzz: boolean; on: Thing[] }
const KEY = 'lh.timer', START: Setup = { lead: 15, voice: true, buzz: true, on: THINGS }, LONGEST = 4 * 3600_000;
/** 754 -> 12:34. Before 0:00 it shows a minus. */
export const mmss = (v: number) => { const s = Math.floor(Math.abs(v)); return `${v < 0 && s ? '\u2212' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const nameOf = (t: Strings, x: Next) => (x.kind === 'may' ? t.gr.roshMay : x.kind === 'sure' ? t.gr.roshSure : t.gr.things[x.k]);
/** One sentence for everything that comes at the same moment: "Power rune and Bounty runes in 15 seconds". */
export const sentence = (t: Strings, list: Next[], lead: number) => t.gr.sayIn(list.map((x, i) => { const w = x.kind === 'may' ? t.gr.sayMay : x.kind === 'sure' ? t.gr.saySure : t.gr.say[x.k]; return i && x.k !== 'roshan' && x.k !== 'tormentor' ? w[0].toLowerCase() + w.slice(1) : w; }).join(t.gr.sayAnd), lead);

function useTimer() {
  const { t, lang } = useStore(), [match, setMatch] = useState<Match | null>(null), [setup, setSetup] = useState<Setup>(START), [last, setLast] = useState<{ text: string; at: number } | null>(null), ready = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((x) => {
      const v = JSON.parse(x ?? 'null'); if (v?.setup) setSetup({ ...START, ...v.setup });
      if (v?.match && Date.now() - v.match.zero < LONGEST) setMatch(v.match);
    }).catch(() => {}).finally(() => { ready.current = true; });
  }, []);
  useEffect(() => { if (ready.current) AsyncStorage.setItem(KEY, JSON.stringify({ match, setup })).catch(() => {}); }, [match, setup]);
  const warn = useCallback((text: string) => { setLast({ text, at: Date.now() }); if (setup.voice) speak(text, lang); if (setup.buzz) buzz(); }, [setup, lang]);
  const running = !!match && match.held === null;
  useEffect(() => {
    if (!running) return;
    activateKeepAwakeAsync(KEY).catch(() => {});
    let from = clockOf(match, Date.now());
    const id = setInterval(() => {
      const to = clockOf(match, Date.now()), list = warnings(match, from, to, setup.lead, setup.on); from = to;
      if (list.length) warn(sentence(t, list, setup.lead));
    }, 400);
    return () => { clearInterval(id); try { deactivateKeepAwake(KEY)?.catch?.(() => {}); } catch { /* It was not on. */ } };
  }, [running, match, setup, t, warn]);
  return useMemo(() => {
    const edit = (fn: (m: Match, clock: number) => Match) => setMatch((m) => (m ? fn(m, clockOf(m, Date.now())) : m));
    return {
      match, setup, last, warn,
      begin: (clock = 0) => setMatch({ zero: Date.now() - clock * 1000, held: null, roshan: [], tormentor: [] }),
      shift: (sec: number) => edit((m) => (m.held !== null ? { ...m, held: Math.max(0, m.held + sec) } : { ...m, zero: Math.min(Date.now(), m.zero - sec * 1000) })),
      hold: () => edit((m, now) => (m.held === null ? { ...m, held: now } : { ...m, zero: Date.now() - m.held * 1000, held: null })),
      fell: (k: 'roshan' | 'tormentor') => edit((m, now) => ({ ...m, [k]: [...m[k], now] })), undo: (k: 'roshan' | 'tormentor') => edit((m) => ({ ...m, [k]: m[k].slice(0, -1) })),
      end: () => setMatch(null), change: (x: Partial<Setup>) => setSetup((v) => ({ ...v, ...x })),
    };
  }, [match, setup, last, warn]);
}
const Context = createContext<ReturnType<typeof useTimer> | null>(null);
export const TimerProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useTimer()}>{children}</Context.Provider>;
export const useMatch = () => useContext(Context)!;
/** The game clock, redrawn while it runs. */
export function useClock(m: Match | null) {
  const [, tick] = useState(0);
  useEffect(() => { if (!m || m.held !== null) return; const id = setInterval(() => tick((n) => n + 1), 250); return () => clearInterval(id); }, [m]);
  return m ? clockOf(m, Date.now()) : 0;
}
/** What just sounded, for a few seconds. */
const fresh = (last: { text: string; at: number } | null) => (last && Date.now() - last.at < 12_000 ? last.text : null);
export { fresh, nameOf };
/** The clock stays on top of every other page while a match runs. */
export function TimerBar() {
  const { t } = useStore(), { go } = useNav(), { match, setup, last } = useMatch(), now = useClock(match); if (!match) return null;
  const next = coming(match, now, setup.on)[0], text = fresh(last) ?? (next ? `${nameOf(t, next)}: ${mmss(next.at - now)}` : t.gr.timers);
  return (
    <Pressable testID="timer-bar" accessibilityRole="button" accessibilityLabel={t.gr.timers} onPress={() => go({ k: 'timers' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 16, backgroundColor: fresh(last) ? c.hot : c.raised, borderBottomWidth: 1, borderBottomColor: c.line }}>
      <Head size={26} accessibilityRole="none" color={fresh(last) ? '#2A0B04' : c.ink}>{mmss(now)}</Head><Tx bold numberOfLines={1} color={fresh(last) ? '#2A0B04' : c.ink} style={{ flex: 1 }}>{match.held !== null ? t.gr.paused : text}</Tx>
    </Pressable>
  );
}
