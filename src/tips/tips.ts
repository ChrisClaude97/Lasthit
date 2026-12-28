/**
 * Which tip comes out, and when. Pure: the same match gives the same tips, so a whole one can be played in a test.
 * It only knows what the player sees: the heroes of the bar, the clock, the player's own items, what the player marked and, if asked to, who the minimap shows.
 */
import { BUYBACK, bigOf, bought, span, tapOf, type Tap } from '../panel/live';
import { power } from '../pick';
import type { Ability, Hero, Item, Variants } from '../types';
import { FOES, ITEMS, LINES, MINE, OWN, type Foe, type Own, type Phase, type Say, type Threat, type Tone, type Way } from './base';
import type { Kind } from './set';

/** Seconds: between two new tips, the least between two of any kind (what the player has just done, a rival who is missing), how long one stays, and the same rival missing again. */
export const APART = 180, QUICK = 30, STAY = 20, AGAIN = 180;
/** Only what matters: a skill of less weight than this is never said by itself, nor an item that answers one (owner, Dec 28 2026). */
export const HEAVY = 8;
/** What to do now is only said when nothing has come out for this long: it never takes the place of a tip about an enemy. */
export const CALM = 180;
/** At the start of the match: the worst one of the five. */
export const FIRST = 1;
/** Games a purchase needs before it is said, how long before its usual minute it is said, what it has to cost, how clear the difference has to be (in units of chance) and how many in a match. */
export const GAMES = 30, AHEAD = 480, COST = 2000, CLEAR = 2, BUYS = 2;
const mmss = (v: number) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
export const phaseAt = (t: number): Phase => (t < 600 ? 'lane' : t < 1500 ? 'mid' : 'late');

export interface Tip { id: string; kind: Kind; tone: Tone; /** The rival it is about. */ foe: number; skill?: string; item?: string; own?: string; line: Say; why: Say }
/** What is known of the match right now. */
export interface Scene {
  me: Hero | null; pos: number; foes: Hero[]; /** Those in the player's lane. */ rival?: number[];
  /** null: the items can't be read. */ items: string[] | null; taps: Tap[]; levels?: Record<number, number>;
  /** Rivals who are alive and haven't been on the minimap for so many seconds, only while the minimap is really being read. */ gone?: { id: number; secs: number }[];
  /** What the guide's matches say about buying. */ data?: Variants | null; goods: Record<string, Item>; /** What to do now, the most useful first, already as lines. */ coach?: Tip[]; /** Kinds that are off. */ off?: Kind[];
}
interface Wait extends Tip { p: number; until: number }
export interface Run { /** When each tip came out. */ said: Record<string, number>; wait: Wait[]; now: (Tip & { at: number }) | null; last: number; had: string[] | null; phase: Phase | null; begun: boolean; taps: number; lost: Record<number, number> }
export const fresh = (): Run => ({ said: {}, wait: [], now: null, last: -Infinity, had: null, phase: null, begun: false, taps: -1, lost: {} });

const BY = new Map(FOES.map((f) => [f.k, f])), nice = (n: number) => String(Math.round(n * 100) / 100), top = (l?: (number | string)[]) => (l?.length ? nice(Number(l[l.length - 1])) : '');
export const foeOf = (h: Hero): Foe | undefined => BY.get(h.key);
const skill = (h: Hero, code: string) => [...h.ab, ...(h.more ?? [])].find((a) => a.code === code);
/** The ultimate, when it is something to press. */
const last = (h: Hero) => { const a = h.ab.find((x) => x.key === 'R'); return a && a.t !== 'passive' ? a : undefined; };
export const nameOf = (k: string, goods: Record<string, Item>) => (k === 'black_king_bar' ? 'BKB' : goods[k]?.en ?? k);
interface Fill { foe: Hero; t?: Threat; item?: string; own?: Ability; me: Hero | null; goods: Record<string, Item> }
function fill(x: Say, f: Fill): Say {
  const a = f.t && skill(f.foe, f.t.s), go = (s: string, i: 0 | 1): string => s.replace(/\{(\w+)\}/g, (_, k: string) => {
    switch (k) { case 'F': return f.foe.name; case 'S': return a?.en ?? ''; case 'I': return f.item ? nameOf(f.item, f.goods) : ''; case 'O': return f.own?.en ?? ''; case 'R': return (f.me && last(f.me)?.en) ?? ''; case 's': return top(a?.ctl?.s); case 'r': return top(a?.rng); case 'left': return f.t?.left ? go(f.t.left[i], i) : ''; default: return ''; }
  });
  return [go(x[0], 0), go(x[1], 1)];
}
/** Whether it says something to this player. */
function mine(t: Threat, s: Scene): boolean {
  const h = s.me; if (!t.only) return true; if (!h) return false;
  if (t.only === 'mana') return h.attr === 'int'; if (t.only === 'near') return h.melee; if (t.only === 'ult') return !!last(h);
  return s.pos >= 1 && s.pos <= 3;
}
const fits = (t: Threat, ph: Phase) => !t.in || t.in.includes(ph);
const weigh = (t: Threat, h: Hero, s: Scene, ph: Phase) => t.w * 10 + (ph === 'lane' && s.rival?.includes(h.id) ? 8 : 0);

/** The player's own skill that answers it, if there is one. */
export function ownFor(me: Hero | null, t: Threat, a: Ability): { o: Ability; how: Own } | null {
  if (!me) return null; const list = me.ab, of = (how: Own) => list.find((o) => MINE[o.code] === how);
  const pick = (how: Own, ok: boolean) => { const o = ok ? of(how) : undefined; return o ? { o, how } : null; };
  const cut = t.cut ? list.find((o) => o.t !== 'passive' && o.ctl && ['stun', 'hex'].includes(o.ctl.e) && !o.ctl.wall) : undefined;
  return pick('stop', !!a.aim && !!t.left) ?? pick('free', !!t.by?.dispel) ?? pick('shield', a.bkb === false && !!t.by?.bkb && !!t.left) ?? pick('fade', !!t.dodge && !!t.left) ?? (cut ? { o: cut, how: 'cut' as const } : null);
}
/** The line about one skill of a rival: with what the hero has against it, or how to play around it. */
function skillTip(h: Hero, t: Threat, s: Scene): Tip {
  const a = skill(h, t.s)!, own = ownFor(s.me, t, a), f: Fill = { foe: h, t, me: s.me, goods: s.goods, own: own?.o }, x = own && OWN[own.how], line = own?.how === 'cut' && Array.isArray(t.cut) ? t.cut : x?.line;
  return { id: `${t.s}:${x ? 'own' : 'play'}`, kind: t.kind ?? 'power', tone: t.tone, foe: h.id, skill: t.s, ...(own ? { own: own.o.code } : {}), line: fill(line ?? t.play, f), why: fill(x ? x.why : t.why, f) };
}
/** Everything worth saying in this stretch, the most dangerous first. */
export function dangers(s: Scene, ph: Phase): { h: Hero; t: Threat; w: number }[] {
  return s.foes.flatMap((h) => (foeOf(h)?.list ?? []).filter((t) => fits(t, ph) && mine(t, s) && skill(h, t.s)).map((t) => ({ h, t, w: weigh(t, h, s, ph) }))).sort((x, y) => y.w - x.w);
}
/** What a new item of the player's is for in this match: the worst skill it answers. */
export function forItem(k: string, s: Scene): (Tip & { w: number }) | null {
  const ways = (Object.keys(ITEMS) as Way[]).filter((w) => ITEMS[w].includes(k)); if (!ways.length) return null;
  const all = s.foes.flatMap((h) => (foeOf(h)?.list ?? []).flatMap((t) => ways.flatMap((way) => { const own = t.by?.[way]; return own && skill(h, t.s) && (way !== 'hits' || mine({ ...t, only: 'hits' }, s)) && !(t.only === 'mana' && !mine(t, s)) ? [{ h, t, way, own }] : []; }))).sort((x, y) => y.t.w - x.t.w), x = all[0]; if (!x) return null;
  const f: Fill = { foe: x.h, t: x.t, item: k, me: s.me, goods: s.goods }; return { id: `${x.t.s}:${x.way}`, kind: 'item', tone: x.t.tone, foe: x.h.id, skill: x.t.s, item: k, w: x.t.w, line: fill(x.own === true ? LINES[x.way].line : x.own, f), why: fill(LINES[x.way].why, f) };
}
/** Whoever has a Black King Bar hears once what it doesn't stop. */
export function through(s: Scene): (Tip & { w: number; /** The line about the skill itself already says it. */ told: boolean }) | null {
  const x = s.foes.flatMap((h) => (foeOf(h)?.list ?? []).filter((t) => t.through && skill(h, t.s)).map((t) => ({ h, t }))).sort((a, b) => b.t.w - a.t.w)[0]; if (!x) return null;
  const f: Fill = { foe: x.h, t: x.t, item: 'black_king_bar', me: s.me, goods: s.goods }; return { id: `${x.t.s}:through`, w: x.t.w, told: /BKB/.test(x.t.play[0]), kind: 'item', tone: 'red', foe: x.h.id, skill: x.t.s, item: 'black_king_bar', line: fill(x.t.through!, f), why: fill(x.t.why, f) };
}
const share = (k: number, n: number) => Math.round((100 * k) / n);
/** An item players of 7k or more and pros buy more against one of these rivals, with its games. Without enough of them, nothing. */
export function toBuy(s: Scene, t: number, ok: (id: string) => boolean = () => false): Tip | null {
  const x = bought(s.data ?? null, s.foes.map((h) => h.id), s.goods).find((y) => y.w[1] >= GAMES && y.at - t <= AHEAD && t - y.at <= 120 && power(y.w) >= CLEAR && s.goods[y.k].c >= COST && !s.items?.includes(y.k) && !ok(`buy:${y.k}`)); if (!x) return null;
  const h = s.foes.find((y) => y.id === x.w[0])!, [, n, k, u] = x.w, it = nameOf(x.k, s.goods), a = share(k, n), b = Math.round(100 * u);
  const ways = (Object.keys(ITEMS) as Way[]).filter((w) => ITEMS[w].includes(x.k)), t1 = foeOf(h)?.list.filter((y) => ways.some((w) => y.by?.[w])).sort((y, z) => z.w - y.w)[0], sk = t1 && skill(h, t1.s)?.en;
  return { id: `buy:${x.k}`, kind: 'buy', tone: 'green', foe: h.id, item: x.k, line: [`Contra ${h.name} sube ${it}: ${a} % de compras, lo normal es ${b} %`, `Against ${h.name}, ${it} goes up: ${a}% buy it, normally ${b}%`], why: [`${sk ? `Responde a ${sk}. ` : ''}${k} de ${n} partidas de tu héroe contra ${h.name}, de 7k o más y pro. Lo normal es el ${b} %. Suele salir hacia el minuto ${Math.round(x.at / 60)}.`, `${sk ? `It answers ${sk}. ` : ''}${k} of ${n} matches of your hero against ${h.name}, 7k or more and pro. The usual is ${b}%. It normally arrives around minute ${Math.round(x.at / 60)}.`] };
}
/** What the player has just marked, said as the chance it is. */
export function used(tap: Tap, s: Scene): Tip | null {
  const h = s.foes.find((x) => x.id === tap.id); if (!h) return null; const sp = span(h, tap.k, s.goods, s.levels?.[h.id] ?? 0); if (!sp) return null; const till = mmss(tap.at + sp[0]);
  if (tap.k === 'back') return { id: `${h.key}:back`, kind: 'time', tone: 'green', foe: h.id, line: [`${h.name} no puede recomprar hasta ${till}: mátalo ahora`, `${h.name} can't buy back until ${till}: kill them now`], why: [`Tú marcaste su recompra. Tarda ${BUYBACK / 60} minutos en volver.`, `You marked their buyback. It takes ${BUYBACK / 60} minutes to come back.`] };
  if (tap.k === 'bkb') return { id: `${h.key}:bkb`, kind: 'time', tone: 'green', foe: h.id, item: 'black_king_bar', line: [`${h.name} gastó su BKB: hasta ${till} le entran los aturdimientos`, `${h.name} used their BKB: stuns work on them until ${till}`], why: [`Tú la marcaste. Su BKB tarda ${sp[0]} s en volver.`, `You marked it. Their BKB takes ${sp[0]} s to come back.`] };
  const big = bigOf(h), t = foeOf(h)?.list.find((x) => x.s === big?.code); if (!big || !t || t.w < 7) return null;
  return { id: `${big.code}:used`, kind: 'time', tone: 'green', foe: h.id, skill: big.code, line: [`${h.name} gastó ${big.en}: pelea antes de ${till}`, `${h.name} used ${big.en}: fight before ${till}`], why: [`Tú lo marcaste. Lo más pronto que vuelve es ${sp[0]} s después${sp[0] === sp[1] ? '' : `, si ya está al máximo; si no, hasta ${sp[1]} s`}.`, `You marked it. The soonest it can be back is ${sp[0]} s later${sp[0] === sp[1] ? '' : `, if it is at its last level; if not, up to ${sp[1]} s`}.`] };
}
function missing(id: number, secs: number, s: Scene): Tip | null {
  const h = s.foes.find((x) => x.id === id), f = h && foeOf(h); if (!h || !f?.gone) return null; const x: Fill = { foe: h, me: s.me, goods: s.goods }, w = fill(f.goneWhy!, x);
  return { id: `${h.key}:gone`, kind: 'map', tone: 'red', foe: h.id, line: fill(f.gone, x), why: [`No se ve en tu minimapa desde hace ${Math.round(secs)} s. ${w[0]}`, `Not on your minimap for ${Math.round(secs)} s. ${w[1]}`] };
}

/** How long a rival has to be missing before it is said, in seconds. */
export const MISSING = 12;
/** One moment of the match. `t`: the clock of the game, in seconds: while it is paused nothing new comes out and what is there can be read. */
export function step(r0: Run, s: Scene, t: number): Run {
  const r: Run = { ...r0, wait: [...r0.wait], said: { ...r0.said }, lost: { ...r0.lost } }, ph = phaseAt(t), on = (k: Kind) => !s.off?.includes(k);
  // The clock was corrected backwards: what came out later than now came out now.
  if (r.last > t) r.last = t; if (r.now && (t - r.now.at >= STAY || t < r.now.at - 5)) r.now = null;
  const known = (id: string) => r.said[id] !== undefined || r.wait.some((x) => x.id === id), add = (x: Tip | null, p: number, stay: number) => { if (x && on(x.kind) && !known(x.id)) r.wait.push({ ...x, p, until: t + stay }); };
  /** The most dangerous things nobody has said yet, one for each rival. */
  const worst = (n: number, p: number, stay: number, ok: (x: Threat) => boolean = () => true) => { const who = new Set<number>(); let left = n; for (const { h, t: x, w } of dangers(s, ph)) { if (!left) break; const tip = skillTip(h, x, s); if (who.has(h.id) || !ok(x) || !on(tip.kind) || known(tip.id)) continue; who.add(h.id); left--; add(tip, p + w / 1000, stay); } };

  const heavy = (x: Threat) => x.w >= HEAVY && x.kind !== 'fight';
  // A portrait nobody knows must not keep the others quiet.
  if (!r.begun && s.me && s.foes.length >= (t < 60 ? 5 : 1)) { r.begun = true; r.phase = ph; worst(FIRST, 30, 240, heavy); }
  if (r.begun) {
    // An item that wasn't there before. What there was at the first look isn't new.
    if (s.items) { const had = r.had; if (had) { const more = s.items.filter((k) => !had.includes(k)); for (const k of more) { const x = forItem(k, s), but = k === 'black_king_bar' ? through(s) : null; /* One line for one purchase, and not again when the line about that skill already said that it goes through a BKB. */ if (x && x.w >= HEAVY) add(x, 50, 150); else if (but && but.w >= HEAVY && !(but.told && r.said[`${but.skill}:play`] !== undefined)) add(but, 20, 150); } if (more.length) r.had = [...had, ...more]; } else r.had = [...s.items]; }
    const count = s.taps.reduce((a, x) => Math.max(a, x.at), -1); if (count > r.taps) { for (const x of s.taps) if (x.at > r.taps && x.at > t - 20 && tapOf(s.taps, x.id, x.k) === x) add(used(x, s), 40, 45); r.taps = count; } else if (count < r.taps) r.taps = count;
    if (ph !== r.phase) { const later = r.phase !== null && t > 0; r.phase = ph; if (later) { worst(1, 25, 240, heavy); worst(1, 24, 300, (x) => x.kind === 'fight'); } }
    if (Object.keys(r.said).filter((x) => x.startsWith('buy:')).length + r.wait.filter((x) => x.kind === 'buy').length < BUYS) add(toBuy(s, t, known), 22, 240);
    if (t - r.last >= CALM && !r.wait.some((x) => x.until > t && on(x.kind))) add(s.coach?.find((x) => r.said[x.id] === undefined) ?? null, 10, 5);
    // It only gets ready when it can come out, so that it isn't lost behind another one.
    for (const g of s.gone ?? []) if (g.secs >= MISSING && t - r.last >= QUICK && r.lost[g.id] === undefined) { const x = missing(g.id, g.secs, s); if (x && on('map') && t - (r.said[x.id] ?? -Infinity) >= AGAIN) { r.wait.push({ ...x, p: 90 + (100 - g.id) / 1e4, until: t + 10 }); r.lost[g.id] = t; } }
    // Seen again: the next time they go missing counts anew.
    for (const id of Object.keys(r.lost).map(Number)) if (s.gone && !s.gone.some((g) => g.id === id)) delete r.lost[id];
  }
  // Who is missing is only said while a look at the map says so: whoever is back on it is neither waiting nor on the screen.
  const back = (x: Tip) => x.kind === 'map' && !!s.gone && !s.gone.some((g) => g.id === x.foe); if (r.now && back(r.now)) r.now = null;
  r.wait = r.wait.filter((x) => x.until > t && on(x.kind) && !back(x)).sort((x, y) => y.p - x.p);
  const next = r.wait.find((x) => x.kind !== 'map' || s.gone); if (next && t - r.last >= (['item', 'time', 'map'].includes(next.kind) ? QUICK : APART)) { const { p: _, until: __, ...tip } = next; r.wait = r.wait.filter((x) => x !== next); r.now = { ...tip, at: t }; r.last = t; r.said[tip.id] = t; }
  return r;
}
/** Whether what is on the screen is still the match of before: a clock that starts again or other rivals are another one. One portrait that was read late or corrected isn't. */
export const sameGame = (a: { t: number; foes: number[]; me?: number }, b: { t: number; foes: number[]; me?: number }) => b.t > a.t - 120 && a.me === b.me && b.foes.filter((x) => a.foes.includes(x)).length >= Math.min(a.foes.length, b.foes.length) - 1;
/** Put away by the player: the next one still waits its turn. */
export const closed = (r: Run): Run => (r.now ? { ...r, now: null } : r);
