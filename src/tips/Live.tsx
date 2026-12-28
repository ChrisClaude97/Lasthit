import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useServer } from '../creators/api';
import { lift } from '../build';
import { sizeOf, type Row } from '../overlay/draw';
import { useOver } from '../overlay/Over';
import { variantsOf } from '../pick';
import { coach } from '../coach/coach';
import { nextBuys } from '../coach/shop';
import { usePlan } from '../coach/use';
import { host, marksFile, type Part } from '../scan/eye';
import { keyName, type TipHand } from '../scan/keys';
import { kitNow, useScan } from '../scan/scan';
import { BAR, Grey, mineIn } from '../scan/see';
import { heroById, items, useStore } from '../store';
import { mmss, useMatch } from '../timer';
import { num } from '../ui-text';
import { clockOf } from '../timings';
import { say } from '../toast';
import { drawTip, sizeOfTip, type Line } from './draw';
import { ALIVE, bag, Colour, colourOf, goodsOf, headsIn, headsOf, itemsIn, LOW, MAP, pack, placeOf, seenOn, watch, type Bag, type Goods, type HeadMarks, type Heads, type TipMarks } from './read';
import { mayTip, TIPS, type TipSet } from './set';
import { placeIn } from './gap';
import { drawShelf, type Slot } from './shelf';
import { tipText } from './text';
import { closed, foeOf, fresh, nameOf, sameGame, step, type Run, type Scene, type Tip } from './tips';

/** One look at the items every 2 seconds, and the lines are thought about once a second: more often costs and says nothing new. The minimap is looked at in one of every two: it is what costs the game most. */
const LOOK = 2000, THINK = 1000, SAMPLE = 10_000;
/** The portraits of the bar: whoever is in grey is dead and isn't missing. */
const FACES = { from: 'middle', x: -430, y: 6, w: 860, h: 24 } as const satisfies Part;
/** What is being read, for the page where it is set up. */
export interface Reading { items: string[] | null; /** Allies recognised in the last look at the minimap. null: it wasn't readable. */ map: number | null }
export type Said = Tip & { at: number };

let goods: Promise<Goods> | null = null, heads: Promise<Heads> | null = null;
const file = async <T,>(name: string): Promise<T> => { const x = (await marksFile(name)) as T | null; if (!x) throw new Error(`no ${name}`); return x; };
const rest = () => new Promise((r) => setTimeout(r, 0));

/** Everything the tips do. Only who has them brings this file: door.tsx. */
export function useTipsEngine() {
  const { lang, foes, me, pos, rival, snap } = useStore(), { me: who } = useServer(), { match, seen: hold } = useMatch(), { keys, found, lost, tipHand } = useScan(), over = useOver(), w = tipText[lang], open = mayTip(who), set: TipSet = keys.tips ?? TIPS, ready = open && !!host?.tips && !!host.peek, on = ready && set.on, map = on && !set.off.includes('map');
  const [list, setList] = useState<Said[]>([]), [read, setRead] = useState<Reading>({ items: null, map: null }), [hid, setHid] = useState(false), [example, setExample] = useState(0);
  const own = useRef<Bag>(bag()), gone = useRef<Scene['gone']>(undefined), run = useRef<{ r: Run; t: number; foes: number[]; me?: number } | null>(null);
  const hero = me ? heroById.get(me) ?? null : null, data = useMemo(() => (on && me ? variantsOf(snap, me, 'ranked', pos || undefined) : null), [on, snap, me, pos]), going = on && !!match && match.held === null && !lost, plan = usePlan();
  const now = useRef({ hero, pos, foes, rival, match, set, data, found, lost, going, hid, w, plan }); now.current = { hero, pos, foes, rival, match, set, data, found, lost, going, hid, w, plan };

  // The person's items, and the minimap only if they turned it on. One look after another, never two at once, and none without a match running.
  useEffect(() => {
    if (!going || !me) return; let live = true, timer: ReturnType<typeof setTimeout>, by: number | null = null, blind = 0, looks = 0, seen = watch();
    const once = async () => {
      const due = map && looks++ % 2 === 0;
      try {
        const g = await (goods ??= file<TipMarks>('tipmarks').then(goodsOf)), kit = await kitNow(), h = due ? await (heads ??= file<HeadMarks>('tipheads').then(headsOf)) : null; if (!live) return;
        const got = await host!.peek!(h ? [LOW, MAP, FACES] : [LOW]); if (!live) return; const [low, ground, faces] = got ?? [], { found: f } = now.current, ten = f?.ids.filter(Boolean) ?? []; let items: string[] | null = own.current.own;
        if (low && ten.length) {
          // The bar at the bottom also shows an enemy or an ally when they are selected: only the person's own hero counts.
          const bar = mineIn({ g: new Grey(low), s: 1, cx: -LOW.x, top: -LOW.y }, ten, kit.owners, kit.skills);
          if (bar?.id === me) {
            // Where they are is looked for once, and again only after ten seconds without recognising any.
            const p = new Colour(low); if (blind % 5 === 0 && (by === null || blind)) { by = await placeOf(p, g, rest) ?? by; if (!live) return; }
            const l = by === null ? [] : itemsIn(p, g, by); if (l.some(Boolean)) { blind = 0; own.current = pack(own.current, l); items = own.current.own; } else blind++;
          }
        }
        let allies: number | null = null; gone.current = undefined;
        if (h && ground && faces && f && f.side !== null && now.current.match) {
          const up = (i: number) => { const x = (i < 5 ? BAR.left + i * BAR.step : BAR.right + (i - 5) * BAR.step) + BAR.x - FACES.x; return colourOf(faces, x, 2, BAR.w, 18) >= ALIVE; }, team = (s: number) => f.ids.flatMap((id, i) => ((i < 5 ? 0 : 1) === s && id && up(i) ? [id] : [])), mine = team(f.side), them = team(1 - f.side);
          const on2 = headsIn(ground, h, [...mine, ...them.filter((id) => { const x = heroById.get(id); return x && foeOf(x)?.gone; })]), z = seenOn(seen, clockOf(now.current.match, Date.now()), on2, mine, them.filter((id) => { const x = heroById.get(id); return !!x && !!foeOf(x)?.gone; })); seen = z.w;
          if (z.read) { gone.current = z.gone; allies = mine.filter((id) => on2.includes(id)).length; }
        }
        // What is in their slots also moves the list of purchases on, here and on the panel.
        if (items?.length) hold(items);
        setRead((r) => { const y = { items, map: map && !due ? r.map : allies }; return JSON.stringify(r) === JSON.stringify(y) ? r : y; });
      } catch (e) { console.warn('The items could not be read', e); goods = heads = null; await new Promise((r) => setTimeout(r, 15_000)); }
      finally { if (live) timer = setTimeout(once, LOOK); }
    };
    once(); return () => { live = false; clearTimeout(timer); gone.current = undefined; };
  }, [going, map, me]);

  // Which tip is out. It stops with the clock: paused, or with the clock out of sight, nothing new is said.
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => {
      const x = now.current; if (!x.going || !x.match || !x.hero || !x.foes.length) return; const s = clockOf(x.match, Date.now()), was = run.current;
      if (!was || !sameGame(was, { t: s, foes: x.foes, me: x.hero.id })) { run.current = { r: fresh(), t: s, foes: x.foes, me: x.hero.id }; own.current = bag(); setList([]); }
      const r = run.current!, scene: Scene = { me: x.hero, pos: x.pos, foes: x.foes.map((f) => heroById.get(f)).filter((f) => !!f), rival: x.rival, items: own.current.own, taps: x.match.taps ?? [], levels: x.match.lv, gone: gone.current, data: x.data, goods: items, off: x.set.off, coach: x.plan && !x.set.off.includes('coach') ? coach(x.plan, { match: x.match, got: x.match.got ?? [], knows: !!x.match.got?.length }, s, (k) => nameOf(k, items)).flatMap((y): Tip[] => (y.quiet ? [] : [{ id: `coach:${y.id}`, kind: 'coach', tone: 'green', foe: y.foe ?? 0, item: y.item, line: y.line, why: y.why }])) : [] };
      const next = step(r.r, scene, s); if (next.now && next.now.at !== r.r.now?.at) { const y = next.now; setList((l) => [...l, y]); } run.current = { r: next, t: s, foes: x.foes, me: x.hero.id };
    }, THINK);
    return () => clearInterval(id);
  }, [on]);

  const act = useCallback((a: TipHand) => {
    const { w: s } = now.current; if (a === 'quiet') { setHid((v) => { say(v ? s.shown : s.hidden); return !v; }); return; }
    if (!run.current?.r.now) { say(s.nothing); return; } run.current = { ...run.current, r: closed(run.current.r) }; say(s.shut);
  }, []);
  useEffect(() => { if (!open) return; tipHand.current = act; return () => { tipHand.current = null; }; }, [open, act, tipHand]);

  // Over the game, drawn only when the line changes.
  const place = { over, shut: keys.b.shut ? w.close(keyName(keys.b.shut, lang)) : '' }, spot = useRef(place); spot.current = place;
  useEffect(() => {
    const paint = host?.tips; if (!on || !paint) return; let was = '', came = 0, sheet: HTMLCanvasElement | undefined;
    const turn = () => {
      const { over: o, shut } = spot.current, { w: s, hid: h, going: go, match: m, lost: l } = now.current, g = o.game, tip = run.current?.r.now, test = Date.now() - example < SAMPLE, none = () => { if (was) { was = ''; paint(null); } };
      if (!g?.h || !(test || (tip && !h && !o.hid && m && !l && (go || m.held !== null)))) { none(); return; }
      const i = lang === 'es' ? 0 : 1, line: Line = test ? { tone: 'yellow', word: s.example, text: s.sample, hint: shut } : { tone: tip!.tone, ...(tip!.kind === 'coach' ? { coach: true as const, item: tip!.item } : {}), word: tip!.kind === 'coach' ? s.now : s.tones[tip!.tone], text: tip!.line[i], hero: heroById.get(tip!.foe), hint: shut };
      // Under the row of timers while it is in its usual place, and right under the bar of the game when it isn't there.
      const u = g.h / 1080, near = o.o.on && Math.abs(o.o.x) < 560 && o.o.y < 240, y = near ? o.o.y + (sizeOf({ list: [], more: '', note: '', on: null } as Row).h * o.o.size) / 100 + 4 : 100, z = sizeOfTip(line), key = JSON.stringify([line.text, line.tone, line.hint, g.w, g.h, y, came]); if (key === was) return; was = key;
      const k = u * Math.min(1, (g.w / u - 40) / z.w); sheet = drawTip(line, k, () => { came++; }, sheet); paint({ png: sheet.toDataURL('image/png').slice(22), x: Math.round(g.w / 2 - sheet.width / 2), y: Math.round(y * u) });
    };
    const id = setInterval(turn, 200); return () => { clearInterval(id); paint(null); };
  }, [on, example, lang]);

  // The next purchases beside the gold: a still picture, sent again only when one of them changes.
  useEffect(() => {
    const paint = host?.shop; if (!on || !paint) return; let was = '', came = 0, sheet: HTMLCanvasElement | undefined;
    const turn = () => {
      const { over: o } = spot.current, { hid: h, going: go, match: m, lost: l, plan: p, set: y } = now.current, g = o.game, test = Date.now() - example < SAMPLE, none = () => { if (was) { was = ''; paint(null); } };
      if (!g?.h || !p?.g || !(test || (!h && !o.hid && m && !l && (go || m.held !== null)))) { none(); return; }
      const list: Slot[] = nextBuys(p.g, items, m?.got ?? [], m ? clockOf(m, Date.now()) : 0, !!m?.got?.length, 3, p.late).map(({ x, cost }) => { const foe = x.proofs.find((q) => typeof q.foe === 'number' && lift(q) > 0)?.foe; return { k: x.k, cost: num(cost, lang), at: mmss(x.at), foe: typeof foe === 'number' ? heroById.get(foe) : undefined }; });
      const z = placeIn(g.w, g.h, y.shop ?? 'right', list.length); if (!z) { none(); return; }
      const key = JSON.stringify([list.map((q) => [q.k, q.cost, q.at, q.foe?.id]), g.w, g.h, y.shop, came]); if (key === was) return; was = key;
      sheet = drawShelf(list, z, () => { came++; }, sheet); paint({ png: sheet.toDataURL('image/png').slice(22), x: z.x, y: z.y });
    };
    const id = setInterval(turn, 1000); turn(); return () => { clearInterval(id); paint(null); };
  }, [on, example, lang]);

  return useMemo(() => ({ open, ready, on, map, set, list, read, hid, going, w, test: () => setExample(Date.now()) }), [open, ready, on, map, set, list, read, hid, going, w]);
}
/** Keeps them going on every page, and hands them to the page where they are set up. It shows nothing itself. */
export function Engine({ give }: { give: (x: Live) => void }) { const x = useTipsEngine(); useEffect(() => give(x), [x, give]); return null; }
export type Live = ReturnType<typeof useTipsEngine>;
