import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DATA_URL } from '../config';
import { hold } from '../online';
import { heroById, useStore } from '../store';
import { useMatch, what } from '../timer';
import { GOOD_FOR } from '../timings';
import { say } from '../toast';
import { plain, used } from '../lines';
import { bring, speak } from '../voice';
import { host, marksFile, onKeys, share, show, type Eye, type No } from './eye';
import { ACTS, actOf, clean, EMPTY, HANDS, pressed, TIP_HANDS, vk, type Act, type Hand, type Keys, type TipHand } from './keys';
import { calm, look, mind, next, playing, QUICK, sameMatch, teams, watchClock, watchEnd, type Found, type Lost, type Mind, type Sight } from './match';
import { laneOf, rivals, type Rival } from './order';
import { blank, bytes, clockIn, clockIs, DIGIT, DIGITS, FACE, fitted, heroesIn, mineIn, PLAIN, rows, search, sideIn, SKILL, type Marks, type Seen, type Set } from './see';

/** `off`: nobody asked to look. `none`: looking, and no match on the screen. `on`: a match is there. */
export type State = 'off' | 'none' | 'on';
/** What gets in the way: a page of the browser instead of the game, a black picture, a picture without the bar, or nothing to look at. */
export type Why = 'page' | 'black' | 'bar' | 'gone' | null;
interface Kit { set: Set; owners: number[]; skills: Float32Array; digits: Float32Array }
/** Portraits of special skins that this person named, kept on this device. */
const FACES = 'lh.faces', MOST = 40;
type Face = { id: number; v: number[] };

let kit: Promise<Kit> | null = null;
async function load(): Promise<Kit> {
  const here = (await marksFile().catch(() => null)) as Marks | null, known = here && [...heroById.keys()].every((id) => here.heroes.includes(id));
  // A hero that came after this version of the page: the newest marks have it.
  const m = known ? here : ((await fetch(`${DATA_URL}marks.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)) as Marks | null) ?? here; if (!m) throw new Error('no marks');
  const own = JSON.parse((await AsyncStorage.getItem(FACES).catch(() => null)) ?? '[]') as Face[], set: Set = { heroes: [...m.heroes], faces: rows(bytes(m.faces), FACE.w * FACE.h) }; for (const f of own) teach(set, f.id, Float32Array.from(f.v));
  return { set, owners: m.owners, skills: rows(bytes(m.skills), SKILL.w * SKILL.h), digits: rows(bytes(DIGITS), DIGIT.w * DIGIT.h) };
}
/** The same marks for whoever else reads the skills on the screen: they are loaded once. */
export const kitNow = () => (kit ??= load());
function teach(set: Set, id: number, v: Float32Array) { if (v.length !== FACE.w * FACE.h) return; const f = new Float32Array(set.faces.length + v.length); f.set(set.faces); f.set(v, set.faces.length); set.faces = f; set.heroes = [...set.heroes, id]; }

function useScanner() {
  const { t, lang, snap, foes, mates, me, pos, rival, seat, keys: mine, setKeys, setDraft } = useStore(), { match, sync, tap, fell, back, setup, gate, finish, resume, doubt, setBlind } = useMatch(), keys = mine ?? EMPTY;
  const [eye, setEye] = useState<Eye | null>(host?.eye ?? null), [state, setState] = useState<State>(host ? 'none' : 'off'), [found, setFound] = useState<Found | null>(null), [bad, setBad] = useState<Act[]>([]), [fail, setFail] = useState(false), [no, setNo] = useState<No | null>(null), [why, setWhy] = useState<Why>(null), [view, setView] = useState(''), [lost, setLost] = useState<Lost | null>(null);
  const hand = useRef<((a: Hand) => void) | null>(null), tipHand = useRef<((a: TipHand) => void) | null>(null), brain = useRef<Mind>(mind()), told = useRef<0 | 1 | null>(null), seen = useRef<Seen[]>([]), wake = useRef<() => void>(() => {}), synced = useRef(0);

  /** The match on the screen is over. What there was is kept, because the same one can come back. */
  const [over, setOver] = useState(false), ended = useRef<{ match: number; sec: number; at: number; last: string; draft: Parameters<typeof setDraft>[0] } | null>(null), draft = useRef<Parameters<typeof setDraft>[0]>({}); draft.current = { foes, mates, me, pos, rival, seat };
  const sight = useRef<Sight>('there'), /** They said that the match goes on although it can't be seen: until when their word counts. */ trust = useRef(0), end = useRef(watchEnd()), last = useRef('');
  const close = useCallback(() => {
    const m = brain.current, k = m.found?.clock; if (!m.found || !k) return; ended.current = { match: m.found.match, sec: k.still ? k.sec : k.sec + (gone.current - k.at) / 1000, at: gone.current, last: last.current, draft: draft.current };
    brain.current = { ...m, found: { ...m.found, clock: null }, last: null }; end.current = watchEnd(); last.current = ''; setFound(null); setLost(null); setState('none'); setWhy(null); setView(''); finish(); setDraft({ foes: [], mates: [], me: undefined, rival: [], seat: {} }); setOver(true); say(words.current.over.done);
  }, [finish, setDraft]);
  /** The same match again: the clock, the marks and the heroes as they were. */
  const reopen = useCallback(() => { const x = ended.current; if (!x) return; ended.current = null; last.current = x.last; setOver(false); resume(); setDraft(x.draft); }, [resume, setDraft]);
  const words = useRef(t.ky); words.current = t.ky; /** When the match was last seen. */ const gone = useRef(0), ends = useRef({ close, reopen }); ends.current = { close, reopen };
  /** Warnings that wait for one more look: they only sound if the match is still on the screen. */ const waiting = useRef<{ sound: () => void; until: number }[]>([]);
  const heard = useCallback((there: boolean, twice: boolean) => { const l = waiting.current; if (!l.length || (!there && !twice)) return; waiting.current = []; if (there) l.forEach((x) => { if (Date.now() < x.until) x.sound(); }); }, []);

  useEffect(() => { hold(!!eye && !host); return () => hold(false); }, [eye]);
  // One look after another, each when the last one has finished. Nothing runs while nobody looks.
  useEffect(() => {
    if (!eye) return; let live = true, busy = false, rush = false, timer: ReturnType<typeof setTimeout>, turn = 0, blind = 0, fit = PLAIN; const read = watchClock(), /** Never at the same point of the second: that is what makes the clock exact. */ soon = () => QUICK - ((turn * 0.618) % 1); // Not a timer: the browser makes those wait a whole second while the page is behind the game.
    const rest = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
    /** What this look means for the match: a warning that waited, and whether it is over. */
    const saw = (s: Sight, still: boolean) => { sight.current = s; if (s === 'there') { gone.current = Date.now(); trust.current = 0; } heard(s === 'there' && !still, read.missed > 1 || s === 'none'); if (end.current.take(Date.now(), s) && Date.now() > trust.current && !ended.current) ends.current.close(); };
    /** What there is to show. A match that was called over stays closed until its own clock is read again. */
    const known = (f: Found | null): Found | null => {
      const x = ended.current; if (!x || !f) return f; if (f.match === x.match) { if (!f.clock) return null; if (sameMatch(x, f.clock)) { ends.current.reopen(); return f; } f = { ...f, match: f.match + 1 }; brain.current = { ...brain.current, found: f }; }
      ended.current = null; setOver(false); return f;
    };
    const once = async () => {
      if (busy) { rush = true; return; } busy = true; let wait = 5;
      try {
        const k = await kitNow(), m = brain.current, needs = !m.found || m.found.me === null, whole = calm(m);
        // In between, only the clock: a pause or a clock that is gone shows in seconds, and it costs the computer next to nothing.
        if (eye.quick && whole && read.missed < 2 && fit === PLAIN && ++turn % 5) {
          const shot = await eye.look(false, true); if (!live) return; setFail(false); const l = { at: shot?.at ?? Date.now(), seats: seen.current, side: null, mine: null, clock: shot ? clockIn(shot.top, k.digits) : null }, now = shot ? look(m, l) : m;
          brain.current = now; if (now.found) setFound((f) => (JSON.stringify(f) === JSON.stringify(now.found) ? f : now.found)); setLost(read.take(l, now.found, !!shot, (sec) => !!shot && clockIs(shot.top, k.digits, sec)));
          if (!shot) saw('none', false); else if (!read.missed) saw('there', !!now.found?.clock?.still); wait = read.missed ? 1.5 : Math.min(soon(), next(now)); return;
        }
        const shot = await eye.look(needs); if (!live) return; setFail(false);
        if (shot) {
          const black = blank(shot.top); let at = fitted(shot.top, fit), seats = heroesIn(at, k.set), clock = clockIn(at, k.digits); turn++;
          // Nobody in the usual place: a window with its title or another shape of screen has the bar somewhere else. Not at every look: it is a second of work, in small pieces.
          if (!playing({ seats, clock }) && !black && blind++ % 3 === 0) { const x = await search(shot.top, k.set, k.digits, rest); if (!live) return; if (x) { fit = x; at = fitted(shot.top, x); seats = heroesIn(at, k.set); clock = clockIn(at, k.digits); } }
          // The skills hang from the bottom of the picture, not from the top.
          const ids = seats.map((x) => x.id).filter(Boolean), low = shot.low && { ...shot.low, s: shot.low.s * fit.size, top: shot.low.top + 1080 * (1 - fit.size) * shot.low.s }, own = low && ids.length > 1 ? mineIn(low, ids, k.owners, k.skills, turn % 3 === 2 ? 40 : 10) : null, l = { at: shot.at, seats, side: sideIn(at, shot.pic), mine: own?.id ?? null, clock };
          if (playing(l)) { blind = 0; setWhy(null); setView(''); } else if (!m.found) { setWhy(eye.page ? 'page' : black ? 'black' : 'bar'); setView(show(shot.pic)); }
          if (playing(l)) seen.current = seats;
          const was = m.found?.match, now = look(m, l); if (now.found && now.found.match !== was) told.current = null;
          if (now.found && told.current !== null) now.found = { ...now.found, side: told.current };
          brain.current = now; const f1 = known(now.found); setState(playing(l) ? 'on' : f1 && now.empty < 3 ? 'on' : 'none'); setFound((f) => (JSON.stringify(f) === JSON.stringify(f1) ? f : f1)); const away = read.take(l, now.found, playing(l), (sec) => clockIs(at, k.digits, sec)); setLost(f1 ? away : null); wait = !eye.quick || !now.found?.clock ? (waiting.current.length && read.missed === 1 ? 1.5 : next(now)) : away ? QUICK : read.missed ? 1.5 : Math.min(soon(), next(now));
          saw(playing(l) ? 'there' : black ? 'none' : 'else', !!now.found?.clock?.still);
        } else { setLost(read.take({ at: Date.now(), clock: null }, m.found, false)); brain.current = { ...m, empty: m.empty + 1, last: null }; if (brain.current.empty > 1) setState('none'); if (!m.found) { setWhy('gone'); setView(''); } saw('none', false); }
      } catch (e) { kit = null; console.warn('The screen could not be read', e); if (live) setFail(true); wait = 15; }
      finally { busy = false; if (live) { clearTimeout(timer!); timer = setTimeout(once, rush ? 0 : wait * 1000); rush = false; } }
    };
    wake.current = () => { clearTimeout(timer); once(); }; once();
    return () => { live = false; clearTimeout(timer); wake.current = () => {}; };
  }, [eye, heard]);

  // What was found goes to the panel: rivals, allies, your hero and the clock.
  const laneDone = useRef(0);
  useEffect(() => {
    if (!found) return; const x = teams(found); if (!x) return; const text = JSON.stringify([found.match, x]); if (text === last.current) return;
    const other = !last.current || JSON.parse(last.current)[0] !== found.match; last.current = text;
    // The guessed position goes in once per match, when their hero is first known. After that their own tap is the truth: re-guessing on every new look put Magnus mid back to offlane (owner, Dec 31 2026).
    const lane = x.me && laneDone.current !== found.match ? laneOf(snap, x.me, x.mates, x.foes, other ? {} : seat) : null;
    if (lane) { laneDone.current = found.match; const h = heroById.get(x.me!); if (h && lane.pos) say(t.tc.panel.seatAsk(h.name, t.posName[lane.pos])); }
    setDraft({ foes: x.foes, mates: x.mates, me: x.me, ...(other ? { rival: [], seat: {} } : {}), ...(lane ? { pos: lane.pos, rival: lane.rival } : {}) });
  }, [found, setDraft, snap, seat, t]);
  const clock = found?.clock, game = found?.match ?? 0;
  useEffect(() => { if (!clock) return; sync(clock, synced.current !== game); synced.current = game; }, [clock, game, sync]);

  useEffect(() => { setBlind(!!lost?.off); }, [lost, setBlind]);
  // A warning of the clock looks at the screen first. Without the detector, or before it has read a clock, there is nothing to look at.
  const follows = !!eye && !!clock && !!match; useEffect(() => { gate.current = !follows ? null : (sound) => { if (Date.now() < trust.current) { sound(); return; } waiting.current.push({ sound, until: Date.now() + 5000 }); wake.current(); }; return () => { gate.current = null; }; }, [follows, gate]);

  // Their recordings, ready before the first key.
  const them = foes.join(), going = !!match && setup.voice; useEffect(() => { if (going) bring(lang, ['base', ...them.split(',').filter(Boolean).map((x) => `h${x}`)]); }, [going, them, lang]);
  const list = useMemo<Rival[]>(() => rivals(snap, foes, seat, keys.bar), [snap, foes, seat, keys.bar]);
  /** One press: the mark goes in with the second of the game it was made, and the voice says what it understood. */
  const act = useCallback((a: Act) => {
    if ((HANDS as string[]).includes(a)) { hand.current?.(a as Hand); return; } if ((TIP_HANDS as string[]).includes(a)) { tipHand.current?.(a as TipHand); return; }
    if (!match) { say(t.pn.first); return; } const done = (text: string, said: string) => { say(text); if (setup.voice) speak(text, lang, [said]); };
    if (a === 'undo') { back(); done(t.ky.undone, plain('undone')); return; } if (a === 'glyph') { fell(a); say(t.ov.kept(t.ov.names.glyph)); return; } if (a === 'roshan' || a === 'tormentor') { fell(a); done(t.pn[a], plain(a)); return; }
    const n = Number(a[0]), k = a.slice(1) as 'ult' | 'bkb' | 'back', x = list.find((r) => r.n === n); if (!x) { say(t.ky.nobody(n)); return; }
    tap(x.id, k); done(t.pn.of(what(t, k), heroById.get(x.id)?.name ?? ''), used(x.id, k));
  }, [match, list, t, lang, setup.voice, tap, fell, back]);
  const doing = useRef(act); doing.current = act; const listening = useRef<((e: KeyboardEvent) => boolean) | null>(null), now = useRef(keys); now.current = keys;
  useEffect(() => host?.onKey((id) => { if (!listening.current && (ACTS as string[]).includes(id)) doing.current(id as Act); }), []);
  useEffect(() => onKeys((e) => {
    if (listening.current) { if (listening.current(e)) { e.preventDefault(); e.stopPropagation(); } return; }
    // Somebody writing in a box is writing. With the program the key already arrived from Windows.
    const el = e.target as HTMLElement | null; if (host || e.repeat || el?.closest?.('input, textarea, [contenteditable]')) return; const b = pressed(e), a = b && actOf(now.current, b); if (a) { e.preventDefault(); doing.current(a); }
  }), []);
  // Windows keeps a key for whoever asked first: while somebody chooses a new one, the old ones are let go.
  const [choosing, setChoosing] = useState(false);
  useEffect(() => { if (!host) return; host.bind(choosing ? [] : ACTS.flatMap((a) => { const b = keys.b[a]; return b ? [{ id: a, vk: vk(b.code), mod: (b.alt ? 1 : 0) | (b.ctrl ? 2 : 0) | (b.shift ? 4 : 0) }] : []; }), (l) => { if (!choosing) setBad(l as Act[]); }); }, [keys, choosing]);

  /** Nobody looks any more, and what was seen is forgotten. What is already on the panel stays: the clock has its own way to end. */
  const off = useCallback(() => { setEye(null); setState('off'); setFound(null); setLost(null); setFail(false); setWhy(null); setView(''); brain.current = mind(); told.current = null; seen.current = []; last.current = ''; synced.current = 0; ended.current = null; setOver(false); trust.current = 0; waiting.current = []; sight.current = 'there'; end.current = watchEnd(); }, []);
  /** They stopped sharing in the browser. If the match was already gone from the screen, it is over. */ const cut = useCallback(() => { const done = sight.current !== 'there' && !!brain.current.found?.clock && Date.now() > trust.current; if (done) close(); else doubt(); off(); }, [close, doubt, off]);
  return useMemo(() => ({
    state, found, fail, no, why, view, list, keys, bad, act, lost, hand, tipHand, over,
    /** It isn't over: on with it, even without seeing it. */ goOn: () => { trust.current = Date.now() + GOOD_FOR * 1000; reopen(); },
    /** The browser asks which screen to look at. Whatever happens, the panel says it. */
    start: async () => {
      if (host) { setNo(null); setEye(host.eye); setState('none'); return; }
      setNo(null); const e = await share(cut).catch((x) => { console.warn('The screen was not shared', x); return 'failed' as const; });
      if (typeof e === 'string') { setNo(e); return; } eye?.stop(); setWhy(null); setView(''); setEye(e); setState('none');
    },
    stop: () => { eye?.stop(); off(); },
    /** Another match: whatever was known of the last one is forgotten, and it keeps looking. */
    again: () => { brain.current = mind(); told.current = null; last.current = ''; synced.current = 0; ended.current = null; setOver(false); trust.current = 0; end.current = watchEnd(); setFound(null); setLost(null); wake.current(); },
    /** Looks again right now. */ recheck: () => wake.current(),
    /** They say which side they play in: only needed when the picture doesn't tell. */
    pick: (side: 0 | 1) => { told.current = side; const f = brain.current.found; if (f) { brain.current = { ...brain.current, found: { ...f, side } }; setFound({ ...f, side }); } },
    /** They say who a portrait is, and from then on it is known on this device. */
    name: async (i: number, id: number) => {
      const s = seen.current[i], k = await kit; if (!s || !k) return; teach(k.set, id, s.cut);
      const all = JSON.parse((await AsyncStorage.getItem(FACES).catch(() => null)) ?? '[]') as Face[]; AsyncStorage.setItem(FACES, JSON.stringify([...all, { id, v: [...s.cut].map((v) => Math.round(v * 1e4) / 1e4) }].slice(-MOST))).catch(() => {});
      wake.current();
    },
    setKeys: (k: Keys) => setKeys(clean(k)), listen: (f: ((e: KeyboardEvent) => boolean) | null) => { listening.current = f; setChoosing(!!f); },
  }), [state, found, fail, no, why, view, list, keys, bad, act, lost, over, eye, off, cut, reopen, setKeys]);
}
const Context = createContext<ReturnType<typeof useScanner> | null>(null);
export const ScanProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useScanner()}>{children}</Context.Provider>;
export const useScan = () => useContext(Context)!;
