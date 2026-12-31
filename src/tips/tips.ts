/**
 * Which tip comes out, and when. Pure: the same match gives the same tips, so a whole one can be played in a test.
 * It only knows what the player sees: the heroes of the bar, the clock, the player's own items, what the player marked and, if asked to, who the minimap shows.
 */
import { BUYBACK, bigOf, bought, span, tapOf, type Tap } from '../panel/live';
import { has } from '../coach/shop';
import { power } from '../pick';
import type { Ability, Hero, Item, Variants } from '../types';
import { FOES, ITEMS, LINES, MINE, OWN, type Foe, type Own, type Phase, type Say, type Threat, type Tone, type Way } from './base';
import { EARLY, formOf, NONE, type Form, type FormData, type Stats } from './form';
import { keeps } from './needs';
import { plays, type Cand, type Parts, type Tip } from './plays';
import { quality } from './quality';
import type { Backup } from './backup';
import { switchOf, type Kind, type Switch } from './set';
import type { Live, Plan } from '../coach/coach';
import type { Kind as Stand } from '../stand';

/** Seconds: the least between two of any kind, how long one stays, and the same rival missing again. */
export const QUICK = 30, STAY = 8, AGAIN = 180;
/** 3 to 5 every 10 minutes (owner, Dec 28 2026: "Ni 1.6 por partida ni spam de 14"): never more than this in a stretch this long, and how long it waits after one when nothing has just happened. Whoever is doing badly hears a little more. */
export const MOST = 5, STRETCH = 600, PACE: Record<Form, number> = { badly: 150, well: 165, even: 185 };
/** For so long they have to go on doing like this before it counts, and for so long without their numbers in sight nothing is said about it. */
export const HOLD = 15, BLIND = 60;
/** The score of this long ago is what the one of now is compared with: a fight that has just ended. */
export const FIGHT = 30;
/** Less of the same: what is taken off a line for each one of its kind in the last ten minutes, and when the last one was of that kind too. What fits how they are doing goes first. */
const SAME = 9, TWICE = 7, FITS = 7;
/** Games a purchase needs before it is said, how long before its usual minute it is said, what it has to cost, how clear the difference has to be (in units of chance) and how many in a match. */
export const GAMES = 30, AHEAD = 480, COST = 2000, /** Cheap ones that are bought because of a rival: what they answer is plain. */ CHEAP = ['quelling_blade', 'ghost', 'gem', 'urn_of_shadows'], CLEAR = 2, BUYS = 4;
const mmss = (v: number) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
export const phaseAt = (t: number): Phase => (t < 600 ? 'lane' : t < 1500 ? 'mid' : 'late');

export type { Tip } from './plays';
/** What is known of the match right now. */
export interface Scene {
  me: Hero | null; pos: number; foes: Hero[]; /** Those in the player's lane. */ rival?: number[];
  /** null: the items can't be read. */ items: string[] | null; taps: Tap[]; levels?: Record<number, number>;
  /** Rivals who are alive and haven't been on the minimap for so many seconds, only while the minimap is really being read. */ gone?: { id: number; secs: number }[];
  /** What the guide's matches say about buying. */ data?: Variants | null; goods: Record<string, Item>; /** The small pieces, with their price. */ parts?: Parts; /** The player's own numbers and the score. Without them nothing is said about how they are doing. */ stats?: Stats | null; /** Last hits their medal gets for each one of 7k or more. */ level?: number | null;
  /** What players of 7k or more and pros do with this hero in this position (src/coach), and what they do when they are behind or ahead (pipeline/form.ts). */ plan?: Plan | null; form?: FormData | null; match?: Live['match'] | null; stand?: { kind: Stand; why: Say } | null; /** The enemy who plays mid. */ mid?: number; /** Seconds the place of the teleport scroll has been empty. */ tp?: number; /** A guide somebody wrote, for when the numbers are too few. */ guide?: Backup | null; /** What is off. */ off?: Switch[];
}
interface Wait extends Cand { until: number }
export interface Run {
  /** When each tip came out. */ said: Record<string, number>; /** The ones of the last ten minutes. */ out: { t: number; kind: Kind }[]; wait: Wait[]; now: (Tip & { at: number }) | null; last: number; had: string[] | null; begun: boolean; taps: number; lost: Record<number, number>;
  /** The score and their deaths in the last half a minute, second by second. */ trail: { t: number; us: number | null; them: number | null; d: number | null }[]; /** How they are doing, since when, and what the last look said. */ form: Form | null; since: number; look: { f: Form; t: number } | null; sure: number;
}
export const fresh = (): Run => ({ said: {}, out: [], wait: [], now: null, last: -Infinity, had: null, begun: false, taps: -1, lost: {}, trail: [], form: null, since: 0, look: null, sure: -Infinity });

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
  return { id: `${t.s}:${x ? 'own' : 'play'}`, kind: t.kind === 'fight' ? 'move' : 'skill', tone: t.tone, foe: h.id, skill: t.s, ...(own ? { own: own.o.code } : {}), line: fill(line ?? t.play, f), why: fill(x ? x.why : t.why, f) };
}
/** Everything worth saying in this stretch, the most dangerous first. */
export function dangers(s: Scene, ph: Phase): { h: Hero; t: Threat; w: number }[] {
  return s.foes.flatMap((h) => (foeOf(h)?.list ?? []).filter((t) => fits(t, ph) && mine(t, s) && skill(h, t.s)).map((t) => ({ h, t, w: weigh(t, h, s, ph) }))).sort((x, y) => y.w - x.w);
}
/** What a new item of the player's is for in this match: the worst skill it answers. */
export function forItem(k: string, s: Scene): (Tip & { w: number }) | null {
  const ways = (Object.keys(ITEMS) as Way[]).filter((w) => ITEMS[w].includes(k)); if (!ways.length) return null;
  const all = s.foes.flatMap((h) => (foeOf(h)?.list ?? []).flatMap((t) => ways.flatMap((way) => { const own = t.by?.[way]; return own && skill(h, t.s) && (way !== 'hits' || mine({ ...t, only: 'hits' }, s)) && !(t.only === 'mana' && !mine(t, s)) ? [{ h, t, way, own }] : []; }))).sort((x, y) => y.t.w - x.t.w), x = all[0]; if (!x) return null;
  const f: Fill = { foe: x.h, t: x.t, item: k, me: s.me, goods: s.goods }; return { id: `${x.t.s}:${x.way}`, kind: 'skill', tone: x.t.tone, foe: x.h.id, skill: x.t.s, item: k, w: x.t.w, line: fill(x.own === true ? LINES[x.way].line : x.own, f), why: fill(LINES[x.way].why, f) };
}
/** Whoever has a Black King Bar hears once what it doesn't stop. */
export function through(s: Scene): (Tip & { w: number; /** The line about the skill itself already says it. */ told: boolean }) | null {
  const x = s.foes.flatMap((h) => (foeOf(h)?.list ?? []).filter((t) => t.through && skill(h, t.s)).map((t) => ({ h, t }))).sort((a, b) => b.t.w - a.t.w)[0]; if (!x) return null;
  const f: Fill = { foe: x.h, t: x.t, item: 'black_king_bar', me: s.me, goods: s.goods }; return { id: `${x.t.s}:through`, w: x.t.w, told: /BKB/.test(x.t.play[0]), kind: 'skill', tone: 'red', foe: x.h.id, skill: x.t.s, item: 'black_king_bar', line: fill(x.t.through!, f), why: fill(x.t.why, f) };
}
const share = (k: number, n: number) => Math.round((100 * k) / n);
/** An item players of 7k or more and pros buy more against one of these rivals, with its games. Without enough of them, nothing. */
export function toBuy(s: Scene, t: number, ok: (id: string) => boolean = () => false): Tip | null {
  const x = bought(s.data ?? null, s.foes.map((h) => h.id), s.goods).find((y) => y.w[1] >= GAMES && y.at - t <= AHEAD && t - y.at <= 120 && power(y.w) >= CLEAR && (s.goods[y.k].c >= COST || CHEAP.includes(y.k)) && !has(s.items ?? [], y.k, s.goods) && !ok(`buy:${y.k}`)); if (!x) return null;
  const h = s.foes.find((y) => y.id === x.w[0])!, [, n, k, u] = x.w, it = nameOf(x.k, s.goods), a = share(k, n), b = Math.round(100 * u);
  const ways = (Object.keys(ITEMS) as Way[]).filter((w) => ITEMS[w].includes(x.k)), t1 = foeOf(h)?.list.filter((y) => ways.some((w) => y.by?.[w])).sort((y, z) => z.w - y.w)[0], sk = t1 && skill(h, t1.s)?.en;
  return { id: `buy:${x.k}`, kind: 'item', of: 'versus', tone: 'green', calm: true, foe: h.id, item: x.k, due: x.at, line: [`Contra ${h.name} compra ${it}${sk ? `: responde a ${sk}` : ''}, antes de la próxima pelea`, `Against ${h.name}, buy ${it}${sk ? `: it answers ${sk}` : ''}, before the next fight`], why: [`${sk ? `Responde a ${sk}. ` : ''}Lo compra el ${a} %. ${k} de ${n} partidas de tu héroe contra ${h.name}, de 7k o más y pro. Lo normal es el ${b} %. Suele salir hacia el minuto ${Math.round(x.at / 60)}.`, `${sk ? `It answers ${sk}. ` : ''}${a}% buy it. ${k} of ${n} matches of your hero against ${h.name}, 7k or more and pro. The usual is ${b}%. It normally arrives around minute ${Math.round(x.at / 60)}.`] };
}
/** What the player has just marked, said as the chance it is. */
export function used(tap: Tap, s: Scene): Tip | null {
  const h = s.foes.find((x) => x.id === tap.id); if (!h) return null; const sp = span(h, tap.k, s.goods, s.levels?.[h.id] ?? 0); if (!sp) return null; const till = mmss(tap.at + sp[0]);
  if (tap.k === 'back') return { id: `${h.key}:back`, kind: 'skill', tone: 'green', foe: h.id, line: [`${h.name} no puede recomprar hasta ${till}: mátalo ahora`, `${h.name} can't buy back until ${till}: kill them now`], why: [`Tú marcaste su recompra. Tarda ${BUYBACK / 60} minutos en volver.`, `You marked their buyback. It takes ${BUYBACK / 60} minutes to come back.`] };
  if (tap.k === 'bkb') return { id: `${h.key}:bkb`, kind: 'skill', tone: 'green', foe: h.id, item: 'black_king_bar', line: [`${h.name} gastó su BKB: hasta ${till} le entran los aturdimientos`, `${h.name} used their BKB: stuns work on them until ${till}`], why: [`Tú la marcaste. Su BKB tarda ${sp[0]} s en volver.`, `You marked it. Their BKB takes ${sp[0]} s to come back.`] };
  const big = bigOf(h), t = foeOf(h)?.list.find((x) => x.s === big?.code); if (!big || !t || t.w < 7) return null;
  return { id: `${big.code}:used`, kind: 'skill', tone: 'green', foe: h.id, skill: big.code, line: [`${h.name} gastó ${big.en}: pelea antes de ${till}`, `${h.name} used ${big.en}: fight before ${till}`], why: [`Tú lo marcaste. Lo más pronto que vuelve es ${sp[0]} s después${sp[0] === sp[1] ? '' : `, si ya está al máximo; si no, hasta ${sp[1]} s`}.`, `You marked it. The soonest it can be back is ${sp[0]} s later${sp[0] === sp[1] ? '' : `, if it is at its last level; if not, up to ${sp[1]} s`}.`] };
}
/** CUIDADO (owner, Dec 31 2026): rival hero, the short action of `gone`, and the river crossings marked on the little map — where a missing rival comes from, never a claim of where they are. Only from `gone`, which needs repeated safe readings of the minimap, and that reading is off until turned on (set.ts). */
function missing(id: number, secs: number, s: Scene): Tip | null {
  const h = s.foes.find((x) => x.id === id), f = h && foeOf(h); if (!h || !f?.gone) return null; const x: Fill = { foe: h, me: s.me, goods: s.goods }, w = fill(f.goneWhy!, x);
  return { id: `${h.key}:gone`, kind: 'map', tone: 'yellow', zone: 'river', foe: h.id, line: fill(f.gone, x), why: [`No se ve en tu minimapa desde hace ${Math.round(secs)} s. ${w[0]}`, `Not on your minimap for ${Math.round(secs)} s. ${w[1]}`] };
}

/** The rune in the river that comes out next to this second, if there is one: every 2 minutes, power runes from 6:00. */
export const runeAt = (t: number): number | null => { const at = Math.round(t / 120) * 120; return at >= 120 && at <= 1200 && at - t <= 20 && t - at <= 40 ? at : null; };
/** The rival of the middle isn't on the map just when a rune comes out: they may have it and come to another lane (owner, Dec 28 2026). Never said as a fact. */
function midGone(id: number, secs: number, s: Scene, t: number): Tip | null {
  const h = s.foes.find((x) => x.id === id), at = runeAt(t); if (!h || at === null || s.pos === 2) return null;
  return { id: `${h.key}:rune`, kind: 'map', tone: 'yellow', foe: h.id, zone: 'power', line: [`${h.name} no está en medio y puede tener la runa del ${mmss(at)}: farmea cerca de tu torre`, `${h.name} isn't mid and may have the ${mmss(at)} rune: farm near your tower`], why: [`No se ve en tu minimapa desde hace ${Math.round(secs)} s. Dónde está no se sabe.`, `Not on your minimap for ${Math.round(secs)} s. Nobody knows where they are.`] };
}

/** How long a rival has to be missing before it is said, in seconds. */
export const MISSING = 12;
const FORMS: Partial<Record<Kind, Form>> = { recover: 'badly', close: 'well' };
/** One moment of the match. `t`: the clock of the game, in seconds: while it is paused nothing new comes out and what is there can be read. */
export function step(r0: Run, s: Scene, t: number): Run {
  const r: Run = { ...r0, wait: [...r0.wait], said: { ...r0.said }, lost: { ...r0.lost } }, ph = phaseAt(t), on = (x: Pick<Tip, 'kind' | 'of'>) => !s.off?.includes(switchOf(x)), x0 = s.stats ?? NONE;
  // The clock was corrected backwards: what came out later than now came out now.
  if (r.last > t) { r.last = t; r.out = r.out.map((x) => (x.t > t ? { ...x, t } : x)); r.trail = []; } if (r.now && (t - r.now.at >= STAY || t < r.now.at - 5)) r.now = null;
  r.out = r.out.filter((x) => t - x.t < STRETCH);
  // How they are doing, out of the numbers on their screen. One odd look changes nothing.
  const f = formOf({ stats: x0, pos: s.pos, data: s.form ?? null, hits: s.plan?.hits?.at ?? null, level: s.level ?? null }, t);
  if (f) { r.sure = t; if (f === r.form) r.look = null; else if (r.look?.f !== f) r.look = { f, t }; else if (t - r.look.t >= HOLD) { r.form = f; r.since = t; r.look = null; } } else if (t - r.sure > BLIND || t < EARLY) { r.form = null; r.look = null; }
  const old = r.trail.filter((x) => t - x.t <= FIGHT), low = (k: 'us' | 'them') => old.reduce<number | null>((a, x) => (x[k] === null ? a : a === null ? x[k] : Math.min(a, x[k]!)), null), up = (k: 'us' | 'them') => { const a = low(k), b = x0[k]; return a === null || b === null ? 0 : Math.max(0, b - a); }, was = [...old].reverse().find((x) => x.d !== null)?.d ?? null, died = was !== null && x0.d !== null && x0.d > was, swing = { us: up('us'), them: up('them') };
  r.trail = [...old.filter((x) => x.t < t), { t, us: x0.us, them: x0.them, d: x0.d }];
  // A portrait nobody knows must not keep the others quiet.
  if (!r.begun && s.me && s.foes.length >= (t < 60 ? 5 : 1)) r.begun = true;
  if (r.begun && s.me) {
    const may = (x: { id: string; again?: number }) => r.said[x.id] === undefined || (x.again !== undefined && t - r.said[x.id] >= x.again), event = (x: Tip | null, p: number, stay: number) => { if (x && on(x) && may(x)) r.wait = [...r.wait.filter((y) => y.id !== x.id), { ...x, p, now: true, until: t + stay }]; };
    // An item that wasn't there before. What there was at the first look isn't new.
    if (s.items) { const had = r.had; if (had) { const more = s.items.filter((k) => !had.includes(k)); for (const k of more) { const x = forItem(k, s), but = k === 'black_king_bar' ? through(s) : null; /* One line for one purchase: what it answers, unless something worse goes through it and nobody has said so yet. */ const no = but && !(but.told && r.said[`${but.skill}:play`] !== undefined) && (!x || but.w > x.w) ? but : null; event(no ?? x, no && !x ? 56 : 72, 150); } if (more.length) r.had = [...had, ...more]; } else r.had = [...s.items]; }
    const count = s.taps.reduce((a, x) => Math.max(a, x.at), -1); if (count > r.taps) { for (const x of s.taps) if (x.at > r.taps && x.at > t - 20 && tapOf(s.taps, x.id, x.k) === x) event(used(x, s), 76, 45); r.taps = count; } else if (count < r.taps) r.taps = count;
    // It only gets ready when it can come out, so that it isn't lost behind another one.
    for (const g of s.gone ?? []) if (g.secs >= MISSING && t - r.last >= QUICK && r.lost[g.id] === undefined) { const x = (g.id === s.mid ? midGone(g.id, g.secs, s, t) : null) ?? missing(g.id, g.secs, s); if (x && on(x) && t - (r.said[x.id] ?? -Infinity) >= AGAIN) { r.wait.push({ ...x, p: 200 + (100 - g.id) / 1e4, now: true, until: t + 10 }); r.lost[g.id] = t; } }
    // Seen again: the next time they go missing counts anew.
    for (const id of Object.keys(r.lost).map(Number)) if (s.gone && !s.gone.some((g) => g.id === id)) delete r.lost[id];
    // Who is missing is only said while a look at the map says so: whoever is back on it is neither waiting nor on the screen.
    const back = (x: Tip) => x.kind === 'map' && !!s.gone && !s.gone.some((g) => g.id === x.foe); if (r.now && back(r.now)) r.now = null;
    r.wait = r.wait.filter((x) => x.until > t && on(x) && !back(x));
    // What has just happened is thought about at once; the rest, when its turn comes.
    const free = t - r.last >= QUICK, turn = t - r.last >= PACE[r.form ?? 'even'], happened = died || swing.us >= 3 || swing.them >= 3;
    if (died || happened) for (const x of talk().filter((y) => y.now)) event(x, x.p, 40);
    if (free) {
      const all: Cand[] = [...r.wait.filter((x) => x.kind !== 'map' || s.gone), ...talk().filter((x) => (turn || x.now) && may(x))].filter((x) => on(x) && (r.out.length < MOST || x.kind === 'map')), worth = (x: Cand) => x.p - SAME * r.out.filter((y) => y.kind === x.kind).length - (r.out.at(-1)?.kind === x.kind ? TWICE : 0) + (FORMS[x.kind] && FORMS[x.kind] === r.form ? FITS : 0);
      const next = all.map((x) => ({ x, w: worth(x) })).sort((a, b) => b.w - a.w || a.x.id.localeCompare(b.x.id))[0]?.x;
      if (next) { const { p: _, until: __, now: ___, again: ____, ...tip } = next as Wait; r.wait = r.wait.filter((x) => x.id !== next.id); r.now = { ...tip, at: t }; r.last = t; r.said[tip.id] = t; r.out = [...r.out, { t, kind: tip.kind }]; }
    }
  }
  return r;
  function talk(): Cand[] {
    const me = s.me!, m = plays({ t, me, pos: s.pos, foes: s.foes, rival: s.rival, goods: s.goods, parts: s.parts, name: (k) => (s.goods[k] ? nameOf(k, s.goods) : s.parts?.[k]?.n.en ?? nameOf(k, s.goods)), items: s.items, stats: s.stats ?? null, form: r.form, since: t - r.since, level: s.level ?? null, swing, died, data: s.form ?? null, plan: s.plan ?? null, live: s.match ?? null, stand: s.stand, tp: s.tp, guide: s.guide }), MIN_W = 5;
    // The most dangerous things nobody has said yet, one for each rival: the first line of the match is one of them.
    const who = new Set<number>(), worst: Cand[] = []; for (const { h, t: x, w } of dangers(s, ph)) { if (x.w < MIN_W) continue; const tip = skillTip(h, x, s); if (who.has(h.id) || r.said[tip.id] !== undefined) continue; who.add(h.id); worst.push({ ...tip, p: (t < 60 ? 62 : 30) + w / 6 }); if (worst.length === 4) break; }
    const buy = Object.keys(r.said).filter((x) => x.startsWith('buy:')).length < BUYS ? toBuy(s, t, (id) => r.said[id] !== undefined) : null; return quality([...m, ...keeps({ t, me, pos: s.pos, foes: s.foes.filter((h) => !foeOf(h)), items: s.items, goods: s.goods, name: (k) => nameOf(k, s.goods) }), ...worst, ...(buy ? [{ ...buy, p: 44 }] : [])]);
  }
}
/** Whether what is on the screen is still the match of before: a clock that starts again or other rivals are another one. One portrait that was read late or corrected isn't. */
export const sameGame = (a: { t: number; foes: number[]; me?: number }, b: { t: number; foes: number[]; me?: number }) => b.t > a.t - 120 && a.me === b.me && b.foes.filter((x) => a.foes.includes(x)).length >= Math.min(a.foes.length, b.foes.length) - 1;
/** Put away by the player: the next one still waits its turn. */
export const closed = (r: Run): Run => (r.now ? { ...r, now: null } : r);
