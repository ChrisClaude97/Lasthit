import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { OVER_OPEN } from '../config';
import { useServer } from '../creators/api';
import { lastMark, levels, markBehind, marksOf, type Mark } from '../panel/live';
import { host } from '../scan/eye';
import type { Hand } from '../scan/keys';
import { useScan } from '../scan/scan';
import { heroById, items, useStore } from '../store';
import { mmss, useMatch } from '../timer';
import { clockOf, type Match } from '../timings';
import { say } from '../toast';
import { speak } from '../voice';
import { cells, following, settle, START, type Cell, type Overlay, type Rune } from './cells';
import { draw, sizeOf, type Row } from './draw';
import { words, type es } from './text';

/** How long a square stays chosen, and how long the row says what a key did, in ms. */
const CHOSEN = 9000, SAID = 2600;
/** The clock on the screen was lost this long ago (ms) and the portraits too: the match is over, so the row goes away. */
const GONE = 20_000;
export const world = { hero: (id: number) => heroById.get(id), items };
export const nameIn = (t: typeof es, x: Pick<Cell, 'kind' | 'hero'>) => { const h = x.hero ? heroById.get(x.hero)?.name : ''; return h ? `${t.names[x.kind]} ${h}` : t.names[x.kind]; };
export const rowOf = (t: typeof es, list: Cell[], more: number): Pick<Row, 'list' | 'more'> => ({ more: more ? t.more(more) : '', list: list.map((cell) => ({ cell, hero: cell.hero ? heroById.get(cell.hero) : undefined, ...words(t, cell, cell.left === null ? '' : mmss(cell.left)) })) });
/** A match of nobody, to see how the row looks: two runes at 0:34, as in minute 15:26, an ultimate and a Black King Bar. Always with the word EXAMPLE. */
export function sample(o: Overlay): { list: Cell[]; more: number } {
  const id = (key: string) => [...heroById.values()].find((h) => h.key === key)?.id ?? 0, tide = id('tidehunter'), sven = id('sven');
  const m: Match = { zero: 0, held: 926, roshan: [], tormentor: [], taps: [{ id: tide, k: 'ult', at: 830 }, { id: sven, k: 'bkb', at: 860 }], lv: { [tide]: 2 } }; return cells(m, 926, o, world);
}

/** The row over the game: what its keys do in every browser, and what it draws when the program for Windows is there. */
function useRow() {
  const { t, lang } = useStore(), w = t.ov, { match, setup, drop, move, level, away, last } = useMatch(), { keys, setKeys, lost, hand } = useScan(), o = keys.over ?? START;
  const [on, setOn] = useState<string | null>(null), [hid, setHid] = useState(false), [moving, setMoving] = useState(false), [game, setGame] = useState<{ w: number; h: number; on: boolean } | null>(null), [note, setNote] = useState<{ text: string; at: number } | null>(null);
  useEffect(() => { if (!on) return; const id = setTimeout(() => setOn(null), CHOSEN); return () => clearTimeout(id); }, [on, note]);
  useEffect(() => { if (!match) setOn(null); }, [match]);
  const done = useCallback((text: string) => { say(text); setNote({ text, at: Date.now() }); if (setup.voice) speak(text, lang); }, [setup.voice, lang]);

  const act = (a: Hand) => {
    if (a === 'hide') { setHid(!hid); done(hid ? w.shown : w.hidden); return; }
    if (!match) { say(t.pn.first); return; } const list = cells(match, clockOf(match, Date.now()), o, world).list;
    if (a === 'pick') { const next = following(list, on), x = list.find((y) => y.id === next); setOn(next); done(x ? w.picked(nameIn(w, x)) : w.none); return; }
    const own = list.find((x) => x.id === on), of = (m: Mark | null) => (!m ? '' : m.k === 'tap' ? nameIn(w, { kind: m.tap.k, hero: m.tap.id }) : w.names[m.k]);
    if (a === 'level') {
      const id = own?.kind === 'ult' ? own.hero! : on ? 0 : (marksOf(match).find((m) => m.k === 'tap' && m.tap.k === 'ult') as (Mark & { k: 'tap' }) | undefined)?.tap.id ?? 0, h = heroById.get(id); if (!h) { done(w.noUlt); return; }
      if (levels(h) < 2) { done(w.oneLevel); return; } const n = ((match.lv?.[id] ?? 0) + 1) % 4; level(id, n); done(w.lv(nameIn(w, { kind: 'ult', hero: id }), n)); return;
    }
    // Nothing marked behind it: a rune, or the first Tormentor. They go by the clock, so they can be put away but not corrected.
    const m = on ? markBehind(match, on) : lastMark(match);
    if (a === 'drop') { if (m) { drop(m); done(w.dropped(of(m))); } else if (own) { away(own.kind as Rune | 'tormentor'); done(w.dropped(nameIn(w, own))); } else done(w.nothing); setOn(null); return; }
    if (!m) { done(own ? w.clock : w.nothing); return; } move(m, a === 'less' ? -5 : 5); done((a === 'less' ? w.less : w.more5)(of(m)));
  };
  const doing = useRef(act); doing.current = act; useEffect(() => { hand.current = (a) => doing.current(a); return () => { hand.current = null; }; }, [hand]);
  // The two answers of the panel that a player in front of the game wouldn't see.
  useEffect(() => { if (last && (last.text === t.tc.panel.early || last.text === t.tc.panel.noBkb)) setNote({ text: w.early, at: last.at }); }, [last, t, w]);

  const { me } = useServer(), over = OVER_OPEN || me?.owner ? host?.over : undefined, put = useCallback((x: Partial<Overlay>) => setKeys({ ...keys, over: { ...o, ...x } }), [keys, o, setKeys]);
  // Everything the drawing needs, always the newest: the timer below isn't started again each time something changes.
  const now = useRef({ match, o, w, on, hid, moving, game, note, lost, put }); now.current = { match, o, w, on, hid, moving, game, note, lost, put };
  const again = useRef(0), place = useRef<{ x: number; y: number } | null>(null); useEffect(() => { place.current = null; }, [o.x, o.y]);
  useEffect(() => over?.watch(setGame, (p) => {
    const { game: g, o: v, put: save, w: s, match: m } = now.current; if (!g) return; const u = g.h / 1080, f = v.size / 100, z = sizeOf(m && !m.hid ? rowOf(s, cells(m, clockOf(m, Date.now()), v, world).list, 0) as Row : rowOf(s, sample(v).list, 0) as Row);
    place.current = settle((p.x + p.w / 2 - g.w / 2) / u, p.y / u, z.w * f, z.h * f, g.w / u); save(place.current); again.current++;
  }), [over]);
  useEffect(() => {
    if (!over) return; let was = '', fresh = 0, still: number | null = null, sheet: HTMLCanvasElement | undefined;
    const turn = () => {
      const { match: m, o: v, w: s, on: sel, hid: h, moving: mv, game: g, note: n, lost: l } = now.current, none = () => { if (was) { was = ''; over.paint(null); } };
      if (!g || !v.on || (h && !mv)) { none(); return; } const real = m && Date.now() - m.zero >= -120_000;
      // The clock is lost: the numbers stop where they were the last time it was read, and the row says why. Nothing is counted from memory.
      const at = !m ? 0 : l ? (still ??= l.sec) : clockOf(m, Date.now()); if (!l) still = null;
      const example = !real && mv, { list, more } = real ? cells(m, at, v, world) : example ? sample(v) : { list: [], more: 0 }; if (!example && (!real || (l?.off && Date.now() - l.at > GONE))) { none(); return; }
      const flash = n && Date.now() - n.at < SAID ? n.text : '', line = l && real ? s.lost : flash || (m?.held !== null && real ? s.held : example ? s.sample : ''); if (!list.length && !line && !mv) { none(); return; }
      const row: Row = { ...rowOf(s, list, more), note: line, alarm: !!l && real === true, on: sel, dim: real === true && (!!l || m.held !== null), ...(mv ? { grab: s.drag } : {}) }, u = g.h / 1080, f = v.size / 100, z = sizeOf(row), p = settle(place.current?.x ?? v.x, place.current?.y ?? v.y, z.w * f, z.h * f, g.w / u);
      const key = JSON.stringify([row.list.map((x) => [x.cell.id, x.cell.tone, x.time, x.label]), row.more, row.note, row.on, row.dim, mv, g, v.size, p, fresh, again.current]); if (key === was) return; was = key;
      sheet = draw(row, u * f, () => { fresh++; }, sheet); over.paint({ png: sheet.toDataURL('image/png').slice(22), x: Math.round(g.w / 2 + p.x * u - sheet.width / 2), y: Math.round(p.y * u) });
    };
    const id = setInterval(turn, 200); return () => { clearInterval(id); over.paint(null); };
  }, [over]);
  useEffect(() => { over?.move(moving); }, [over, moving]);
  return useMemo(() => ({ o, put, moving, setMoving }), [o, put, moving]);
}
const Context = createContext<ReturnType<typeof useRow> | null>(null);
export const OverProvider = ({ children }: { children: ReactNode }) => <Context.Provider value={useRow()}>{children}</Context.Provider>;
export const useOver = () => useContext(Context)!;
