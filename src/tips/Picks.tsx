import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useServer } from '../creators/api';
import { bansNow, medalOf, pickNow, type Now } from '../draft/now';
import { useMedal, useOwn } from '../me/use';
import { useOver } from '../overlay/Over';
import { host } from '../scan/eye';
import { keyName, type TipHand } from '../scan/keys';
import { HALVES, held, hold, picksIn } from '../scan/picks';
import { kitNow, useScan } from '../scan/scan';
import { heroById, useStore } from '../store';
import * as tenText from '../tenText';
import { num, pct } from '../ui-text';
import { spotOf } from './card';
import { drawPick, tallOf, type Words } from './pickDraw';
import { mayTip, somePick, TIPS } from './set';
import { tipText } from './text';

/** One look every 3 seconds while heroes are being chosen, and every 6 while nothing is there to read. Never in a match. */
const LOOK = 3000, IDLE = 6000, /** Without seeing the screen for so many looks, it is over. */ GONE = 3;
let stats: Promise<Record<string, unknown>[] | null> | null = null;
/** OpenDota's public count by medal of the last 7 days. Asked for once, only when heroes are being chosen. */
const medals = () => (stats ??= fetch('https://api.opendota.com/api/heroStats').then((r) => (r.ok ? (r.json() as Promise<Record<string, unknown>[]>) : null)).catch(() => null).then((x) => { if (!x) stats = null; return x; }));

/** `demo`: when they asked to see an example. It is a real suggestion with nobody chosen yet, and it goes away after ten seconds.
 * Suggestions while heroes are being chosen: the ones already taken are read from the bar at the top, which everybody in the match sees. */
export function usePicks(demo = 0): { act: (a: TipHand) => boolean } {
  const { lang, snap, pos, fav, t } = useStore(), { me, plan } = useServer(), own = useOwn(), medal = useMedal(), { state, keys } = useScan(), over = useOver(), set = keys.tips ?? TIPS, w = tipText[lang].pick, can = mayTip(me, plan) && !!host?.tips && !!host.peek, on = can && somePick(set) && state !== 'on', [trial, setTrial] = useState(false);
  useEffect(() => { if (!demo) return; setTrial(true); const id = setTimeout(() => setTrial(false), 10_000); return () => { clearTimeout(id); setTrial(false); }; }, [demo]);
  const [ids, setIds] = useState<number[] | null>(null), [side, setSide] = useState<0 | 1>(0), [hid, setHid] = useState(false), [rows, setRows] = useState<Record<string, unknown>[] | null>(null), game = useRef(over.game); game.current = over.game;
  useEffect(() => {
    if (!on) { setIds(null); return; } let live = true, timer: ReturnType<typeof setTimeout>, h = held(), away = 0;
    const once = async () => {
      let seen = false; try { if (game.current?.on) { const k = await kitNow(), p = await host!.peek!(HALVES), l = p ? picksIn(p, k.set) : null; if (!live) return; if (l) { seen = true; away = 0; h = hold(h, l); const now = h.ids; setIds((x) => (x && x.join() === now.join() ? x : [...now])); } } }
      catch (e) { console.warn('The picks could not be read', e); }
      if (!seen && ++away >= GONE && h.seen) { h = held(); setIds(null); setHid(false); } if (live) timer = setTimeout(once, seen || h.seen ? LOOK : IDLE);
    };
    once(); return () => { live = false; clearTimeout(timer); };
  }, [on]);
  const there = !!ids; useEffect(() => { if (there || trial) medals().then(setRows); }, [there, trial]);
  const x = useMemo((): Now | null => {
    if (!ids && !trial) return null; const off = (k: 'pick' | 'ban') => set.off.includes(k), ban = (!ids || !ids.some(Boolean)) && !off('ban') ? bansNow(snap, { pos, own, fav }) : [], none: Now = { list: [], avoid: [], danger: null };
    if (!ids) return { ...(off('pick') ? none : { ...pickNow(snap, heroById, { foes: [], mates: [], pos, own, fav, medal: medalOf(rows ?? [], medal) }) }), ...(ban.length ? { ban } : {}) }; if (off('pick')) return ban.length ? { ...none, ban } : null; const team = (s: number) => ids.slice(s * 5, s * 5 + 5).filter(Boolean), mates = team(side), foes = team(1 - side), now = pickNow(snap, heroById, { foes, mates, pos, own, fav, medal: medalOf(rows ?? [], medal) }); return { ...now, ...(mates.length >= 5 ? { list: [], avoid: [] } : {}), ...(ban.length ? { ban } : {}) };
  }, [ids, trial, set.off, side, snap, pos, own, fav, rows, medal]);
  const words = useMemo((): Words => {
    const N = (id: number) => heroById.get(id)?.name ?? '', P = (v: number) => pct(v, lang), n = (v: number) => num(v, lang), m = medal ? tenText[lang].medals[medal] : '', full = !!ids && ids.slice(side * 5, side * 5 + 5).every(Boolean), d = x?.danger;
    return { title: trial && !ids ? w.sample : set.off.includes('pick') ? w.banTitle : w.title(pos ? t.posName[pos] : ''), ban: w.ban, bans: (z) => w.bans(N(z.id), z.beats ? N(z.beats) : '', P(z.wr), n(z.n)), side: w.side(side, keys.b.side ? keyName(keys.b.side, lang) : ''), hint: keys.b.quiet ? w.hide(keyName(keys.b.quiet, lang)) : '', tags: w.tags, yours: w.tags.mine, avoid: w.avoid, bad: (z) => w.bad(N(z.by), P(1 - z.wr), n(z.n)), none: full ? w.full : w.none, note: w.note(m),
      danger: d ? (d.prey ? w.prey(N(d.id), N(d.prey.id), P(d.prey.wr), n(d.prey.n)) : d.by === 'team' ? w.danger(N(d.id), P(d.wr), n(d.n)) : w.strong(N(d.id), P(d.wr), n(d.n))) : null,
      why: (c) => { const a = c.vs && c.al ? w.both(N(c.vs.id), P(c.vs.wr), N(c.al.id), P(c.al.wr)) : c.vs ? w.vs(N(c.vs.id), P(c.vs.wr), n(c.vs.n)) : c.al ? w.al(N(c.al.id), P(c.al.wr), n(c.al.n)) : c.high ? w.high(P(c.high.wr), n(c.high.n)) : w.few, me1 = c.own ? w.own(c.own.won, c.own.n) : ''; return [a, [me1, c.medal ? w.medal(m, P(c.medal[1] / c.medal[0]), n(c.medal[0])) : c.high && (c.vs || c.al) ? w.high(P(c.high.wr), n(c.high.n)) : me1 ? '' : w.noMedal].filter(Boolean).join('  ')]; } };
  }, [w, t, lang, pos, side, keys.b, medal, x, ids, trial, set.off]);
  const now = useRef({ x, words, hid, set, over }); now.current = { x, words, hid, set, over };
  useEffect(() => {
    const paint = host?.tips; if (!(on || trial) || !paint) return; let was = '', came = 0, sheet: HTMLCanvasElement | undefined;
    const id = setInterval(() => {
      const { x: l, words: s, hid: h, set: y, over: o } = now.current, g = o.game; if (!l || h || o.hid || !g?.h) { if (was) { was = ''; paint(null); } return; }
      const look = y.look?.picks, z = spotOf(g.w, g.h, tallOf(l), 'picks', y), key = JSON.stringify([l, s.title, s.side, s.note, g.w, g.h, look, came]); if (key === was) return; was = key;
      sheet = drawPick(l, s, (i) => heroById.get(i), z.k, (look?.fade ?? 100) / 100, () => { came++; }, sheet); paint({ png: sheet.toDataURL('image/png').slice(22), x: z.x, y: z.y });
    }, 250); return () => { clearInterval(id); paint(null); };
  }, [on, trial]);
  return { act: useCallback((a: TipHand) => { if (!now.current.x) return false; if (a === 'side') setSide((s) => (s ? 0 : 1)); else setHid((v) => !v); return true; }, []) };
}
