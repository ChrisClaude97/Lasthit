import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { OVER_OPEN } from '../config';
import { mayOver } from '../subs';
import { useServer } from '../creators/api';
import { lastMark, levels, markBehind, marksOf, type Mark } from '../panel/live';
import { host, type Game } from '../scan/eye';
import type { Hand } from '../scan/keys';
import { useScan } from '../scan/scan';
import { heroById, items, useStore } from '../store';
import { mmss, useMatch } from '../timer';
import { clockOf, type Match, type Off } from '../timings';
import { say } from '../toast';
import { plain, used } from '../lines';
import { speak } from '../voice';
import { cells, CHIP, chips, following, forPos, heard, notIn, settle, START, type Cell, type Overlay } from './cells';
import { draw, drawChips, sizeOf, type Row } from './draw';
import { HELLO, need, once, SIGN } from './ready';
import { words, type es } from './text';

/** How long a square stays chosen, and how long the row says what a key did, in ms. */
const CHOSEN = 9000, SAID = 2600;
/** The clock on the screen was lost this long ago (ms) and the portraits too: the match is over, so the row goes away. */
const GONE = 20_000;
/** With one screen the panel's own window would sit on top of the game: there it goes behind unless they say otherwise. With two it stays in sight. */
const PIN = 'lh.pin', ALONE = typeof window !== 'undefined' && (window.screen as { isExtended?: boolean } | undefined)?.isExtended === false;
/** How long the test notice stays, in ms. */
const PROBE = 8000;
export const world = { hero: (id: number) => heroById.get(id), items };
export const nameIn = (t: typeof es, x: Pick<Cell, 'kind' | 'hero'>) => { const h = x.hero ? heroById.get(x.hero)?.name : ''; return h ? `${t.names[x.kind]} ${h}` : t.names[x.kind]; };
/** The same in the voice. */
const piece = (x: Pick<Cell, 'kind' | 'hero'>) => (x.kind === 'ult' || x.kind === 'bkb' || x.kind === 'back' ? used(x.hero ?? 0, x.kind) : x.kind === 'lotus' || x.kind === 'sky' || x.kind === 'aegis' || x.kind === 'glyph' ? '' : plain(`is-${x.kind}`));
export const rowOf = (t: typeof es, list: Cell[], more: number): Pick<Row, 'list' | 'more'> => ({ more: more ? t.more(more) : '', list: list.map((cell) => ({ cell, hero: cell.hero ? heroById.get(cell.hero) : undefined, ...words(t, cell, cell.left === null ? '' : mmss(cell.left)) })) });
/** A match of nobody, to see how the row looks: two runes at 0:34, as in minute 15:26, an ultimate and a Black King Bar. Always with the word EXAMPLE. */
export function sample(o: Overlay): { list: Cell[]; more: number } {
  const id = (key: string) => [...heroById.values()].find((h) => h.key === key)?.id ?? 0, tide = id('tidehunter'), sven = id('sven');
  const m: Match = { zero: 0, held: 926, roshan: [], tormentor: [], taps: [{ id: tide, k: 'ult', at: 830 }, { id: sven, k: 'bkb', at: 860 }], lv: { [tide]: 2 } }; return cells(m, 926, o, world);
}

/** The row over the game: what its keys do in every browser, and what it draws when the program for Windows is there. */
function useRow() {
  const { t, lang, door, pos } = useStore(), w = t.ov, { match, setup, drop, move, level, away, last, holds, follow } = useMatch(), { keys, setKeys, lost, hand, why, found } = useScan(), /** Until they choose, what shows goes by the position they play. */ o = useMemo(() => forPos(keys.over ?? START, pos), [keys.over, pos]);
  useEffect(() => { follow({ show: o.show, till: o.till }); }, [follow, o.show, o.till]);
  const [on, setOn] = useState<string | null>(null), [hid, setHid] = useState(false), [moving, setMoving] = useState(false), [game, setGame] = useState<Game | null>(null), [note, setNote] = useState<{ text: string; at: number } | null>(null), /** The test notice over the game: when it was asked for. */ [probe, setProbe] = useState(0);
  useEffect(() => { if (!on) return; const id = setTimeout(() => setOn(null), CHOSEN); return () => clearTimeout(id); }, [on, note]);
  useEffect(() => { if (!match) setOn(null); }, [match]);
  const done = useCallback((text: string, said: string[]) => { say(text); setNote({ text, at: Date.now() }); if (setup.voice && said.some(Boolean)) speak(text, lang, said.filter(Boolean)); }, [setup.voice, lang]);

  const act = (a: Hand) => {
    if (a === 'hide') { setHid(!hid); done(hid ? w.shown : w.hidden, [plain(hid ? 'shown' : 'hidden')]); return; }
    if (!match) { say(t.pn.first); return; } const list = cells(match, clockOf(match, Date.now()), o, world).list;
    if (a === 'pick') { const next = following(list, on), x = list.find((y) => y.id === next); setOn(next); done(x ? w.picked(nameIn(w, x)) : w.none, [x ? piece(x) : plain('none')]); return; }
    const own = list.find((x) => x.id === on), of = (m: Mark | null) => (!m ? '' : m.k === 'tap' ? nameIn(w, { kind: m.tap.k, hero: m.tap.id }) : w.names[m.k]), said = (m: Mark) => piece(m.k === 'tap' ? { kind: m.tap.k, hero: m.tap.id } : { kind: m.k });
    // The Aegis chosen: the same key says who has it, one hero of the bar after another.
    if (a === 'level' && own?.kind === 'aegis') { const ids = found?.ids.filter(Boolean) ?? [], id = ids[ids.indexOf(own.hero ?? 0) + 1]; if (id) holds(id); else if (own.hero) holds(own.hero); done(id ? w.held1(heroById.get(id)?.name ?? '') : w.held0, []); return; }
    if (a === 'level') {
      const id = own?.kind === 'ult' ? own.hero! : on ? 0 : (marksOf(match).find((m) => m.k === 'tap' && m.tap.k === 'ult') as (Mark & { k: 'tap' }) | undefined)?.tap.id ?? 0, h = heroById.get(id); if (!h) { done(w.noUlt, [plain('no-ult')]); return; }
      if (levels(h) < 2) { done(w.oneLevel, [plain('one-level')]); return; } const n = ((match.lv?.[id] ?? 0) + 1) % 4; level(id, n); done(w.lv(nameIn(w, { kind: 'ult', hero: id }), n), [used(id, 'ult'), plain(`level-${n as 0 | 1 | 2 | 3}`)]); return;
    }
    // Nothing marked behind it: a rune, or the first Tormentor. They go by the clock, so they can be put away but not corrected.
    const m = on ? markBehind(match, on) : lastMark(match);
    if (a === 'drop') { if (m) { drop(m); done(w.dropped(of(m)), [plain('removed'), said(m)]); } else if (own) { away(own.kind as Off); done(w.dropped(nameIn(w, own)), [plain('removed'), piece(own)]); } else done(w.nothing, [plain('nothing')]); setOn(null); return; }
    if (!m) { done(own ? w.clock : w.nothing, [plain(own ? 'clock' : 'nothing')]); return; } move(m, a === 'less' ? -5 : 5); done((a === 'less' ? w.less : w.more5)(of(m)), [said(m), plain(a === 'less' ? 'less' : 'more')]);
  };
  const doing = useRef(act); doing.current = act; useEffect(() => { hand.current = (a) => doing.current(a); return () => { hand.current = null; }; }, [hand]);
  // The two answers of the panel that a player in front of the game wouldn't see.
  useEffect(() => { if (last && (last.text === t.tc.panel.early || last.text === t.tc.panel.noBkb)) setNote({ text: w.early, at: last.at }); }, [last, t, w]);

  // A buyback, Roshan or the Tormentor shows in its last 2 minutes: when it is marked before, the row says for a moment that the key worked.
  const were = useRef<Match | null>(null), noted = useRef(note); noted.current = note;
  useEffect(() => {
    const was = were.current; were.current = match; if (!was || !match || was === match || Date.now() - (noted.current?.at ?? 0) < 300) return;
    const x = heard(was, match, clockOf(match, Date.now()), o, world); if (x) setNote({ text: (x.on ? w.kept : w.dropped)(nameIn(w, x.cell)), at: Date.now() });
  }, [match, o, w]);

  // The row is for every account (owner, Dec 26 2026). Somebody who was in stays in while the free server wakes up. Without an account the program only says how to turn it on.
  const { me, state, plan } = useServer(), over = host?.over, inside = OVER_OPEN || ((!!me || (door === 'in' && state !== 'ok')) && mayOver(plan, Date.now())), known = inside || state !== 'wait', put = useCallback((x: Partial<Overlay>) => setKeys({ ...keys, over: { ...o, ...x } }), [keys, o, setKeys]);
  // Everything the drawing needs, always the newest: the timer below isn't started again each time something changes.
  const now = useRef({ match, o, w, on, hid, moving, game, note, lost, put, inside, known, ids: found?.ids, probe }); now.current = { match, o, w, on, hid, moving, game, note, lost, put, inside, known, ids: found?.ids, probe };
  const [pin, setPinned] = useState(!ALONE), setPin = useCallback((v: boolean) => { setPinned(v); AsyncStorage.setItem(PIN, v ? '1' : '0').catch(() => {}); }, []);
  useEffect(() => { if (host) AsyncStorage.getItem(PIN).then((v) => { if (v) setPinned(v === '1'); }).catch(() => {}); }, []); useEffect(() => { host?.pin(pin); }, [pin]);
  const again = useRef(0), place = useRef<{ x: number; y: number } | null>(null); useEffect(() => { place.current = null; }, [o.x, o.y]);
  useEffect(() => over?.watch(setGame, (p) => {
    const { game: g, o: v, put: save, w: s, match: m } = now.current; if (!g?.h) return; const u = g.h / 1080, f = v.size / 100, z = sizeOf(m && !m.hid ? rowOf(s, cells(m, clockOf(m, Date.now()), v, world).list, 0) as Row : rowOf(s, sample(v).list, 0) as Row);
    place.current = settle((p.x + p.w / 2 - g.w / 2) / u, p.y / u, z.w * f, z.h * f, g.w / u); save(place.current); again.current++;
  }), [over]);
  useEffect(() => {
    if (!over) return; let was = '', fresh = 0, still: number | null = null, sheet: HTMLCanvasElement | undefined, under: HTMLCanvasElement | undefined, had = ''; const say1 = once();
    /** The chips under the portraits, only with the program that has a window for them. */
    const bar = (l: ReturnType<typeof chips>, k: number, W: number, fade: number) => { const key = l.length ? JSON.stringify([l.map((x) => [x.i, x.list.map((y) => [y.id, y.left, y.tone])]), k, W, fade, fresh]) : ''; if (key === had || !host?.bar) return; had = key; if (!l.length) { host.bar(null); return; } const x = drawChips(l, (y) => (y.left === null ? '' : mmss(y.left)), (id) => heroById.get(id), k, fade, () => { fresh++; }, under); under = x.sheet; host.bar({ png: under.toDataURL('image/png').slice(22), x: Math.round(W / 2 + x.at * k), y: Math.round(CHIP.y * k) }); };
    const turn = () => {
      const { match: m, o: v, w: s, on: sel, hid: h, moving: mv, game: g, note: n, lost: l, inside: mine, known: sure } = now.current, none = () => { bar([], 1, 0, 1); if (was) { was = ''; over.paint(null); } };
      // Put away or closed, the game has no size: there is nowhere to draw.
      if (!g?.h || !v.on || (h && !mv)) { none(); return; } const real = m && Date.now() - m.zero >= -120_000;
      // Words that aren't a countdown, each for a few seconds and once: that the row is ready, or that it is off because nobody is in.
      const greet = g.on && Date.now() - now.current.probe < PROBE ? s.works.probe : !sure || !g.on || mv ? '' : !mine ? (say1(real ? 'sign match' : 'sign', SIGN, 200, g.front) ? s.ready.sign : '') : !real && say1('hello', HELLO, 200, g.front) ? s.ready.hello : '';
      if (greet) { const row: Row = { list: [], more: '', note: greet, on: null }, u = g.h / 1080, f = v.size / 100, z = sizeOf(row), p = settle(place.current?.x ?? v.x, place.current?.y ?? v.y, z.w * f, z.h * f, g.w / u), key = JSON.stringify([greet, g.w, g.h, v.size, p]); if (key !== was) { was = key; sheet = draw(row, u * f, () => {}, sheet); over.paint({ png: sheet.toDataURL('image/png').slice(22), x: Math.round(g.w / 2 + p.x * u - sheet.width / 2), y: Math.round(p.y * u) }); } return; }
      if (!mine) { none(); return; }
      // The clock is lost: the numbers stop where they were the last time it was read, and the row says why. Nothing is counted from memory.
      const at = !m ? 0 : l ? (still ??= l.sec) : clockOf(m, Date.now()); if (!l) still = null;
      const example = !real && mv, got = real ? cells(m, at, v, world) : example ? sample(v) : { list: [], more: 0 }, low = host?.bar && real && now.current.ids ? chips(m, at, v, world, now.current.ids) : [], list = notIn(got.list, low), more = got.more; if (!example && (!real || (l?.off && Date.now() - l.at > GONE))) { none(); return; }
      const flash = n && Date.now() - n.at < SAID ? n.text : '', line = l && real ? s.lost : flash || (m?.held !== null && real ? s.held : example ? s.sample : ''); bar(low, g.h / 1080, g.w, (v.fade ?? 100) / 100); if (!list.length && !line && !mv) { if (was) { was = ''; over.paint(null); } return; }
      const row: Row = { ...rowOf(s, list, more), note: line, alarm: !!l && real === true, on: sel, fade: (v.fade ?? 100) / 100, dim: real === true && (!!l || m.held !== null), ...(mv ? { grab: s.drag } : {}) }, u = g.h / 1080, f = v.size / 100, z = sizeOf(row), p = settle(place.current?.x ?? v.x, place.current?.y ?? v.y, z.w * f, z.h * f, g.w / u);
      const key = JSON.stringify([row.list.map((x) => [x.cell.id, x.cell.tone, x.time, x.label]), row.more, row.note, row.on, row.dim, row.fade, mv, g.w, g.h, v.size, p, fresh, again.current]); if (key === was) return; was = key;
      sheet = draw(row, u * f, () => { fresh++; }, sheet); over.paint({ png: sheet.toDataURL('image/png').slice(22), x: Math.round(g.w / 2 + p.x * u - sheet.width / 2), y: Math.round(p.y * u) });
    };
    const id = setInterval(turn, 200); return () => { clearInterval(id); over.paint(null); host?.bar?.(null); };
  }, [over]);
  useEffect(() => { over?.move(moving); }, [over, moving]);
  const what = !over || !known ? undefined : need({ inside, on: o.on, hid, game: !!game?.on, black: why === 'black', match: !!match && !lost?.off }), full = !!game?.full, unhide = useCallback(() => setHid(false), []);
  return useMemo(() => ({ o, put, moving, setMoving, /** Puts a test notice over the game, with its voice. */ test: () => { setProbe(Date.now()); if (setup.voice) speak(t.gr.testSay, lang, [plain('test')]); }, /** What is missing for the row to be seen. null: nothing. undefined: this isn't the program, or it isn't known yet. */ what, full, unhide, pin, setPin, /** The game's window, and whether everything over it was put away: for the live tips. */ game, hid }), [o, put, moving, what, full, unhide, pin, setPin, game, hid, setup.voice, lang, t]);
}
const Context = createContext<ReturnType<typeof useRow> | null>(null);
export const OverProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useRow()}>{children}</Context.Provider>;
export const useOver = () => useContext(Context)!;
