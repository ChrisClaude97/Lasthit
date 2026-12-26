import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useNav } from './nav';
import { lastMark, moved, returned, span, step, tapped, tooSoon, undone, without, type Key, type Mark, type Tap } from './panel/live';
import { heroById, items, useStore } from './store';
import { clockOf, coming, THINGS, warnings, type Match, type Next, type Thing } from './timings';
import type { Strings } from './i18n';
import { c, Head, Tx } from './ui';
import { say as tell } from './toast';
import { buzz, speak } from './voice';

export const LEADS = [10, 15, 30, 60];
interface Setup { lead: number; voice: boolean; buzz: boolean; on: Thing[]; /** Enemy ultimates, Black King Bars and buybacks that come back. */ foes: boolean }
const KEY = 'lh.timer', START: Setup = { lead: 15, voice: true, buzz: true, on: THINGS, foes: true }, LONGEST = 4 * 3600_000;
/** 754 -> 12:34. Before 0:00 it shows a minus. */
export const mmss = (v: number) => { const s = Math.floor(Math.abs(v)); return `${v < 0 && s ? '\u2212' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const nameOf = (t: Strings, x: Next) => (x.kind === 'may' ? t.gr.roshMay : x.kind === 'sure' ? t.gr.roshSure : t.gr.things[x.k]);
/** One sentence for everything that comes at the same moment: "Power rune and Bounty runes in 15 seconds". */
export const sentence = (t: Strings, list: Next[], lead: number) => t.gr.sayIn(list.map((x, i) => { const w = x.kind === 'may' ? t.gr.sayMay : x.kind === 'sure' ? t.gr.saySure : t.gr.say[x.k]; return i && x.k !== 'roshan' && x.k !== 'tormentor' ? w[0].toLowerCase() + w.slice(1) : w; }).join(t.gr.sayAnd), lead);

/** How long until what an enemy used is back, with the level the person marked. */
export const spanOf = (m: Match, x: Pick<Tap, 'id' | 'k'>) => { const h = heroById.get(x.id); return h ? span(h, x.k, items, m.lv?.[x.id], m.tal?.includes(x.id)) : null; };
export const what = (t: Strings, k: Key) => (k === 'ult' ? t.pn.big : k === 'bkb' ? t.pn.bkb : t.pn.back);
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
  /** The first tap on an ultimate that can't be learned yet: it waits for a second one. */ const asked = useRef<{ id: number; k: Key; at: number } | null>(null);
  const running = !!match && match.held === null;
  useEffect(() => {
    if (!running) return;
    activateKeepAwakeAsync(KEY).catch(() => {});
    let from = clockOf(match, Date.now());
    const id = setInterval(() => {
      const to = clockOf(match, Date.now()), list = warnings(match, from, to, setup.lead, setup.on), back = setup.foes ? returned(match.taps ?? [], (x) => spanOf(match, x), from, to) : []; from = to;
      const said = [...(list.length ? [sentence(t, list, setup.lead)] : []), ...back.map(({ tap, sure }) => (sure ? t.pn.sayBack : t.pn.sayMay)(what(t, tap.k), heroById.get(tap.id)!.name))];
      if (said.length) warn(said.join('. '));
    }, 400);
    return () => { clearInterval(id); try { deactivateKeepAwake(KEY)?.catch?.(() => {}); } catch { /* It was not on. */ } };
  }, [running, match, setup, t, warn]);
  return useMemo(() => {
    const edit = (fn: (m: Match, clock: number) => Match) => setMatch((m) => (m ? fn(m, clockOf(m, Date.now())) : m)), /** The same for what the person marks: it can be undone. */ mark = (fn: (m: Match, clock: number) => Match) => edit((m, now) => step(m, fn(m, now)));
    return {
      match, setup, last, warn,
      begin: (clock = 0) => setMatch({ zero: Date.now() - clock * 1000, held: null, roshan: [], tormentor: [] }),
      /** The clock read on the screen. It only moves ours when they differ by more than what isn't sure yet. `fresh`: another match, so what was marked goes. */
      sync: (x: { sec: number; at: number; still: boolean; slack?: number }, fresh: boolean) => setMatch((old) => {
        const m = !old || fresh ? { zero: 0, held: null, roshan: [], tormentor: [] } : old, zero = x.at - (x.sec + (x.slack ?? 1) / 2) * 1000; if (x.still) return m.held !== null && Math.abs(m.held - x.sec) < 1.5 && m === old ? m : { ...m, held: x.sec };
        return m === old && m.held === null && Math.abs(m.zero - zero) < (x.slack === undefined ? 1200 : Math.max(150, x.slack * 500)) ? m : { ...m, zero, held: null };
      }),
      shift: (sec: number) => edit((m) => (m.held !== null ? { ...m, held: Math.max(0, m.held + sec) } : { ...m, zero: Math.min(Math.max(Date.now(), m.zero), m.zero - sec * 1000) })),
      hold: () => edit((m, now) => (m.held === null ? { ...m, held: now } : { ...m, zero: Date.now() - m.held * 1000, held: null })),
      fell: (k: 'roshan' | 'tormentor') => mark((m, now) => ({ ...m, [k]: [...m[k], now] })), undo: (k: 'roshan' | 'tormentor') => mark((m) => ({ ...m, [k]: m[k].slice(0, -1) })),
      tap: (id: number, k: Key) => {
        const now = match ? clockOf(match, Date.now()) : 0, twice = asked.current?.id === id && asked.current.k === k && Date.now() - asked.current.at < 8000;
        if (match && tooSoon(match, id, k, now) && !twice) { asked.current = { id, k, at: Date.now() }; /* On the clock, without a sound: a note over the buttons would hide the one to tap. */ setLast({ text: k === 'bkb' ? t.tc.panel.noBkb : t.tc.panel.early, at: Date.now() }); return; }
        if (asked.current) setLast(null); asked.current = null; mark((m, now) => { const taps = tapped(m.taps ?? [], { id, k, at: now }); return taps === m.taps ? m : { ...m, taps }; }); },
      /** The clock over the other pages, put away until the next match. It keeps counting. */ hide: () => { setMatch((m) => (m ? { ...m, hid: true } : m)); tell(t.tc.panel.hidden); }, level: (id: number, n: number) => mark((m) => ({ ...m, lv: { ...m.lv, [id]: n } })), /** They saw that this enemy has the talent for it, or not. */ talent: (id: number, on: boolean) => mark((m) => ({ ...m, tal: [...(m.tal ?? []).filter((x) => x !== id), ...(on ? [id] : [])] })),
      takeBack: () => mark((m) => { const x = lastMark(m); return x ? without(m, x) : m; }), /** Any mark, not only the last one. */ drop: (x: Mark) => mark((m) => without(m, x)),
      /** The last thing they did, whatever it was. */ back: () => edit(undone), /** More or fewer seconds left for one mark. */ move: (x: Mark, sec: number) => mark((m, now) => moved(m, x, sec, now)), /** One kind of thing put away until the next match. */ away: (k: Thing) => mark((m) => ({ ...m, off: [...(m.off ?? []), k] })),
      end: () => setMatch(null), change: (x: Partial<Setup>) => setSetup((v) => ({ ...v, ...x })),
    };
  }, [match, setup, last, warn, t]);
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
/** Something worked out from the clock. The part that shows it is drawn again only when the answer changes, so a panel left open all match costs the computer next to nothing. */
export function useNow<T extends string | number | boolean | null>(m: Match | null, of: (now: number) => T): T {
  const last = useRef(of); last.current = of; const get = () => last.current(m ? clockOf(m, Date.now()) : 0), [, set] = useState<T>(get);
  useEffect(() => { if (!m) return; const id = setInterval(() => set(get()), 250); return () => clearInterval(id); }, [m]);
  return get();
}
/** What just sounded, for a few seconds. */
const fresh = (last: { text: string; at: number } | null) => (last && Date.now() - last.at < 12_000 ? last.text : null);
export { fresh, nameOf };
/** The clock stays on top of every other page while a match runs. */
export function TimerBar() {
  const { t } = useStore(), { go } = useNav(), { match, setup, last, hide } = useMatch(), now = useClock(match); if (!match || match.hid) return null;
  const next = coming(match, now, setup.on)[0], text = fresh(last) ?? (next ? `${nameOf(t, next)}: ${mmss(next.at - now)}` : t.pn.title);
  const ink = fresh(last) ? '#2A0B04' : c.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: fresh(last) ? c.hot : c.raised, borderBottomWidth: 1, borderBottomColor: c.line }}>
      <Pressable testID="timer-bar" accessibilityRole="button" accessibilityLabel={t.pn.title} onPress={() => go({ k: 'panel' })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingLeft: 16 }}>
        <Head size={26} color={ink}>{mmss(now)}</Head><Tx bold numberOfLines={1} color={ink} style={{ flex: 1 }}>{match.held !== null ? t.gr.paused : text}</Tx>
      </Pressable>
      <Pressable testID="timer-hide" accessibilityRole="button" accessibilityLabel={t.tc.panel.hide} onPress={hide} style={({ pressed }) => ({ width: 52, minHeight: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold size={24} color={ink} style={{ lineHeight: 26 }}>×</Tx></Pressable>
    </View>
  );
}
