import AsyncStorage from '@react-native-async-storage/async-storage';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useNav } from './nav';
import { open, spoken, type Shown } from './overlay/cells';
import { KEYS, kindsOn, lastMark, moved, returned, span, step, tapped, tooSoon, turned, undone, without, type Fall, type Key, type Mark, type Tap } from './panel/live';
import { heroById, items, useStore } from './store';
import { clockOf, coming, forgotten, leadOf, THINGS, unsure, warnings, type Match, type Next, type Off, type Thing } from './timings';
import type { Strings } from './i18n';
import { c, Head, Tx } from './ui';
import { say as tell } from './toast';
import { again, byLead, joined, warned } from './lines';
import { bring, buzz, speak, type Heard } from './voice';

export { LEADS } from './lines';
interface Setup { lead: number; voice: boolean; buzz: boolean; on: Thing[]; /** Enemy ultimates, Black King Bars and buybacks that come back, and which of the three when it isn't all of them. */ foes: boolean; kinds?: Key[] }
const KEY = 'lh.timer', START: Setup = { lead: 15, voice: true, buzz: true, on: THINGS, foes: true }, LONGEST = 4 * 3600_000;
/** 754 -> 12:34. Before 0:00 it shows a minus. */
export const mmss = (v: number) => { const s = Math.floor(Math.abs(v)); return `${v < 0 && s ? '\u2212' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const nameOf = (t: Strings, x: Next) => (x.kind === 'may' ? t.gr.roshMay : x.kind === 'sure' ? t.gr.roshSure : t.gr.things[x.k]);
/** One sentence for everything that comes at the same moment: "Power rune and Bounty runes in 15 seconds". */
export const sentence = (t: Strings, list: Next[], lead: number) => t.gr.sayIn(joined(list.map((x, i) => { const w = x.kind === 'may' ? t.gr.sayMay : x.kind === 'sure' ? t.gr.saySure : t.gr.say[x.k]; return i && x.k !== 'roshan' && x.k !== 'tormentor' ? w[0].toLowerCase() + w.slice(1) : w; }), t.gr.sayAnd), lead);

/** How long until what an enemy used is back, with the level the person marked. */
export const spanOf = (m: Match, x: Pick<Tap, 'id' | 'k'>) => { const h = heroById.get(x.id); return h ? span(h, x.k, items, m.lv?.[x.id], m.tal?.includes(x.id)) : null; };
export const what = (t: Strings, k: Key) => (k === 'ult' ? t.pn.big : k === 'bkb' ? t.pn.bkb : t.pn.back);
function useTimer() {
  const { t, lang } = useStore(), [match, setMatch] = useState<Match | null>(null), [chosen, setSetup] = useState<Setup>(START), /** What they chose to see over the game: nothing else is said. */ [shown, follow] = useState<Shown | null>(null), setup = useMemo<Setup>(() => ({ ...chosen, ...spoken(chosen, shown) }), [chosen, shown]), [last, setLast] = useState<{ text: string; at: number } | null>(null), ready = useRef(false);
  /** The detector doesn't see the match right now, so no warning sounds. */ const [blind, setBlind] = useState(false);
  /** The match that was just called over, to go on with it if it wasn't. */ const kept = useRef<Match | null>(null), now = useRef(match); now.current = match;
  /** Who follows the match on the screen: a warning goes through here first, and only sounds if the match is still there. null: nobody looks. */ const gate = useRef<((sound: () => void) => void) | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((x) => {
      const v = JSON.parse(x ?? 'null'); if (v?.setup) setSetup({ ...START, ...v.setup });
      if (v?.match && Date.now() - v.match.zero < LONGEST) setMatch(v.match);
    }).catch(() => {}).finally(() => { ready.current = true; });
  }, []);
  useEffect(() => { if (ready.current) AsyncStorage.setItem(KEY, JSON.stringify({ match, setup: chosen })).catch(() => {}); }, [match, chosen]);
  const warn = useCallback((text: string, said: string[], /** The voice was turned on with this same tap. */ on = setup.voice): Promise<Heard> => { setLast({ text, at: Date.now() }); const x = on ? speak(text, lang, said) : Promise.resolve<Heard>('none'); if (setup.buzz) buzz(); return x; }, [setup, lang]);
  // The recordings of this match, before the first one is needed: the warnings and the enemies somebody marked.
  const marked = (match?.taps ?? []).map((x) => x.id).join(); useEffect(() => { if (match && setup.voice) bring(lang, ['base', ...new Set([setup.lead, ...(setup.on.includes('stack') ? [leadOf('stack', setup.lead)] : [])].map(String)), ...marked.split(',').filter(Boolean).map((x) => `h${x}`)]); }, [!!match, setup.voice, setup.lead, setup.on, lang, marked]);
  /** The first tap on an ultimate that can't be learned yet: it waits for a second one. */ const asked = useRef<{ id: number; k: Key; at: number } | null>(null);
  /** The last warning sent. When the clock of the screen corrects ours by half a second, the same second passes twice. */ const sent = useRef({ text: '', at: 0 });
  const finish = useCallback(() => { kept.current = now.current; setMatch(null); setLast(null); }, []);
  const running = !!match && match.held === null;
  useEffect(() => {
    if (!running) return;
    activateKeepAwakeAsync(KEY).catch(() => {});
    let from = clockOf(match, Date.now());
    const id = setInterval(() => {
      const to = clockOf(match, Date.now()), list = warnings(match, from, to, setup.lead, setup.on).filter((x) => !shown || x.k === 'stack' || open(shown, x.k, x.at)), mine = kindsOn(setup), back = returned(match.taps ?? [], (x) => spanOf(match, x), from, to).filter((x) => mine.includes(x.tap.k)); from = to;
      const said = [...byLead(list, setup.lead).map(([n, l]) => sentence(t, l, n)), ...back.map(({ tap, sure }) => (sure ? t.pn.sayBack : t.pn.sayMay)(what(t, tap.k), heroById.get(tap.id)!.name))], pieces = [...byLead(list, setup.lead).flatMap(([n, l]) => warned(l, n)), ...back.map(({ tap, sure }) => again(tap.id, tap.k, sure))];
      if (!gate.current && unsure(match, to)) { if (forgotten(match, to)) { finish(); tell(t.ky.over.done); } return; }
      if (said.length) { const text = said.join('. '); if (text === sent.current.text && Date.now() - sent.current.at < 8000) return; sent.current = { text, at: Date.now() }; if (gate.current) gate.current(() => warn(text, pieces)); else warn(text, pieces); }
    }, 400);
    return () => { clearInterval(id); try { deactivateKeepAwake(KEY)?.catch?.(() => {}); } catch { /* It was not on. */ } };
  }, [running, match, setup, shown, t, warn, finish]);
  return useMemo(() => {
    const edit = (fn: (m: Match, clock: number) => Match) => setMatch((m) => (m ? fn(m, clockOf(m, Date.now())) : m)), /** The same for what the person marks: it can be undone. */ mark = (fn: (m: Match, clock: number) => Match) => edit((m, now) => ({ ...step(m, fn(m, now)), sure: now, asks: undefined }));
    return {
      match, setup, last, warn, gate, finish, blind, setBlind,
      /** It wasn't over: everything as it was, and the clock where it would be. */ resume: () => { const m = kept.current; if (m) setMatch((x) => x ?? m); },
      /** The match goes on, says the person. */ stillOn: () => edit((m, now) => ({ ...m, sure: now, asks: undefined })), /** Nobody looks at the screen any more, and it wasn't the person who said so here. */ doubt: () => edit((m, now) => ({ ...m, asks: now })),
      begin: (clock = 0) => setMatch({ zero: Date.now() - clock * 1000, held: null, roshan: [], tormentor: [] }),
      /** The clock read on the screen. It only moves ours when they differ by more than what isn't sure yet. `fresh`: another match, so what was marked goes. */
      sync: (x: { sec: number; at: number; still: boolean; slack?: number }, fresh: boolean) => setMatch((old) => {
        const m = !old || fresh ? { zero: 0, held: null, roshan: [], tormentor: [] } : old, zero = x.at - (x.sec + (x.slack ?? 1) / 2) * 1000; if (x.still) return m.held !== null && Math.abs(m.held - x.sec) < 1.5 && m === old ? m : { ...m, held: x.sec };
        return m === old && m.held === null && Math.abs(m.zero - zero) < (x.slack === undefined ? 1200 : Math.max(150, x.slack * 500)) ? m : { ...m, zero, held: null };
      }),
      shift: (sec: number) => edit((m) => (m.held !== null ? { ...m, held: Math.max(0, m.held + sec) } : { ...m, zero: Math.min(Math.max(Date.now(), m.zero), m.zero - sec * 1000) })),
      hold: () => edit((m, now) => (m.held === null ? { ...m, held: now } : { ...m, zero: Date.now() - m.held * 1000, held: null })),
      fell: (k: Fall) => mark((m, now) => ({ ...m, [k]: [...(m[k] ?? []), now] })), /** Who took the last Aegis: they saw it. The same one again: nobody said. */ holds: (id: number) => mark((m) => ({ ...m, holder: m.holder?.n === m.roshan.length && m.holder.id === id ? undefined : { n: m.roshan.length, id } })), undo: (k: 'roshan' | 'tormentor') => mark((m) => ({ ...m, [k]: m[k].slice(0, -1) })),
      tap: (id: number, k: Key) => {
        const now = match ? clockOf(match, Date.now()) : 0, twice = asked.current?.id === id && asked.current.k === k && Date.now() - asked.current.at < 8000;
        if (match && tooSoon(match, id, k, now) && !twice) { asked.current = { id, k, at: Date.now() }; /* On the clock, without a sound: a note over the buttons would hide the one to tap. */ setLast({ text: k === 'bkb' ? t.tc.panel.noBkb : t.tc.panel.early, at: Date.now() }); return; }
        if (asked.current) setLast(null); asked.current = null; mark((m, now) => { const taps = tapped(m.taps ?? [], { id, k, at: now }); return taps === m.taps ? m : { ...m, taps }; }); },
      /** The clock over the other pages, put away until the next match. It keeps counting. */ hide: () => { setMatch((m) => (m ? { ...m, hid: true } : m)); tell(t.tc.panel.hidden); }, level: (id: number, n: number) => mark((m) => ({ ...m, lv: { ...m.lv, [id]: n } })), /** They saw that this enemy has the talent for it, or not. */ talent: (id: number, on: boolean) => mark((m) => ({ ...m, tal: [...(m.tal ?? []).filter((x) => x !== id), ...(on ? [id] : [])] })),
      takeBack: () => mark((m) => { const x = lastMark(m); return x ? without(m, x) : m; }), /** Any mark, not only the last one. */ drop: (x: Mark) => mark((m) => without(m, x)),
      /** The last thing they did, whatever it was. */ back: () => edit(undone), /** More or fewer seconds left for one mark. */ move: (x: Mark, sec: number) => mark((m, now) => moved(m, x, sec, now)), /** One kind of thing put away until the next match. */ away: (k: Off) => mark((m) => ({ ...m, off: [...(m.off ?? []), k] })),
      /** The player has this item, or doesn't after all. */ got: (k: string, on: boolean) => edit((m) => ({ ...m, got: [...(m.got ?? []).filter((x) => x !== k), ...(on ? [k] : [])] })), /** Seen in their own slots: it only adds. */ seen: (l: string[]) => edit((m) => { const more = l.filter((k) => !m.got?.includes(k)); return more.length ? { ...m, got: [...(m.got ?? []), ...more] } : m; }),
      end: () => setMatch(null), change: (x: Partial<Setup>) => setSetup((v) => ({ ...v, ...x })), follow, /** What they turned off for the voice before there was one switch for both. */ mute: (k: Thing | Key) => (THINGS.includes(k as Thing) ? !chosen.on.includes(k as Thing) : KEYS.includes(k as Key) && !kindsOn(chosen).includes(k as Key)),
      /** One notice on or off for the voice. */ voiceFor: (k: Thing | Key, on: boolean) => setSetup((v) => (THINGS.includes(k as Thing) ? { ...v, on: THINGS.filter((x) => (x === k ? on : v.on.includes(x))) } : KEYS.includes(k as Key) ? { ...v, ...turned(v, k as Key, on) } : v)),
    };
  }, [match, setup, chosen, last, warn, t, blind, finish]);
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
/** The question of a clock that can't see the screen, when most matches are already over. Without a yes it stays quiet. */
export const useAsks = () => { const { match, gate } = useMatch(); return useNow(match, (now) => !!match && match.held === null && !gate.current && unsure(match, now)); };
/** The clock stays on top of every other page while a match runs. */
export function TimerBar() {
  const { t } = useStore(), { go } = useNav(), { match, setup, last, hide, blind } = useMatch(), now = useClock(match), asks = useAsks(); if (!match || match.hid) return null;
  const next = coming(match, now, setup.on)[0], text = asks ? t.ky.ask.t : blind ? t.ky.hush : fresh(last) ?? (next ? `${nameOf(t, next)}: ${mmss(next.at - now)}` : t.pn.title);
  const ink = fresh(last) ? c.onFresh : c.ink;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: fresh(last) ? c.fresh : c.raised, borderBottomWidth: 1, borderBottomColor: c.line }}>
      <Pressable testID="timer-bar" accessibilityRole="button" accessibilityLabel={t.pn.title} onPress={() => go({ k: 'panel' })} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingLeft: 16 }}>
        <Head size={26} color={ink}>{mmss(now)}</Head><Tx bold numberOfLines={1} color={ink} style={{ flex: 1 }}>{match.held !== null ? t.gr.paused : text}</Tx>
      </Pressable>
      <Pressable testID="timer-hide" accessibilityRole="button" accessibilityLabel={t.tc.panel.hide} onPress={hide} style={({ pressed }) => ({ width: 52, minHeight: 48, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Tx bold size={24} color={ink} style={{ lineHeight: 26 }}>×</Tx></Pressable>
    </View>
  );
}
