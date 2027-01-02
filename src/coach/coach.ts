/**
 * What to do right now: this hero, this position, this minute, these five enemies. Pure: the same moment gives the same lines, so a whole match can be played in a test.
 * It knows the clock, the heroes, what the player marked and what they have, and what players of 7k or more and pros do with this hero in this position.
 * It doesn't know gold, levels or where anybody is, so it never says it does. What has no number behind it isn't said.
 */
import { across, aims, CAMPS, goods, learned, lift, talentsVs, type Aim, type Goods, type Piece } from '../build';
import { MIN } from '../config';
import { bigOf, span, stateOf, tapOf } from '../panel/live';
import { firstBig, gamesAt, opens, viewOf, type Side } from '../pick';
import { gamePlan, type GamePlan, type Seat } from '../plan';
import type { Tier } from '../neutral';
import type { Say } from '../types';
import { itemPlan, talents } from '../stats';
import { coming, STACKS, type Match, type Thing } from '../timings';
import type { Ability, Hero, Item, Lang, Purpose, Snapshot } from '../types';
import { dec, gap, num, pct, pts } from '../ui-text';
import { nextBuys, SAVE, type Buy } from './shop';

type Both = [es: string, en: string];
/** 0: the lane, up to 10:00. 1: up to 25:00. 2: from there on. */
export const stageAt = (t: number): 0 | 1 | 2 => (t < 600 ? 0 : t < 1500 ? 1 : 2);
export type CueKind = 'used' | 'start' | 'map' | 'ward' | 'block' | 'hits' | 'buy' | 'spike' | 'unseen' | 'stack' | 'goal' | 'camps' | 'towers' | 'fights' | 'kit';
export interface Cue {
  /** The same line keeps its name for as long as it is the same line: `hits:15`. */ id: string; k: CueKind; p: number; foe?: number; item?: string; skill?: string;
  line: Both; /** Where it comes from, with its games. */ why: Both;
  /** Only for the panel: over the game it is already on the row of timers, on the list of purchases, or has just been said. */ quiet?: true;
}
/** Everything that only changes with the heroes, worked out once. */
export interface Plan {
  hero: Hero; side: Side; pos: number; /** Games of this hero in this position. */ n: number; aims: Aim[]; hits: { n: number; at: number[] } | null; g: Goods | null; /** Big items of the late game, the most usual first. */ late: Piece[]; goal: GamePlan | null;
  lanes: { foe: number; gold: number; won: number; n: number }[]; /** The first big item of each enemy core, with its usual second. */ theirs: { foe: number; item: string; at: number; n: number }[]; /** Enemy cores who buy Black King Bar in at least 3 of 10 games of their role: its usual second, in how many games and out of how many. */ guard: { foe: number; at: number; n: number; of: number }[]; /** What a whole team goes for, in professional matches: when it usually falls and how often whoever took it won. */ pit: { k: 'tower' | 'roshan' | 'tormentor' | 'roshan2'; n: number; from: number; to: number; won: number }[]; /** What this role crafts the most in each tier of neutral items after the first. */ craft: { at: number; tier: number; cost: number; k: string; name: Say; n: number; of: number; /** The one that follows it, for when the first isn't among the ones offered. */ or?: { name: Say; n: number } }[]; /** Which skill goes up first, and `usual` when these enemies change it. */ learn: { first: Ability; then?: Ability; usual?: Ability; n: number; tot: number } | null; /** Level 1 point of this position: ability, games taking it first, games counted. Null below the minimum: SIN DATO. */ firstPoint: { a: Ability; n: number; tot: number } | null; /** The talent most of them take at each level, or the one that goes up against one of these enemies. `at`: about when that level comes. It only decides when it is said, and is never said. */ talents: { level: number; at: number; name: string; n: number; of: number; foe?: number; was?: number }[]; jungle: { foe: number; v: number; n: number } | null;
  heroes: Map<number, Hero>; items: Record<string, Item>;
}
export interface Ask { snap: Snapshot; hero: Hero; pos: number; us: Seat[]; them: Seat[]; /** Who the player said they have in front. */ rival?: number[]; heroes: Map<number, Hero>; items: Record<string, Item>; purposes: Record<Purpose, string[]>; /** The tiers of neutral items of the patch. */ tiers?: Tier[] }
/** The first and the second skill to have its four points in an order of learning. */
export function firstUp(hero: Hero, order: [level: number, id: number, ...rest: number[]][]): Ability[] {
  return hero.ab.filter((a) => !a.own && a.key !== 'R').slice(0, 3).flatMap((a) => { const l = order.filter((o) => o[1] === a.id)[3]; return l ? [{ a, at: l[0] }] : []; }).sort((x, y) => x.at - y.at).map((x) => x.a);
}
/** All the experience each talent level needs, by the rules of the game, and how many seconds a usual match lasts. Experience comes faster as the match goes on: this puts level 10 of a core near 10:00 and that of a support near 15:00. */
const NEEDS: Record<number, number> = { 10: 5900, 15: 12400, 20: 21400, 25: 34400 }, WHOLE = 2280;
export const levelAt = (level: number, xpm: number) => Math.round(WHOLE * (NEEDS[level] / ((xpm * WHOLE) / 60)) ** 0.74);
/** A talent is worth a line when this share of them takes it: closer to half and half there is nothing to advise. */
export const CLEAR = 0.6;
/** From this share of the games of its role a Black King Bar is to be expected. */
export const GUARD = 0.3;
export function planOf({ snap, hero, pos, us, them, rival, heroes, items, purposes, tiers = [] }: Ask): Plan {
  const side = opens(snap, hero.id), d = viewOf(snap, hero.id, side, pos), n = gamesAt(snap, hero.id, side, pos), enough = !!pos && n >= MIN.proGames, farm = enough ? d?.farm?.[pos] : undefined, lane = enough ? d?.lane?.[pos] : undefined;
  const front = rival?.filter((id) => them.some((x) => x.id === id)) ?? [], face = front.length ? front : them.filter((x) => across(pos, x.pos)).map((x) => x.id);
  const cores = them.filter((x) => x.pos >= 1 && x.pos <= 3).map((x) => { const v = viewOf(snap, x.id, opens(snap, x.id), x.pos), f = v?.farm?.[x.pos]; const bkb = v?.items && v.items.n >= MIN.proGames ? v.items.list.find((e) => e[0] === 'black_king_bar') : undefined; return { foe: x.id, guard: bkb && bkb[1] >= MIN.item && bkb[1] / v!.items!.n >= GUARD ? { foe: x.id, at: bkb[3], n: bkb[1], of: v!.items!.n } : null, big: firstBig(v, x.pos, items), camps: f && f.n >= MIN.farm ? f.src.neutral ?? 0 : 0, n: f?.n ?? 0 }; }), jungle = [...cores].sort((a, b) => b.camps - a.camps)[0];
  const ids = them.map((x) => x.id), firstPoint = (): Plan['firstPoint'] => {
    const l = enough ? learned(snap, hero, side, pos, ids) : null; if (!l) return null;
    const took = new Map<number, number>(); let tot = 0;
    for (const b of l.builds) { const o = b.order[0]; if (!o) continue; took.set(o[1], (took.get(o[1]) ?? 0) + o[2]); tot += o[3]; }
    const [id, n] = [...took].sort((a, b) => b[1] - a[1])[0] ?? [], a = hero.ab.find((x) => x.id === id);
    return a && tot >= MIN.build && n >= MIN.build ? { a, n, tot } : null;
  }, order = (): Plan['learn'] => {
    const l = enough ? learned(snap, hero, side, pos, ids) : null, b = l?.builds[l.pick]; if (!l || !b) return null; const [first, then] = firstUp(hero, b.order), usual = firstUp(hero, l.builds[0].order)[0]; return first ? { first, ...(then ? { then } : {}), ...(usual && usual.id !== first.id ? { usual } : {}), n: b.n, tot: b.tot } : null;
  };
  const takes = (xpm: number): Plan['talents'] => { const vs = talentsVs(snap, hero, side, pos, ids); return talents(hero, d).flatMap((x, i) => {
    const at = levelAt(x.level, xpm), z = vs.filter((y) => y.level === x.level && y.took / y.n >= 0.5).sort((a, b) => b.took / b.n - b.was - (a.took / a.n - a.was))[0], s = x.sides.findIndex((y) => y.share !== null && y.share >= CLEAR);
    if (z) return [{ level: x.level, at, name: hero.tal[i].find((y) => y.id === z.id)!.en, n: z.took, of: z.n, foe: z.foe, was: z.was }]; return s < 0 || x.n < MIN.proGames ? [] : [{ level: x.level, at, name: hero.tal[i][s].en, n: x.sides[s].n, of: x.n }];
  }); };
  return {
    hero, side, pos, n, heroes, items, aims: enough ? aims(snap, hero, side, pos, them.map((x) => ({ id: x.id, pos: x.pos })), heroes, items) : [], g: goods(snap, hero.id, side, pos, them.flatMap((x) => heroes.get(x.id) ?? []), items, purposes), late: (itemPlan(d, items)?.tail ?? []).map((e): Piece => ({ k: e.k, at: e.at, n: e.n, share: e.share, now: e.share, proofs: [] })).sort((a, b) => b.share - a.share), goal: us.length === 5 && them.length === 5 ? gamePlan(snap, us, them, items) : null,
    hits: farm && farm.n >= MIN.farm ? { n: farm.n, at: farm.lh.map((x) => x ?? 0) } : null, lanes: lane && lane.n >= MIN.lane ? face.flatMap((id) => { const r = lane.vs[id]; return r && r[0] >= MIN.laneVs ? [{ foe: id, gold: r[2], won: r[1] / r[0], n: r[0] }] : []; }) : [],
    theirs: cores.flatMap((x) => (x.big && !DULL.has(x.big.k) ? [{ foe: x.foe, item: x.big.k, at: x.big.at, n: x.big.n }] : [])).sort((a, b) => a.at - b.at), pit: (['tower', 'roshan', 'tormentor', 'roshan2'] as const).flatMap((k) => { const f = snap.game?.first[k]; return f && f[0] >= MIN.variants ? [{ k, n: f[0], from: f[1], to: f[3], won: f[4] / f[0] }] : []; }), craft: tiers.flatMap((x, i) => { const y = snap.heroes[hero.id]?.rk?.by?.[pos]?.neu?.t[i], top = y && y.n >= MIN.neutral ? y.l?.find(([k]) => x.items.some((g) => g.k === k)) : undefined; return i && top ? [{ at: x.at, tier: i + 1, cost: x.cost, k: top[0], name: x.items.find((g) => g.k === top[0])!.n, n: top[1], of: y!.n, ...((z) => (z ? { or: { name: x.items.find((g) => g.k === z[0])!.n, n: z[1] } } : {}))(y!.l!.find(([k]) => k !== top[0] && x.items.some((g) => g.k === k))) }] : []; }), learn: order(), firstPoint: firstPoint(), talents: farm && farm.n >= MIN.farm ? takes(farm.xpm) : [], guard: cores.flatMap((x) => x.guard ?? []).sort((a, b) => a.at - b.at), jungle: jungle && jungle.camps >= CAMPS ? { foe: jungle.foe, v: jungle.camps, n: jungle.n } : null,
  };
}
export interface Live { match: Pick<Match, 'roshan' | 'tormentor' | 'taps' | 'lv' | 'tal'>; /** What the player has. */ got: string[]; /** Somebody said it: their taps or their own slots. */ knows: boolean }

const list = (l: string[], and: string) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${and} ${l[l.length - 1]}` : l[0] ?? '');
const mmss = (v: number) => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
/** Who usually goes for each thing of the map, until which second it is worth a line, and how long before it is said. */
const GO: Partial<Record<Thing, { pos: number[]; until: number; lead: number }>> = { power: { pos: [2, 4], until: 1230, lead: 45 }, bounty: { pos: [3, 4, 5], until: 1830, lead: 40 }, wisdom: { pos: [3, 4, 5], until: 2550, lead: 45 }, tormentor: { pos: [1, 2, 3, 4, 5], until: Infinity, lead: 90 }, roshan: { pos: [1, 2, 3, 4, 5], until: Infinity, lead: 90 } };
const MARKS = [5, 10, 15, 20, 25, 30];
/** First big items that don't change how the next fight goes: no line about them. */
const DULL = new Set(['travel_boots', 'vladmir', 'hand_of_midas', 'helm_of_the_dominator', 'guardian_greaves', 'holy_locket', 'meteor_hammer']);
/** These make them farm faster, not fight better: it is worth pressing them before, and there is nothing to look out for after. */
const FARMS = new Set(['bfury', 'maelstrom', 'radiance']);
/** How long before its usual minute an item is worth a line. */
const SOON = 360;

/** The lines of this moment, the most useful first. `name`: how items are called, in each language. */
export function coach(plan: Plan, live: Live, t: number, name: (k: string, i: 0 | 1) => string = (k, i) => plan.items[k]?.[i ? 'en' : 'es'] ?? k): Cue[] {
  const { hero, pos, heroes, items, aims: all } = plan, out: Cue[] = [], who = (id: number) => heroes.get(id)?.name ?? '', both = (f: (l: Lang, i: 0 | 1) => string): Both => [f('es', 0), f('en', 1)], add = (x: Cue) => { out.push(x); };
  const aim = <K extends Aim['k']>(k: K) => all.find((x): x is Extract<Aim, { k: K }> => x.k === k), games = (n: number, l: Lang) => num(n, l), stage = stageAt(t), support = pos >= 4;
  const role = (n: number): Both => both((l) => (l === 'es' ? `Lo normal de ${hero.name} en este rol, ${games(n, l)} partidas.` : `Normal for ${hero.name} in this role, ${games(n, l)} games.`));

  // What the player marked and is surely away: the best moment to fight is the one they already saw.
  const away = (['ult', 'back', 'bkb'] as const).flatMap((k) => (live.match.taps ?? []).filter((x) => x.k === k && tapOf(live.match.taps!, x.id, k) === x).flatMap((x) => { const h = heroes.get(x.id), s = h && span(h, k, items, live.match.lv?.[x.id], live.match.tal?.includes(x.id)), st = s ? stateOf(x, s, t) : null; return h && s && st?.is === 'away' && st.left >= 10 && (k !== 'back' || t >= 1200) ? [{ h, k, at: x.at, till: x.at + s[0] }] : []; }));
  if (away.length) {
    const k = away[0].k, l = away.filter((x) => x.k === k).sort((a, b) => a.till - b.till), x = l[0], till = mmss(x.till), more = l.slice(1).map((y) => y.h.name), skill = k === 'ult' ? bigOf(x.h) : null, mine = both((i) => (i === 'es' ? `Tú lo marcaste al ${mmss(x.at)}. Es lo más pronto que puede volver.` : `You marked it at ${mmss(x.at)}. That is the soonest it can be back.`));
    const also = both((i) => (more.length ? (i === 'es' ? ` También ${more.join(' y ')}.` : ` ${more.join(' and ')} too.`) : ''));
    add({ id: `used:${k}:${x.h.id}:${x.at}`, k: 'used', p: 90, foe: x.h.id, ...(skill ? { skill: skill.code } : {}), quiet: true, line: k === 'ult' ? [`${x.h.name} sin ${skill!.es} hasta ${till}: pelea ahora`, `${x.h.name} has no ${skill!.en} until ${till}: fight now`] : k === 'back' ? [`${x.h.name} no puede recomprar hasta ${till}: búscalo`, `${x.h.name} can't buy back until ${till}: go for them`] : [`${x.h.name} sin BKB hasta ${till}: guarda para él tu control`, `${x.h.name} has no BKB until ${till}: keep your disables for them`], why: [mine[0] + also[0], mine[1] + also[1]] });
  }

  // What the map gives next to somebody of this position.
  const next = coming(live.match, t, ['power', 'bounty', 'wisdom', 'tormentor', 'roshan']).find((x) => { const g = GO[x.k]!; return g.pos.includes(pos || 1) && x.at <= g.until && x.at - t <= g.lead; });
  if (next) {
    const at = mmss(next.at), rule: Both = ['Son las reglas del juego en este parche.', 'Those are the rules of the game in this patch.'];
    const say: Record<string, Both> = { power: [`Runa de poder al ${at}: acércate ya`, `Power rune at ${at}: get close now`], bounty: [`Runas de recompensa al ${at}: toma una`, `Bounty runes at ${at}: take one`], wisdom: [`Santuario de sabiduría al ${at}: ve ya`, `Shrine of Wisdom at ${at}: go now`], tormentor: [`Tormentor al ${at}: ve con tu equipo`, `Tormentor at ${at}: go with your team`], roshan: next.kind === 'sure' ? [`Roshan ya está seguro al ${at}: ten visión allí`, `Roshan is surely back at ${at}: have vision there`] : [`Roshan puede volver desde el ${at}: pon visión allí`, `Roshan may be back from ${at}: put vision there`] };
    add({ id: `map:${next.k}:${Math.round(next.at)}`, k: 'map', p: 75, quiet: true, line: say[next.k], why: next.k === 'roshan' ? ['Desde la muerte que marcaste.', 'From the death you marked.'] : rule });
  }

  // Before the horn: the purchase of real games that fits in the gold everybody starts with.
  if (t < 20 && plan.g?.start.length) { const l = plan.g.start, all = (i: 0 | 1) => l.map((x) => `${name(x.k, i)}${x.q ? ` x${x.q}` : ''}`).join(', '), alt = plan.g.altStart, fp = plan.firstPoint, share = fp ? Math.round((100 * fp.n) / fp.tot) : 0; add({ id: 'start', k: 'start', p: 85, item: l[0].k, quiet: true, line: both((_, i) => (i ? `Start with ${all(1)}${fp ? `. Level 1: ${fp.a.en} (${share}%)` : ''}` : `Sal con ${all(0)}${fp ? `. Nivel 1: ${fp.a.en} (${share} %)` : ''}`)), why: both((l1) => (l1 === 'es' ? `Pos. ${pos}: cuesta ${games(plan.g!.gold, l1)} de 600 de oro. ${alt ? `Opcional: ${alt.l.map((x) => `${name(x.k, 0)}${x.q ? ` x${x.q}` : ''}`).join(', ')} (${games(alt.gold, l1)} de oro).` : 'Opcional: SIN DATO en este rol.'} ${fp ? `Nivel 1 ${fp.a.en}: ${games(fp.n, l1)} de ${games(fp.tot, l1)} partidas.` : 'Nivel 1: SIN DATO.'} De ${games(plan.g!.n, l1)} partidas de este rol, 7k o más y pro.` : `Pos. ${pos}: it costs ${games(plan.g!.gold, l1)} of 600 gold. ${alt ? `Optional: ${alt.l.map((x) => `${name(x.k, 1)}${x.q ? ` x${x.q}` : ''}`).join(', ')} (${games(alt.gold, l1)} gold).` : 'Optional: NO DATA in this role.'} ${fp ? `Level 1 ${fp.a.en}: ${games(fp.n, l1)} of ${games(fp.tot, l1)} games.` : 'Level 1: NO DATA.'} From ${games(plan.g!.n, l1)} games of this role, 7k or more and pro.`)) }); }

  const ward = aim('ward');
  if (ward) {
    const first = ward.at !== null && ward.at >= 0 ? ward.at : 0, why = both((i) => (i === 'es' ? `De media en este rol: ${dec(ward.obs, i)} observadores y ${dec(ward.sen, i)} centinelas por partida (${games(ward.n, i)} partidas).` : `On average in this role: ${dec(ward.obs, i)} observers and ${dec(ward.sen, i)} sentries a game (${games(ward.n, i)} games).`));
    if (t < first + 60) { if (first - t <= 120) add({ id: 'ward:first', k: 'ward', p: 66, item: 'ward_observer', line: first ? [`Tu primer observador: lo normal es el ${mmss(first)}`, `Your first observer: the usual is ${mmss(first)}`] : ['Pon tu primer observador antes de que salgan las tropas', 'Place your first observer before the creeps come out'], why }); }
    else add({ id: `ward:${stage}`, k: 'ward', p: 24, item: 'ward_observer', line: ['Ten visión puesta donde se va a pelear', 'Keep vision where the next fight will be'], why });
  }
  if (plan.jungle && support) { const j = plan.jungle, early = t < 60; if (early || (t >= 600 && t < 1500)) add({ id: `block:${early ? 0 : 1}`, k: 'block', p: early ? 65 : 34, foe: j.foe, item: early ? 'ward_sentry' : undefined, line: early ? [`Bloquea la jungla de ${who(j.foe)} con un centinela antes del 1:00`, `Block the jungle of ${who(j.foe)} with a sentry before 1:00`] : [`Quítale campamentos a ${who(j.foe)}`, `Take camps away from ${who(j.foe)}`], why: both((i) => (i === 'es' ? `De la jungla saca ${pct(j.v, i, 0)} de su oro (${games(j.n, i)} partidas).` : `${pct(j.v, i, 0)} of its gold comes from the jungle (${games(j.n, i)} games).`)) }); }

  // The next mark of last hits: somebody who sees theirs in the corner of the game knows at once whether they are behind.
  if (!support && plan.hits) { const i = MARKS.findIndex((m) => m * 60 > t), v = i < 0 ? 0 : plan.hits.at[i], m = MARKS[i]; if (v) add({ id: `hits:${m}`, k: 'hits', p: 50, line: both((l) => (l === 'es' ? `Al ${m}:00 lo normal son ${num(v, l)} últimos golpes` : `At ${m}:00 the usual is ${num(v, l)} last hits`)), why: role(plan.hits.n) }); }

  // What to save for.
  const buy = plan.g ? nextBuys(plan.g, items, live.got, t, live.knows).find((x) => x.cost >= SAVE && !x.some) : undefined;
  if (buy && buy.x.at - t <= SOON) {
    const { x } = buy, late = live.knows && t > x.at + 120, ask = !live.knows && t > x.at + 30, at = mmss(x.at), p = x.proofs.find((y) => typeof y.foe === 'number' && lift(y) > 0);
    add({ id: `buy:${x.k}${late ? ':late' : ask ? ':ask' : ''}`, k: 'buy', p: late ? 56 : 52, item: x.k, ...(p ? { foe: p.foe as number } : {}), ...(late ? {} : { quiet: true as const }), line: both((_, i) => (late ? (i ? `You still lack ${name(x.k, 1)}: the usual is ${at}` : `Te falta ${name(x.k, 0)}: lo normal es el ${at}`) : ask ? (i ? `Got ${name(x.k, 1)} yet? The usual is ${at}` : `¿Ya tienes ${name(x.k, 0)}? Lo normal es el ${at}`) : i ? `Save for ${name(x.k, 1)}: the usual is ${at}` : `Ahorra para ${name(x.k, 0)}: lo normal es el ${at}`)), why: both((i) => `${reason(buy, i, who)} ${i === 'es' ? `De ${games(plan.g!.n, i)} partidas.` : `From ${games(plan.g!.n, i)} games.`}`) });
  }

  // When an enemy core usually gets its first big item.
  const spike = plan.theirs.find((x) => t < x.at + (FARMS.has(x.item) ? 0 : 180) && x.at - t <= 300);
  if (spike && t >= 240) { const { foe, item, at, n } = spike, soon = t < at, m = mmss(at); add({ id: `spike:${foe}:${soon ? 0 : 1}`, k: 'spike', p: soon ? 47 : 42, foe, item, line: both((_, i) => (soon ? (i ? `Careful with ${who(foe)}: around ${m} they usually have ${name(item, 1)}` : `Cuidado con ${who(foe)}: hacia el ${m} suele tener ${name(item, 0)}`) : i ? `${who(foe)} usually has ${name(item, 1)} from ${m}: check before you go in` : `${who(foe)} suele tener ${name(item, 0)} desde el ${m}: míralo antes de entrar`)), why: both((i) => (i === 'es' ? `Es la mediana de ${games(n, i)} partidas en las que fue su primer objeto grande.` : `It is the median of ${games(n, i)} games where it was their first big item.`)) }); }
  const hidden = aim('unseen');
  if (hidden && t >= 240) { const f = hidden.foes, l = (i: 0 | 1) => hidden.items.map(([k, v]) => `${name(k, i)} (${pct(v, i ? 'en' : 'es', 0)})`).join(', '); add({ id: `unseen:${stage}`, k: 'unseen', p: 36, foe: f[0], item: hidden.items[0][0], line: [`Lleva con qué ver a ${f.map(who).join(' y ')}`, `Carry something to see ${f.map(who).join(' and ')}`], why: both((i, j) => (i === 'es' ? `Se hace invisible. En este rol compran ${l(j)}, ${games(hidden.n, i)} partidas.` : `They turn invisible. In this role they buy ${l(j)}, ${games(hidden.n, i)} games.`)) }); }
  const stack = aim('stack'), camps = aim('camps'), towers = aim('towers'), fights = aim('fights'), kit = aim('kit');
  if (stack && t >= 90 && t < STACKS) add({ id: `stack:${stage}`, k: 'stack', p: 32, line: ['Apila un campamento cuando pases cerca', 'Stack a camp when you pass by'], why: both((i) => (i === 'es' ? `En este rol apilan ${dec(stack.v, i)} por partida (${games(stack.n, i)} partidas).` : `In this role they stack ${dec(stack.v, i)} a game (${games(stack.n, i)} games).`)) });
  if (camps && stage === 1) add({ id: 'camps', k: 'camps', p: 31, line: ['Limpia campamentos entre oleada y oleada', 'Clear camps between waves'], why: both((i) => (i === 'es' ? `De ahí sale ${pct(camps.v, i, 0)} del oro en este rol (${games(camps.n, i)} partidas).` : `${pct(camps.v, i, 0)} of the gold of this role comes from there (${games(camps.n, i)} games).`)) });
  if (towers && stage) add({ id: `towers:${stage}`, k: 'towers', p: 33, line: ['Después de ganar una pelea, ve a una torre', 'After you win a fight, go for a tower'], why: both((i) => (i === 'es' ? `En este rol hace ${num(towers.v, i)} de daño a torres por partida (${games(towers.n, i)} partidas).` : `In this role it deals ${num(towers.v, i)} damage to towers a game (${games(towers.n, i)} games).`)) });
  if (fights && stage) add({ id: `fights:${stage}`, k: 'fights', p: 26, line: both((i) => (i === 'es' ? `Llega a las peleas de tu equipo: lo normal es el ${pct(fights.v, i, 0)}` : `Get to your team's fights: ${pct(fights.v, i, 0)} is the usual`)), why: role(fights.n) });
  const carry = kit?.items.map(([k]) => k).filter((k) => !stage || k !== 'blood_grenade') ?? [];
  if (kit && carry.length && t >= 300) add({ id: `kit:${stage}`, k: 'kit', p: 20, item: carry[0], line: [`Lleva ${list(carry.map((k) => name(k, 0)), 'y')}`, `Carry ${list(carry.map((k) => name(k, 1)), 'and')}`], why: role(kit.n) });

  // What these ten heroes play for, once the lane is over and both teams are known.
  const g = plan.goal;
  if (g && g.goal !== 'even' && t >= 1080 && t < 2100) {
    const r = g.reach, sure = g.why === 'length' && !!r, f = g.goal === 'time' ? g.ours[0] : g.theirs[0], line: Both = g.goal === 'early' ? ['Busca cerrar pronto: el tiempo les ayuda a ellos', 'Try to close it soon: time is on their side'] : g.goal === 'late' ? ['No fuerces: la partida larga les va mejor a los tuyos', "Don't force it: a long game suits your team better"] : f.id === hero.id ? ['Farmea primero y pelea lo justo: eres quien más vive de la jungla en tu equipo', 'Farm first and fight only when needed: nobody on your team lives off the jungle more than you'] : [`Gana tiempo para ${who(f.id)}`, `Buy time for ${who(f.id)}`];
    if (sure || f) add({ id: `goal:${stage}`, k: 'goal', p: 40, ...(sure ? {} : { foe: f.id }), line, why: sure ? both((i) => (i === 'es' ? `Entre partidas cortas y largas cambian ${pts(r!.late, i).slice(1)} puntos de victoria (±${pts(r!.off, i).slice(1)}), sumando los diez héroes.` : `Between short and long games ${pts(r!.late, i).slice(1)} win points change (±${pts(r!.off, i).slice(1)}), adding up the ten heroes.`)) : both((i) => (i === 'es' ? `${who(f.id)} saca ${pct(f.camps, i, 0)} de su oro de la jungla (${games(f.n, i)} partidas).` : `${who(f.id)} gets ${pct(f.camps, i, 0)} of its gold from the jungle (${games(f.n, i)} games).`)) });
  }
  return out.sort((a, b) => b.p - a.p);
}
/** Why this item, in one line: the enemy it goes up against, the skill it answers, or how many buy it. */
export function reason({ x, vs, some }: Buy, i: Lang, who: (id: number) => string): string {
  const p = x.proofs.find((y) => typeof y.foe === 'number' && lift(y) > 0), es = i === 'es';
  if (p) { const a = pct(p.took / p.n, i, 0), b = pct(p.was, i, 0), n = num(p.n, i), whose = p.by === 'role' ? (es ? ', todos los héroes de este rol' : ', every hero of this role') : p.by === 'hero' ? (es ? ', todas sus posiciones' : ', all its positions') : ''; return es ? `Contra ${who(p.foe as number)} lo compra ${a}, lo normal es ${b} (${n} partidas${whose}).` : `Against ${who(p.foe as number)} ${a} buy it, normally ${b} (${n} games${whose}).`; }
  if (x.use && (vs || x.use.why.length)) { const w = x.use.why[0]; return es ? `Responde a ${w.a.es} de ${w.h.name}. Lo compra ${pct(x.share, i, 0)}.` : `It answers ${w.a.en} of ${w.h.name}. ${pct(x.share, i, 0)} buy it.`; }
  if (some) return es ? `Del final de la partida: lo compra ${pct(x.share, i, 0)} en este rol, no en todas.` : `For the late game: ${pct(x.share, i, 0)} buy it in this role, not every time.`;
  return es ? `Lo compra ${pct(x.share, i, 0)} en este rol.` : `${pct(x.share, i, 0)} buy it in this role.`;
}
/** How many lines fit in a look. */
export const LINES = 3;
/** The lines for the panel: never two about the same thing. */
export const now = (l: Cue[], most = LINES): Cue[] => l.filter((x, i) => l.findIndex((y) => y.k === x.k) === i).slice(0, most);
