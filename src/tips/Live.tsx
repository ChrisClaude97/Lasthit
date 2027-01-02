import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useServer } from '../creators/api';
import { useOver } from '../overlay/Over';
import { variantsOf } from '../pick';
import { standOf } from '../stand';
import { useMedal } from '../me/use';
import { usePlan } from '../coach/use';
import { costNow, host, marksFile, sheetPng, type Part } from '../scan/eye';
import type { Pic } from '../scan/see';
import { keyName, type TipHand } from '../scan/keys';
import { kitNow, useScan } from '../scan/scan';
import { rivals } from '../scan/order';
import { BAR, Grey, mineIn } from '../scan/see';
import { heroById, items, useStore } from '../store';
import { useMatch } from '../timer';
import { clockOf } from '../timings';
import { say } from '../toast';
import { offCenter, spotOf, TIP } from './card';
import { usePicks } from './Picks';
import { drawCards, sizeOfCards, type Line } from './draw';
import { nextItem } from './plays';
import { doubt, GOLD, SCORE, settle, STATS, statsIn, unsure } from './figures';
import type { Form, FormData, Stats } from './form';
import { SCROLL, scrollIn, nearly, ALIVE, bag, Colour, colourOf, goodsOf, headsIn, headsOf, hurry, itemsIn, LOW, MAP, pack, placeOf, seenOn, unsaid, watch, type Bag, type Goods, type HeadMarks, type Heads, type TipMarks } from './read';
import { useBackup } from './backup';
import { groupOf, mayTip, someTip, switchOf, TIPS, type Group, type TipSet } from './set';
import { tipText } from './text';
import { closed, foeOf, fresh, nameOf, phaseAt, sameGame, STAY, step, type Run, type Scene, type Tip } from './tips';

/** Each copy of a piece of the screen makes the game's graphics card stop for a moment, so they are few (owner, Dec 28 2026: "fps drop con el overlay"): one look every 8 seconds, in turns: their items, their numbers and, only when it is on, the minimap. What changed is looked at again right away, alone, because it takes two looks to believe it. */
const LOOK = 8000, /** With the notice about who is missing, which waits for three looks at the map. */ LOOK_MAP = 4000, AGAIN = 1500, /** On a computer where a look takes longer than this (ms), half as many. */ SLOW = 25, THINK = 1000, SAMPLE = 10_000;
/** The portraits of the bar: whoever is in grey is dead and isn't missing. */
const FACES = { from: 'middle', x: -430, y: 6, w: 860, h: 24 } as const satisfies Part;
/** What is being read, for the page where it is set up. */
export interface Reading { items: string[] | null; /** Allies recognised in the last look at the minimap. null: it wasn't readable. */ map: number | null; /** Their numbers on the screen, and how they are doing by them. */ stats: Stats | null; form: Form | null }
export type Said = Tip & { at: number };
/** The word at the start: how serious it is, or what it is about when it is neither a danger nor a chance. */
export const wordOf = (w: (typeof tipText)['es'], x: Pick<Tip, 'calm' | 'kind' | 'tone'>) => (x.calm ? w.words[x.kind] : w.tones[x.tone]);

let goods: Promise<Goods> | null = null, heads: Promise<Heads> | null = null, forms: Promise<FormData | null> | null = null;
const file = async <T,>(name: string): Promise<T> => { const x = (await marksFile(name)) as T | null; if (!x) throw new Error(`no ${name}`); return x; };
const rest = () => new Promise((r) => setTimeout(r, 0));

/** Everything the tips do. Only who has them brings this file: door.tsx. */
export function useTipsEngine() {
  const { lang, foes, me, pos, rival, snap, notes } = useStore(), { me: who, plan: sub } = useServer(), { match, seen: hold } = useMatch(), { keys, found, lost, tipHand } = useScan(), over = useOver(), w = tipText[lang], open = mayTip(who, sub), set: TipSet = keys.tips ?? TIPS, ready = open && !!host?.tips && !!host.peek, on = ready && someTip(set), map = on && !set.off.includes('map');
  const [list, setList] = useState<Said[]>([]), [read, setRead] = useState<Reading>({ items: null, map: null, stats: null, form: null }), [hid, setHid] = useState(false), [example, setExample] = useState<{ g: Group; at: number } | null>(null);
  const own = useRef<Bag>(bag()), /** The floating next item, and the one put away with the close key until it changes. */ nextRef = useRef<Tip | null>(null), shutNext = useRef(''), /** Since which second of the match the place of the scroll is empty. */ bare = useRef<number | null>(null), gone = useRef<Scene['gone']>(undefined), figs = useRef(unsure()), run = useRef<{ r: Run; t: number; foes: number[]; me?: number } | null>(null);
  const hero = me ? heroById.get(me) ?? null : null, data = useMemo(() => (on && me ? variantsOf(snap, me, 'ranked', pos || undefined) : null), [on, snap, me, pos]), going = on && !!match && match.held === null && !lost, plan = usePlan(), medal = useMedal(), at = plan?.pos ?? pos;
  /** What somebody of their medal gets for each last hit of 7k or more at minute 10. Only to know whether they are behind: what is said is always the number of 7k or more. */
  const level = useMemo(() => { const n = snap.norms?.ranked?.[at], a = medal ? n?.[medal]?.lh10?.[1] : 0, b = n?.[8]?.lh10?.[1]; return a && b ? Math.min(1, a / b) : null; }, [snap, at, medal]);
  const stand = useMemo((): Scene['stand'] => { if (!on || !hero) return null; const [a, b] = (['es', 'en'] as const).map((l) => standOf(notes, hero, l, snap.patch.id)); return a && b ? { kind: a.kind, why: [a.words.map((x) => (typeof x === 'string' ? x : x.es)).join(''), b.words.map((x) => (typeof x === 'string' ? x : x.en)).join('')] } : null; }, [on, hero, notes, snap]), [form, setForm] = useState<FormData | null>(null);
  useEffect(() => { if (!on || form) return; let live = true; (forms ??= file<FormData>('form').catch(() => { forms = null; return null; })).then((x) => { if (live) setForm(x); }); return () => { live = false; }; }, [on, form]);
  // Only with a match running, and only for a hero without numbers of its own in this role.
  const guide = useBackup(going && plan && !plan.g && !set.off.includes('mine') ? plan.hero.id : 0, at);
  const mid = useMemo(() => rivals(snap, foes).find((x) => x.n === 2)?.id, [snap, foes]);
  const now = useRef({ hero, pos, foes, rival, match, set, data, found, lost, going, hid, w, plan, level, stand, form, parts: notes.parts, mid, guide }); now.current = { hero, pos, foes, rival, match, set, data, found, lost, going, hid, w, plan, level, stand, form, parts: notes.parts, mid, guide };

  const place = { over, shut: keys.b.shut ? w.close(keyName(keys.b.shut, lang)) : '' }, spot = useRef(place); spot.current = place;
  // The person's items, and the minimap only if they turned it on. One look after another, never two at once, and none without a match running.
  useEffect(() => {
    if (!going || !me) return; let live = true, timer: ReturnType<typeof setTimeout>, by: number | null = null, blind = 0, empty = 0, looks = 0, /** Their gold, copied with their items, which are beside it: the next look at their numbers reads it. */ purse: Pic | null = null, seen = watch(), again: 'items' | 'stats' | 'map' | null = null; const turns = map ? (['items', 'map', 'stats', 'map'] as const) : (['items', 'stats'] as const);
    const once = async () => {
      const what = again ?? turns[looks++ % turns.length], due = what === 'map'; again = null;
      try {
        const g = await (goods ??= file<TipMarks>('tipmarks').then(goodsOf)), kit = await kitNow(), h = due ? await (heads ??= file<HeadMarks>('tipheads').then(headsOf)) : null; if (!live) return;
        const /** The scroll, one of every two looks at the items: once where they are is known. */ also = what === 'items' && by !== null && (looks >> 1) % 2 === 0, corner = spot.current.over.game, coins = corner?.h ? [{ from: 'left' as const, x: Math.round((corner.w * 1080) / corner.h) - GOLD.right, y: GOLD.y, w: GOLD.w, h: GOLD.h }] : [], got = what === 'items' ? await host!.peek!(also ? [LOW, ...coins, { from: 'middle', x: SCROLL.x + by!, y: SCROLL.y, w: SCROLL.w, h: SCROLL.h }] : [LOW, ...coins]) : h ? await host!.peek!([MAP, FACES]) : null; if (!live) return; const low = what === 'items' ? got?.[0] : null, [ground, faces] = h ? got ?? [] : [], { found: f } = now.current, ten = f?.ids.filter(Boolean) ?? []; if (what === 'items') purse = coins.length ? got?.[1] ?? null : null; let items: string[] | null = own.current.own;
        if (low && ten.length) {
          // The bar at the bottom also shows an enemy or an ally when they are selected: only the person's own hero counts.
          const bar = mineIn({ g: new Grey(low), s: 1, cx: -LOW.x, top: -LOW.y }, ten, kit.owners, kit.skills);
          if (bar?.id === me) {
            // Where they are is looked for once, and again only after ten seconds without recognising any.
            const p = new Colour(low); if (blind % 5 === 0 && (by === null || blind)) { by = await placeOf(p, g, rest) ?? by; if (!live) return; }
            const l = by === null ? [] : itemsIn(p, g, by); if (l.some(Boolean)) { blind = 0; own.current = pack(own.current, l); items = own.current.own; if (unsaid(own.current)) again = 'items'; const z = also && got?.[1 + coins.length] ? scrollIn(got[1 + coins.length]!) : null, m = now.current.match; if (z) { empty = 0; bare.current = null; } else if (z === false && ++empty >= 2 && m) bare.current ??= clockOf(m, Date.now()); } else { blind++; if (by === null) again = 'items'; }
          }
        }
        // Their kills, deaths, assists, last hits and gold, and the score: only what the game writes for them.
        if (what === 'stats') { const p = coins.length ? await host!.peek!(purse ? [STATS, SCORE] : [STATS, SCORE, ...coins]) : null, gold = purse ?? p?.[2]; purse = null; if (!live) return; figs.current = settle(figs.current, statsIn(p?.[0], p?.[1], gold, f && f.side !== null ? f.side === 1 : null)); if (p && doubt(figs.current)) again = 'stats'; }
        let allies: number | null = null; gone.current = undefined;
        if (h && ground && faces && f && f.side !== null && now.current.match) {
          const up = (i: number) => { const x = (i < 5 ? BAR.left + i * BAR.step : BAR.right + (i - 5) * BAR.step) + BAR.x - FACES.x; return colourOf(faces, x, 2, BAR.w, 18) >= ALIVE; }, watched = (id: number) => { const x = heroById.get(id); return !!x && (!!foeOf(x)?.gone || id === now.current.mid); }, team = (s: number) => f.ids.flatMap((id, i) => ((i < 5 ? 0 : 1) === s && id && up(i) ? [id] : [])), mine = team(f.side), them = team(1 - f.side);
          const on2 = headsIn(ground, h, [...mine, ...them.filter(watched)], nearly(seen)), z = seenOn(seen, clockOf(now.current.match, Date.now()), on2, mine, them.filter(watched)); seen = z.w; if (z.read && hurry(seen, on2, them.filter(watched))) again = 'map';
          if (z.read) { gone.current = z.gone; allies = mine.filter((id) => on2.includes(id)).length; }
        }
        // What is in their slots also moves the list of purchases on, here and on the panel.
        if (items?.length) hold(items);
        setRead((r) => { const { gold: _, ...q } = figs.current.ok, y: Reading = { items, map: map && !due ? r.map : allies, stats: Object.values(q).some((v) => v !== null) ? { ...q, gold: null } : null, form: run.current?.r.form ?? null }; return JSON.stringify(r) === JSON.stringify(y) ? r : y; });
      } catch (e) { console.warn('The items could not be read', e); goods = heads = null; await new Promise((r) => setTimeout(r, 15_000)); }
      finally { if (live) timer = setTimeout(once, again ? AGAIN : (map ? LOOK_MAP : LOOK) * ((costNow()?.ms ?? 0) > SLOW ? 2 : 1)); }
    };
    once(); return () => { live = false; clearTimeout(timer); gone.current = undefined; };
  }, [going, map, me]);

  // Which tip is out. It stops with the clock: paused, or with the clock out of sight, nothing new is said.
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => {
      const x = now.current; if (!x.going || !x.match || !x.hero || !x.foes.length) return; const s = clockOf(x.match, Date.now()), was = run.current;
      if (!was || !sameGame(was, { t: s, foes: x.foes, me: x.hero.id })) { run.current = { r: fresh(), t: s, foes: x.foes, me: x.hero.id }; own.current = bag(); bare.current = null; figs.current = unsure(); setList([]); }
      const r = run.current!, scene: Scene = { me: x.hero, pos: x.plan?.pos ?? x.pos, foes: x.foes.map((f) => heroById.get(f)).filter((f) => !!f), rival: x.rival, items: own.current.own, taps: x.match.taps ?? [], levels: x.match.lv, gone: gone.current, data: x.data, goods: items, parts: x.parts, off: x.set.off, stats: figs.current.ok, level: x.level, plan: x.plan, form: x.form, match: x.match, stand: x.stand, mid: x.mid, guide: x.guide, ...(bare.current !== null && s >= bare.current ? { tp: s - bare.current } : {}) };
      const next = step(r.r, scene, s); if (next.now && next.now.at !== r.r.now?.at) { const y = next.now; setList((l) => [...l, y]); } run.current = { r: next, t: s, foes: x.foes, me: x.hero.id }; nextRef.current = x.set.off.includes('next') && x.set.off.includes('mine') ? null : nextItem({ t: s, me: x.hero, pos: scene.pos, foes: scene.foes, rival: x.rival, goods: items, parts: x.parts, name: (k) => nameOf(k, items), items: own.current.own, stats: figs.current.ok, form: next.form, since: s - next.since, level: x.level, swing: { us: 0, them: 0 }, died: false, data: x.form, plan: x.plan, live: x.match, stand: x.stand, guide: x.guide });
    }, THINK);
    return () => clearInterval(id);
  }, [on]);

  const picks = usePicks(example?.g === 'picks' ? example.at : 0), choose = picks.act, act = useCallback((a: TipHand) => {
    // While heroes are being chosen the same keys are for that card.
    if (choose(a) || a === 'side') return; const { w: s } = now.current; if (a === 'quiet') { setHid((v) => { say(v ? s.shown : s.hidden); return !v; }); return; }
    if (!run.current?.r.now) { const nx = nextRef.current; if (nx && shutNext.current !== nx.id) { shutNext.current = nx.id; say(s.shut); } else say(s.nothing); return; } run.current = { ...run.current, r: closed(run.current.r) }; say(s.shut);
  }, [choose]);
  useEffect(() => { if (!open) return; tipHand.current = act; return () => { tipHand.current = null; }; }, [open, act, tipHand]);

  // Over the game, right above the minimap, drawn only when the line changes. It goes away by itself in seconds of the clock on the wall too: with the game paused it would stay.
  useEffect(() => {
    const paint = host?.tips; if (!ready || !paint) return; let was = '', came = 0, sheet: HTMLCanvasElement | undefined, old = { at: NaN, since: 0 };
    const turn = () => {
      const { over: o, shut } = spot.current, { w: s, hid: h, going: go, match: m, lost: l } = now.current, g = o.game, one = on ? run.current?.r.now : null, trial = example && example.g !== 'picks' && Date.now() - example.at < SAMPLE ? example.g : null, test = !!trial, none = () => { if (was) { was = ''; paint(null); } }; if (one && one.at !== old.at) old = { at: one.at, since: Date.now() }; const tip = one && Date.now() - old.since < STAY * 1000 ? one : null;
      const nx = on && go && nextRef.current && shutNext.current !== nextRef.current.id && !(tip?.kind === 'item' && tip.item === nextRef.current.item) ? nextRef.current : null;
      if (!g?.h || !(test || ((tip || nx) && !h && !o.hid && m && !l && (go || m.held !== null)))) { none(); return; }
      const i = lang === 'es' ? 0 : 1, line: Line | null = test ? { tone: 'yellow', word: s.example, text: s.sample, hint: shut } : tip ? { tone: tip.tone, ...(tip.calm ? { calm: true as const } : {}), word: tip.start ? (lang === 'es' ? 'COMPRA INICIAL' : 'STARTING BUY') : wordOf(s, tip), text: tip.line[i], ...(tip.start ? { start: { ...tip.start, labels: (lang === 'es' ? ['Mejor opción', 'Opcional', 'Sube'] : ['Best option', 'Optional', 'Take']) as [string, string, string] } } : {}), ...(tip.item ? { item: tip.item } : {}), ...(tip.foe ? { hero: heroById.get(tip.foe) } : {}), ...(tip.kind === 'item' && tip.item && tip.due ? { buy: { name: nameOf(tip.item, items), due: s.due(Math.max(1, Math.round(tip.due / 60))) } } : {}), ...(tip.zone ? { zone: tip.zone } : {}), tag: s.phases[phaseAt(tip.at)], hint: shut } : null;
      const { set: y } = now.current, card = trial ?? (tip ? groupOf(switchOf(tip)) : 'build'), look = y.look?.[card]; if (line) line.fade = (look?.fade ?? 100) / 100;
      const buyLine: Line | null = !test && nx?.item ? { tone: nx.tone, calm: true, word: s.words.item, text: nx.line[i], item: nx.item, ...(nx.foe ? { hero: heroById.get(nx.foe) } : {}), buy: { name: nameOf(nx.item, items), due: nx.due ? s.due(Math.max(1, Math.round(nx.due / 60))) : '' }, tag: s.phases[phaseAt(Math.max(0, m ? clockOf(m, Date.now()) : 0))], hint: shut, fade: ((y.look?.build?.fade ?? look?.fade) ?? 100) / 100 } : null;
      const lines = [line, buyLine].filter((x): x is Line => !!x); if (!lines.length) { none(); return; }
      const key = JSON.stringify([lines.map((x) => [x.text, x.tone, x.item, x.buy, x.zone, x.start]), shut, card, look, y.right, g.w, g.h, came]); if (key === was) return; was = key;
      const tall = sizeOfCards(lines).h, z = spotOf(g.w, g.h, tall, card, y); sheet = drawCards(lines, z.k, () => { came++; }, sheet); paint({ png: sheetPng(sheet), x: tip?.kind === 'map' ? offCenter(z.x, Math.ceil(TIP.w * z.k), g.w, y.right) : z.x, y: z.y });
    };
    const id = setInterval(turn, 200); return () => { clearInterval(id); paint(null); };
  }, [ready, on, example, lang]);

  return useMemo(() => ({ open, ready, on, map, set, list, read, hid, going, w, test: (g: Group) => setExample({ g, at: Date.now() }) }), [open, ready, on, map, set, list, read, hid, going, w]);
}
/** Keeps them going on every page, and hands them to the page where they are set up. It shows nothing itself. */
export function Engine({ give }: { give: (x: Live) => void }) { const x = useTipsEngine(); useEffect(() => give(x), [x, give]); return null; }
export type Live = ReturnType<typeof useTipsEngine>;
