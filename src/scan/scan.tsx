import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DATA_URL } from '../config';
import { heroById, useStore } from '../store';
import { useMatch, what } from '../timer';
import { say } from '../toast';
import { speak } from '../voice';
import { host, marksFile, onKeys, share, type Eye } from './eye';
import { ACTS, actOf, clean, EMPTY, pressed, vk, type Act, type Keys } from './keys';
import { look, mind, next, playing, teams, type Found, type Mind } from './match';
import { laneOf, rivals, type Rival } from './order';
import { bytes, clockIn, DIGIT, DIGITS, FACE, heroesIn, mineIn, rows, search, sideIn, SKILL, type Marks, type Seen, type Set } from './see';

/** `off`: nobody asked to look. `none`: looking, and no match on the screen. `on`: a match is there. */
export type State = 'off' | 'none' | 'on';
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
function teach(set: Set, id: number, v: Float32Array) { if (v.length !== FACE.w * FACE.h) return; const f = new Float32Array(set.faces.length + v.length); f.set(set.faces); f.set(v, set.faces.length); set.faces = f; set.heroes = [...set.heroes, id]; }

function useScanner() {
  const { t, lang, snap, foes, seat, keys: mine, setKeys, setDraft } = useStore(), { match, sync, tap, fell, takeBack, setup } = useMatch(), keys = mine ?? EMPTY;
  const [eye, setEye] = useState<Eye | null>(host?.eye ?? null), [state, setState] = useState<State>(host ? 'none' : 'off'), [found, setFound] = useState<Found | null>(null), [bad, setBad] = useState<Act[]>([]), [fail, setFail] = useState(false);
  const brain = useRef<Mind>(mind()), told = useRef<0 | 1 | null>(null), seen = useRef<Seen[]>([]), wake = useRef<() => void>(() => {}), synced = useRef(0);

  // One look after another, each when the last one has finished. Nothing runs while nobody looks.
  useEffect(() => {
    if (!eye) return; let live = true, timer: ReturnType<typeof setTimeout>, turn = 0, fit = { size: 1, down: 0 };
    const once = async () => {
      let wait = 5;
      try {
        const k = await (kit ??= load()), m = brain.current, needs = !m.found || m.found.me === null, shot = await eye.look(needs); if (!live) return; setFail(false);
        if (shot) {
          const at = { ...shot.top, s: shot.top.s * fit.size, top: shot.top.top + fit.down * shot.top.s }; let seats = heroesIn(at, k.set);
          if (seats.filter((x) => x.id).length < 5 && turn++ % 2) { const x = search(shot.top, k.set, turn >> 1); if (x) { fit = x; seats = heroesIn({ ...shot.top, s: shot.top.s * x.size, top: shot.top.top + x.down * shot.top.s }, k.set); } }
          const ids = seats.map((x) => x.id).filter(Boolean), own = shot.low && ids.length > 5 ? mineIn(shot.low, ids, k.owners, k.skills, turn % 3 === 2 ? 40 : 10) : null, l = { at: shot.at, seats, side: sideIn(at, shot.pic), mine: own?.id ?? null, clock: clockIn(at, k.digits) };
          if (playing(l)) seen.current = seats;
          const was = m.found?.match, now = look(m, l); if (now.found && now.found.match !== was) told.current = null;
          if (now.found && told.current !== null) now.found = { ...now.found, side: told.current };
          brain.current = now; setState(playing(l) ? 'on' : now.found && now.empty < 3 ? 'on' : 'none'); setFound((f) => (JSON.stringify(f) === JSON.stringify(now.found) ? f : now.found)); wait = next(now);
        } else { brain.current = { ...m, empty: m.empty + 1, last: null }; if (brain.current.empty > 1) setState('none'); }
      } catch (e) { kit = null; console.warn('The screen could not be read', e); if (live) setFail(true); wait = 15; }
      if (live) timer = setTimeout(once, wait * 1000);
    };
    wake.current = () => { clearTimeout(timer); once(); }; once();
    return () => { live = false; clearTimeout(timer); wake.current = () => {}; };
  }, [eye]);

  // What was found goes to the panel: rivals, allies, your hero and the clock.
  const last = useRef('');
  useEffect(() => {
    if (!found) return; const x = teams(found); if (!x) return; const text = JSON.stringify([found.match, x]); if (text === last.current) return;
    const other = !last.current || JSON.parse(last.current)[0] !== found.match; last.current = text; const lane = x.me ? laneOf(snap, x.me, x.mates, x.foes, other ? {} : seat) : null; setDraft({ foes: x.foes, mates: x.mates, me: x.me, ...(other ? { rival: [], seat: {} } : {}), ...(lane ? { pos: lane.pos, rival: lane.rival } : {}) });
    // Only what was found decides when: a change of theirs in the panel stays until the picture says something new.
  }, [found, setDraft, snap, seat]);
  const clock = found?.clock, game = found?.match ?? 0;
  useEffect(() => { if (!clock) return; sync(clock, synced.current !== game); synced.current = game; }, [clock, game, sync]);

  const list = useMemo<Rival[]>(() => rivals(snap, foes, seat, keys.bar), [snap, foes, seat, keys.bar]);
  /** One press: the mark goes in with the second of the game it was made, and the voice says what it understood. */
  const act = useCallback((a: Act) => {
    if (!match) { say(t.pn.first); return; } const done = (text: string) => { say(text); if (setup.voice) speak(text, lang); };
    if (a === 'undo') { takeBack(); done(t.ky.undone); return; } if (a === 'roshan' || a === 'tormentor') { fell(a); done(t.pn[a]); return; }
    const n = Number(a[0]), k = a.slice(1) as 'ult' | 'bkb' | 'back', x = list.find((r) => r.n === n); if (!x) { say(t.ky.nobody(n)); return; }
    tap(x.id, k); done(t.pn.of(what(t, k), heroById.get(x.id)?.name ?? ''));
  }, [match, list, t, lang, setup.voice, tap, fell, takeBack]);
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

  return useMemo(() => ({
    state, found, fail, list, keys, bad, act,
    /** The browser asks which screen to look at. */ start: async () => { try { const e = await share(() => { setEye(null); setState('off'); }); if (e) { setEye(e); setState('none'); } } catch { say(t.ky.noShare, true); } },
    stop: () => { eye?.stop(); if (!host) { setEye(null); setState('off'); } },
    /** They say which side they play in: only needed when the picture doesn't tell. */
    pick: (side: 0 | 1) => { told.current = side; const f = brain.current.found; if (f) { brain.current = { ...brain.current, found: { ...f, side } }; setFound({ ...f, side }); } },
    /** They say who a portrait is, and from then on it is known on this device. */
    name: async (i: number, id: number) => {
      const s = seen.current[i], k = await kit; if (!s || !k) return; teach(k.set, id, s.cut);
      const all = JSON.parse((await AsyncStorage.getItem(FACES).catch(() => null)) ?? '[]') as Face[]; AsyncStorage.setItem(FACES, JSON.stringify([...all, { id, v: [...s.cut].map((v) => Math.round(v * 1e4) / 1e4) }].slice(-MOST))).catch(() => {});
      wake.current();
    },
    setKeys: (k: Keys) => setKeys(clean(k)), listen: (f: ((e: KeyboardEvent) => boolean) | null) => { listening.current = f; setChoosing(!!f); },
  }), [state, found, fail, list, keys, bad, act, eye, t, setKeys]);
}
const Context = createContext<ReturnType<typeof useScanner> | null>(null);
export const ScanProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useScanner()}>{children}</Context.Provider>;
export const useScan = () => useContext(Context)!;
