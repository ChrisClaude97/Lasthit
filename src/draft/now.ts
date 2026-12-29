/**
 * What to pick with the heroes already taken on the screen: five at most, each with its reason in numbers, what to avoid and who is the most dangerous. Pure.
 * The numbers against and with other heroes are the guide's, of 7k or more. The one of the person's medal is OpenDota's public count of the last 7 days, and says so.
 */
import { margin, suggest, thinRate, against, total, type Suggestion } from '../stats';
import type { Hero, Snapshot } from '../types';
import { winners } from './options';
import { dangerOf, five, type Danger, type Five, type Own } from './five';

/** Games won and played with each hero in one medal: OpenDota's count of the last 7 days. */
export type Medal = Record<number, [n: number, won: number]>;
/** `best`: the most points in this draft. `mine`: they win with it or marked it. `patch`: it wins the most. */
export type Tag = 'best' | 'mine' | 'patch';
export interface Beats { id: number; n: number; wr: number }
export interface Choice { id: number; tag: Tag; mine: boolean; /** The rival it beats the most and the ally it wins the most with, beyond what both usually win. */ vs?: Beats; al?: Beats; own?: Own; medal?: [n: number, won: number]; /** At 7k or more, in that position. */ high?: { n: number; wr: number } }
export interface Bad { id: number; by: number; n: number; wr: number }
/** A hero to ban: the one of theirs it beats, or how much it wins in the patch when none of theirs is known. */
export interface Ban { id: number; beats?: number; n: number; wr: number }
export interface Now { list: Choice[]; avoid: Bad[]; danger: Danger | null; /** Only while nobody has been picked. */ ban?: Ban[] }
const top = (r: Suggestion | undefined, kind: 'vs' | 'al'): Beats | undefined => { const e = r?.parts.filter((p) => p.kind === kind && p.e && p.e.lift > 0 && p.e.wr > 0.5).map((p) => p.e!).sort((a, b) => b.lift * Math.min(1, b.n / 300) - a.lift * Math.min(1, a.n / 300))[0]; return e && { id: e.id, n: e.n, wr: e.wr }; };
/** What heroStats gives for one medal, 1 to 8. Without counts for it (Immortal has none), nothing. */
export function medalOf(rows: Record<string, unknown>[], medal: number | null): Medal | null {
  if (!medal) return null; const out: Medal = {}; for (const r of rows) { const n = Number(r[`${medal}_pick`]), w = Number(r[`${medal}_win`]); if (Number.isFinite(n) && Number.isFinite(w) && n >= 100 && w <= n) out[Number(r.id)] = [n, w]; } return Object.keys(out).length > 50 ? out : null;
}
export function pickNow(snap: Snapshot, heroes: Map<number, Hero>, o: { foes: number[]; mates: number[]; pos: number; own: Own[]; fav: number[]; medal: Medal | null }): Now {
  const draft = suggest(snap, o.foes, o.mates, o.pos).sort((a, b) => b.score - a.score), by = new Map(suggest(snap, o.foes, o.mates, 0).map((r) => [r.id, r])), { mine, patch } = five(snap, o), yours = new Set([...mine.map((x) => x.id), ...o.fav, ...o.own.map((x) => x.id)]), won = new Map([...mine, ...patch].map((x) => [x.id, x])), rate = new Map(winners(snap, o.pos).map((x) => [x.id, x]));
  const best = draft.find((r) => r.known > 0 && r.score > 0 && !thinRate(snap.heroes[r.id]?.br['8']?.[0] ?? 0)), out: Choice[] = [];
  const add = (id: number, tag: Tag, x?: Five) => { if (out.length >= 5 || out.some((y) => y.id === id)) return; const r = by.get(id), m = o.medal?.[id], high = x?.won ?? rate.get(id), vs = top(r, 'vs'), al = top(r, 'al');
    // One of theirs that loses beyond doubt and beats nobody here isn't a suggestion.
    if (high && high.wr + margin(high.n) < 0.5 && !vs && !al) return; out.push({ id, tag, mine: yours.has(id), vs, al, ...(x?.own ? { own: x.own } : {}), ...(m ? { medal: m } : {}), ...(high ? { high: { n: high.n, wr: high.wr } } : {}) }); };
  if (best) add(best.id, 'best', won.get(best.id)); for (const x of mine) if (out.filter((y) => y.tag === 'mine').length < (best ? 2 : 3)) add(x.id, 'mine', x); for (const x of patch) add(x.id, 'patch', x); for (const r of draft) if (r.known > 0 && r.score > 0) add(r.id, 'patch', won.get(r.id));
  // To avoid: first theirs, then the ones that win the most in the patch, when a rival beats them beyond what chance gives.
  const worst = (id: number): Bad | null => o.foes.flatMap((f) => { const x = against(snap, id, [f]), e = by.get(id)?.parts.find((p) => p.kind === 'vs' && p.id === f)?.e; return x && e && e.lift < 0 && x.wr + margin(x.n) < 0.5 ? [{ id, by: f, n: x.n, wr: x.wr }] : []; }).sort((a, b) => a.wr - b.wr)[0] ?? null;
  const taken = new Set([...o.foes, ...o.mates, ...out.map((x) => x.id)]), order = [...yours, ...[...draft].reverse().map((r) => r.id)].filter((id, i, l) => l.indexOf(id) === i && !taken.has(id)), avoid = order.flatMap((id) => worst(id) ?? []).slice(0, 3);
  return { list: out, avoid, danger: o.foes.length ? dangerOf(snap, o.foes.flatMap((id) => heroes.get(id) ?? []), o.mates) : null };
}

/**
 * Who to ban before anybody picks: the heroes that beat the ones this person plays, beyond what chance gives, the most seen first. With none of theirs known, the ones that win the most with the most games.
 * `plays`: how many of their heroes are looked at.
 */
export function bansNow(snap: Snapshot, o: { pos: number; own: Own[]; fav: number[] }, plays = 3): Ban[] {
  const { mine } = five(snap, { foes: [], mates: [], pos: o.pos, own: o.own, fav: o.fav }), ours = mine.slice(0, plays).map((x) => x.id), all = Object.keys(snap.heroes).map(Number), seen = (id: number) => total(snap.heroes[id]?.br)[0], most = Math.max(1, ...all.map(seen));
  const hard = ours.flatMap((me) => all.flatMap((id) => { if (id === me || ours.includes(id)) return []; const x = against(snap, me, [id]); return x && x.wr + margin(x.n) < 0.5 ? [{ id, beats: me, n: x.n, wr: 1 - x.wr, w: (0.5 - x.wr) * Math.sqrt(seen(id) / most) }] : []; })).sort((a, b) => b.w - a.w);
  const out: Ban[] = []; for (const { w: _, ...x } of hard) if (out.length < 3 && !out.some((y) => y.id === x.id)) out.push(x);
  // Sure to win more than half, and picked often enough to be worth a ban.
  const rate = (id: number) => { const [n, w] = total(snap.heroes[id]?.br); return { id, n, wr: n ? w / n : 0 }; }, top1 = all.map(rate).filter((x) => x.n >= most / 8 && x.wr - margin(x.n) > 0.5 && !ours.includes(x.id) && !out.some((y) => y.id === x.id)).sort((a, b) => (b.wr - margin(b.n)) - (a.wr - margin(a.n)));
  return [...out, ...top1].slice(0, 3);
}
