/** What each person chooses about what LastHit says over the game, kept in their account, and who can have it. Every switch is in one card and nowhere else (owner, Dec 29 2026). */
import { OVER_OPEN } from '../config';
import { mayOver, type Plan } from '../subs';

/** The kinds the owner asked for (Dec 28 2026), and `map`. `item`: what to buy. `move`: where to stand, which fight to skip. `farm`: last hits, camps, when to leave the lane. `goal`: tower, Roshan, runes, buyback. `remind`: gold that isn't spent, buyback, no scroll to teleport. `recover`: only when doing badly. `close`: only when doing well. `skill`: this item for that skill, dodge this. `map`: a dangerous rival who isn't on the minimap. */
export type Kind = 'item' | 'move' | 'farm' | 'goal' | 'remind' | 'recover' | 'close' | 'skill' | 'map';
export const KINDS: Kind[] = ['item', 'skill', 'move', 'farm', 'goal', 'remind', 'recover', 'close', 'map'];
/** The cards that say something over the game. Each one has its own place on the screen and its own size. */
export type Group = 'picks' | 'build' | 'foes' | 'neutral' | 'live';
/** One switch for each thing. `mine`: with too few games, the guide they wrote. `shop`: the cheap ones that answer a rival. `versus`: the big ones. */
export type Switch = 'pick' | 'ban' | 'start' | 'level' | 'talent' | 'next' | 'mine' | 'shop' | 'versus' | 'skill' | 'neutral' | Exclude<Kind, 'item' | 'skill'>;
export const CARDS: Record<Group, Switch[]> = { picks: ['pick', 'ban'], build: ['start', 'level', 'talent', 'next', 'mine'], foes: ['shop', 'versus', 'skill'], neutral: ['neutral'], live: ['move', 'farm', 'goal', 'remind', 'recover', 'close', 'map'] };
export const GROUPS = Object.keys(CARDS) as Group[], SWITCHES: Switch[] = GROUPS.flatMap((g) => CARDS[g]);
export const groupOf = (k: Switch): Group => GROUPS.find((g) => CARDS[g].includes(k))!;
/** The switch of a tip: its own one, or the one of its kind. */
export const switchOf = (x: { kind: Kind; of?: Switch }): Switch => x.of ?? (x.kind === 'item' ? 'next' : x.kind);

/** The tip goes right above the minimap (owner, Dec 28 2026): on the left, or on the right for whoever plays with it there. And how big it is. */
export type Side = 'left' | 'right';
export type Big = 's' | 'm' | 'l';
export const BIGS: Record<Big, number> = { s: 0.85, m: 1, l: 1.25 };
/** Where a card comes out, only once they moved it: on a screen 1080 dots tall, `x` from the middle to its middle and `y` its top. */
export interface Where { at?: { x: number; y: number }; big?: 's' | 'l'; /** How solid it is drawn, in %. */ fade?: 80 | 60 }
export interface TipSet { v: 4; /** What they don't want. */ off: Switch[]; /** Their minimap is on the right. */ right?: true; look?: Partial<Record<Group, Where>> }
/** Everything comes out from the start, 3 to 5 every 10 minutes among all of them, but the notices about who isn't on the minimap: those wait until the person turns them on (owner, Dec 27 2026). */
export const TIPS: TipSet = { v: 4, off: ['map'] };
/** Whether anything of the match itself can come out. */
export const someTip = (x: TipSet) => SWITCHES.some((k) => groupOf(k) !== 'picks' && !x.off.includes(k));
export const somePick = (x: TipSet) => CARDS.picks.some((k) => !x.off.includes(k));

type Loose = Record<string, unknown>;
const whole = (v: unknown, most: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(most, Math.max(-most, v))) : null);
function whereOf(x: unknown): Where | null {
  const v = (x && typeof x === 'object' ? x : {}) as Loose, p = (v.at && typeof v.at === 'object' ? v.at : {}) as Loose, a = whole(p.x, 1920), b = whole(p.y, 1080), out: Where = { ...(a !== null && b !== null ? { at: { x: a, y: b } } : {}), ...(v.big === 's' || v.big === 'l' ? { big: v.big } : {}), ...(v.fade === 80 || v.fade === 60 ? { fade: v.fade } : {}) }; return Object.keys(out).length ? out : null;
}
/** What was kept before the cards (versions 2 and 3): whatever they had turned off stays off, and the size, the opacity and the side of the screen stay as they were. */
function before(v: Loose): TipSet {
  const had = Array.isArray(v.off) ? (v.off as unknown[]) : null, off = v.v === 3 && had ? KINDS.filter((k) => had.includes(k)) : v.v === 2 && had && !had.includes('map') ? [] : (['map'] as Kind[]), none = v.on === false, noPick = none || v.picks === false;
  const gone = (k: Switch) => (k === 'pick' || k === 'ban' ? noPick : none || off.some((x) => x === k || (x === 'item' && ['start', 'next', 'mine', 'shop', 'versus', 'neutral'].includes(k)))), one = whereOf({ big: v.big, fade: v.fade }), pick = whereOf({ fade: v.fade, ...(v.pickSide === 'left' ? { at: { x: -776, y: 240 } } : {}) }), look = { ...(pick ? { picks: pick } : {}), ...(one ? { build: one, foes: one, neutral: one, live: one } : {}) };
  return { v: 4, off: SWITCHES.filter(gone), /* The list of purchases on the left was for whoever has the minimap on the right. */ ...(v.side === 'right' || (v.side === undefined && v.shop === 'left') ? { right: true as const } : {}), ...(Object.keys(look).length ? { look } : {}) };
}
/** Only what we know, whatever the server or an old version kept. */
export function tidyTips(x: unknown): TipSet {
  const v = (x && typeof x === 'object' ? x : {}) as Loose; if (v.v !== 4) return before(v);
  const off = Array.isArray(v.off) ? (v.off as unknown[]) : TIPS.off, l = (v.look && typeof v.look === 'object' ? v.look : {}) as Loose, look = Object.fromEntries(GROUPS.flatMap((g) => { const w = whereOf(l[g]); return w ? [[g, w]] : []; }));
  return { v: 4, off: SWITCHES.filter((k) => off.includes(k)), ...(v.right === true ? { right: true as const } : {}), ...(Object.keys(look).length ? { look } : {}) };
}
/** The same choice with one switch turned, or with one card moved or made bigger. */
export const turnTip = (x: TipSet, k: Switch, on: boolean): TipSet => ({ ...x, off: SWITCHES.filter((y) => (y === k ? !on : x.off.includes(y))) });
export const moveTip = (x: TipSet, g: Group, w: Where): TipSet => tidyTips({ ...x, look: { ...x.look, [g]: { ...x.look?.[g], ...w } } });
/** Every account (owner, Dec 27 2026: "Hazlo para todo el mundo no solo mi cuenta"). The proof on Windows has no accounts: only its build has them without one. */
export const mayTip = (me: object | null | undefined, plan?: Plan) => OVER_OPEN || (!!me && mayOver(plan, Date.now()));
