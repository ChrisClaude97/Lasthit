/**
 * One round of the update job: which patch is out, whether its data can be shown yet, and what to publish.
 * It touches no file and no network by itself (everything comes in through `World`), so a whole patch change can be rehearsed.
 *
 * A new patch goes through three steps:
 *  1. Seen: logged with date and time, the owner is told, and phones label everything as possibly outdated.
 *  2. Waiting: for Valve's game files, then for enough ranked matches of 7,000 MMR or more read whole. The last good data stays.
 *  3. Switch: everything moves together. Nothing of the patch before stays: a block without enough games says so.
 */
import { ENOUGH_RANKED, WINDOW } from '../src/config';
import type { Entry, Notes, Snapshot, StaticData, Status } from '../src/types';
import { broken } from '../src/timings';
import { heroOfTheWeek } from '../src/weekly';
import { assemble } from './assemble';
import { deeps } from './deep';
import type { Deep } from '../src/deep';
import { renew, type Base, type Dc, type News } from './base';
import { whole, type Pro, type RankedMatch } from './fetch';
import { stamp } from './files';
import { tierOf, unlisted } from './neutral';
import { main, newest, noted, order, patchNotes } from './notes';
import { stands } from './stand';
import { pictures } from './pictures';
import { facts as makeFacts, versionOf } from './static';
import { teach } from './teach';
import { check, checks, COMPLETE, LEAST, minimums } from './validate';
import type { Rates } from './medals';
import type { Parsed } from './parsed';
import type { Valve } from './valve';

export const ENOUGH = ENOUGH_RANKED;
const HOUR = 3600, /** While it waits or fails. */ AGAIN = 3 * HOUR, /** A new round of data is due from 9:00 UTC on. */ START = 9 * HOUR;
export const due = (made: number, now: number) => Math.floor((now - START) / (24 * HOUR)) > Math.floor((made - START) / (24 * HOUR));
export const FILES = { snapshot: 'src/data/snapshot.json', static: 'src/data/static.json', notes: 'src/data/notes.json', status: 'src/data/status.json', base: 'pipeline/valve-base.json' } as const;
type Name = keyof typeof FILES;
export interface Files { snapshot: Snapshot; static: StaticData; notes: Notes; status: Status; base: Base }
export interface World {
  now: number; /** Do the full round even if today's is done. */ force?: boolean; /** Only for tests: a smaller minimum of ranked matches. */ least?: number;
  dc: Dc; valve(): Promise<Valve>; files: Files;
  /** Newest patches with their pro matches, as OpenDota labels them. */ patches(): Promise<{ patch: string; n: number; first: number }[]>;
  pro(patch: string): Promise<Pro>;
  /** What pipeline/gather.ts left, or null if it isn't at hand: every ranked match of 7,000 MMR or more from a second on and before another, the ones of a
   * patch read whole, and the ones of any medal that only say what is normal at each one. */
  high(from: number, until?: number): RankedMatch[] | null; pile(patch: string, from: number): Parsed[] | null; normal(patch: string, from: number): Parsed[] | null; rates(): Rates | null;
  /** Which of these official pictures don't exist. Throws if Valve's server doesn't answer. */ missing(paths: string[]): Promise<string[]>;
}
export interface Result {
  /** Only what changed. Empty = nothing to publish. */ files: Partial<Files>; /** What each hero's page shows below its first screen, with every new snapshot (pipeline/deep.ts). */ deep?: Record<string, Deep>;
  /** What the owner should hear about. */ news: Entry[]; review: string[]; rows: [string, string | number][];
}

export async function update(w: World): Promise<Result> {
  const { snapshot: snap, status: before, base, static: facts } = w.files, now = w.now, had = snap.patch.id;
  const news: Entry[] = [], review: string[] = [], rows: Result['rows'] = [], files: Partial<Files> = {};
  let deep: Result['deep']; const say = (e: Entry) => { news.push(e); };
  const live = { ...before.live }, start = checks, next: Status = { ...before, checkedAt: now, live };
  delete next.wait; delete next.soon;
  const hold0 = before.live.id !== had, wanted = !!w.force || hold0 || !!before.fail || due(snap.generatedAt, now);
  const done = (): Result => {
    if (next.ok && before.fail) { if (before.fail.told) say({ at: now, k: 'fixed', since: before.fail.since }); delete next.fail; }
    next.log = trim([...[...news].reverse(), ...before.log]);
    files.status = next;
    return { files, news, review, rows, ...(deep && files.snapshot ? { deep } : {}) };
  };
  try {
    // 1. Which patch is out? Valve's files usually know first, then OpenDota's matches.
    const seen = await w.patches(), dcv = versionOf(w.dc);
    let v: Valve | null = null; try { v = await w.valve(); } catch (e) { review.push(String((e as Error).message)); }
    const latest = newest([before.live.latest, seen[0].patch, dcv, ...(v ? [noted(v)] : [])]), id = main(latest), row = seen.find((p) => p.patch === id);
    if (order(id) > order(live.id)) { say({ at: now, k: 'patch', id, first: row?.first ?? 0 }); live.seen = now; live.id = id; delete live.ranked; }
    else if (order(latest) > order(live.latest)) say({ at: now, k: 'letter', id: latest });
    live.latest = latest; live.first = row?.first ?? 0; live.pro = row?.n ?? 0;

    const quiet = !news.length && !w.force, hold = id !== had, fresh = hold || before.fail ? now - before.checkedAt < AGAIN : !due(snap.generatedAt, now);
    if (quiet && fresh) return { files: {}, news, review, rows: [['Patch', latest], ['Nothing new', 'data is recent']] };

    // 2. Valve's facts: skills, talents, items and their names.
    const known = v && main(dcv) === id ? await renew(base, w.dc, v) : null, made = known && !known.news.stop.length ? makeFacts(known.base, w.dc) : null;
    const stop = [...(known?.news.stop ?? []), ...(made?.stop ?? [])];
    if (known) review.push(...known.news.review, ...known.news.english.map((x) => `Sin nombre en español: ${x}`), ...(made?.dropped ?? []));
    const good = made && !stop.length ? { base: known!.base, facts: stamp(made.facts) } : null;
    const codes = Object.keys(w.dc('abilities'));
    if (v) {
      const f = good?.facts ?? facts, raw = patchNotes(id, f, good?.base ?? base, codes, v, w.dc('items'));
      Object.assign(raw, await teach(f, v, noted(v), w.dc('items'), w.files.notes, raw.about, (x) => { if (!review.includes(x)) review.push(x); }), { stand: stands(f.heroes) });
      // Pictures never stop an update. If Valve's server doesn't answer, the notes we have stay, unless they are from the patch before.
      const art = await pictures(f, raw, w.dc, (list) => w.missing(list)).catch(() => null), n = stamp(raw);
      if (art) review.push(...art); else rows.push(['Pictures', "not checked, Valve's server did not answer"]);
      if (n.v !== w.files.notes.v && Object.keys(n.heroes).length && (art || w.files.notes.patch !== id)) { files.notes = n; next.notes = n.v; }
    }
    /** Each new hero and item is told once, however long the patch takes to settle. */
    const tell = (n: News) => {
      const told = (k: 'heroes' | 'items', gone = false) => new Set(before.log.flatMap((e) => (e.k === k && e.id === id ? (gone && e.k === 'items' ? e.gone : e.list) : [])));
      const list = [...n.heroes.map((x) => known!.base.heroes.find((h) => h.id === x).name as string), ...n.later.map((x) => x.name)].filter((x) => !told('heroes').has(x));
      const items = n.items.filter((x) => !told('items').has(x)), gone = n.gone.filter((x) => !told('items', true).has(x));
      if (list.length) say({ at: now, k: 'heroes', id, list });
      if (items.length || gone.length) say({ at: now, k: 'items', id, list: items, gone });
    };
    const release = Math.floor(Date.parse(w.dc('patch').find((p: { name: string }) => p.name === id)?.date ?? '') / 1000) || 0;
    const abilityIds = w.dc('ability_ids'), notes = w.dc('patchnotes');
    /** The snapshot and, from the same matches, what goes below each hero's first screen. */
    const build = (o: Parameters<typeof assemble>[0]) => { const parts = (files.notes ?? w.files.notes).parts, s = assemble({ ...o, parts }); deep = deeps({ pile: o.pile, pro: o.pro, facts: o.facts, parts, abilityIds, itemIds: w.dc('item_ids'), patch: o.patch.id, now: o.now }); return s; };
    /** `cut`: the same patch on purpose with fewer matches, without the ones of the next patch. */
    const publish = (s: Snapshot, f: StaticData, cut = false) => {
      const problems = [...minimums(s, cut ? null : snap, w.least ?? LEAST), ...check(s, f)];
      if (problems.length) throw new Error(`${problems.length} checks failed: ${problems.slice(0, 5).join('; ')}`);
      files.snapshot = { ...s, set: { static: f.v! } };
      if (f.v !== facts.v) { files.static = f; files.base = good!.base; }
      next.at = s.generatedAt; next.patch = s.patch.id;
      rows.push(['Ranked matches of 7k or more', s.sources.ranked.matches], ['Of them read whole', s.sources.parsed!.matches], ['For the normal of each medal', s.sources.normal?.matches ?? 0], ['Pro matches', s.sources.pro.matches], ['Data checks passed', `${checks - start} of ${checks - start}`]);
    };
    rows.push(['Patch', latest]);
    /** Heroes people already play that Valve's files don't explain yet. Their matches can't be counted. */
    const strange = (m: RankedMatch[], f: StaticData) => {
      const ids = new Set(f.heroes.map((h) => h.id)), seen = new Map<number, number>();
      for (const x of m) for (const h of [...x.r, ...x.e]) if (h && !ids.has(h)) seen.set(h, (seen.get(h) ?? 0) + 1);
      for (const [h, n] of seen) if (n >= 20) review.push(`El héroe número ${h} sale en ${n} partidas de 7k o más, pero todavía no está en los archivos del juego. Esas partidas no se cuentan.`);
    };

    /** Every pro match counts only with its ten players, and nearly all that OpenDota lists must arrive like that. */
    const pros = async (patch: string): Promise<Pro> => {
      const got = await w.pro(patch), p = whole(got), n = Math.max(got.asked ?? 0, got.matches.length, seen.find((x) => x.patch === patch)?.n ?? 0);
      if (p.matches.length < COMPLETE * n) throw new Error(`Pro matches of ${patch}: ${p.matches.length} of ${n} arrived with their ten players. There must be ten per match`);
      if (p.matches.length < n) review.push(`${n - p.matches.length} de ${n} partidas profesionales del Parche ${patch} llegaron incompletas y no se cuentan.`);
      return p;
    };
    /** The three piles of a patch, whole matches of it only and none older than the window. Without them nothing new is published. */
    const read = (patch: string, since: number, until = Infinity) => {
      const from = Math.max(since, now - WINDOW * 86400), mine = (m: Parsed) => m[1] < until, list = w.high(from, until), pile = w.pile(patch, from)?.filter(mine), normal = w.normal(patch, from)?.filter(mine);
      if (!list) throw new Error('The ranked matches of 7,000 MMR or more are not at hand'); return { from, matches: list, pile: pile ?? [], normal, rates: w.rates() };
    };
    /** The tiers of neutral items of one patch, never of another. */
    const tiers = (patch: string) => { const n = files.notes ?? w.files.notes; return main(n.patch) === patch ? n.neutral : undefined; };
    /** Choices that need the numbers just published. */
    const after = (pro: Pro) => { const e = heroOfTheWeek(files.snapshot!, before.log, now); if (e) say(e); review.push(...broken(pro.matches)); const n = tiers(id); if (n) { const of = tierOf(n.tiers), odd = new Set(pro.players.flatMap((p) => unlisted(p.neu ?? '', of))); if (odd.size) review.push(`Objetos neutrales que salen en las partidas y no están en los archivos del juego: ${[...odd].join(', ')}. No se cuentan.`); } };

    if (!hold) {
      if (stop.length) review.push(...stop, 'Se mantienen los datos del juego que ya teníamos.');
      const f = good?.facts ?? facts, { from, ...mine } = read(id, snap.patch.since), pro = only(await pros(id), (t) => t >= from);
      strange(mine.matches, f);
      publish(build({ ...mine, pro, facts: f, abilityIds, patch: { id, latest: f.patch, since: snap.patch.since }, now, neutral: tiers(id) }), f);
      if (known && good) tell(known.news);
      live.pro = pro.matches.length; live.ranked = files.snapshot!.sources.ranked.matches; next.ok = true;
      after(pro);
      say({ at: now, k: 'data', id, pro: live.pro, ranked: live.ranked, checks: checks - start, high: true });
      return done();
    }

    // 3. A new patch. Everything the phones show is from the one before until all of this works.
    if (stop.length) throw new Error(`Patch ${id}: ${stop.slice(0, 5).join('; ')}`);
    if (!good || !release) { next.wait = 'facts'; next.ok = true; rows.push(['Waiting for', "Valve's game files"]); return done(); }
    const mine = read(id, release); strange(mine.matches, good.facts);
    live.ranked = Math.min(mine.matches.length, mine.pile.length);
    if (live.ranked < ENOUGH) {
      next.wait = 'matches'; next.ok = true; rows.push(['Waiting for', `${ENOUGH} ranked matches of 7k or more, ${live.ranked} so far`]);
      next.soon = [...known!.news.heroes.map((x) => good.facts.heroes.find((h) => h.id === x)!).map(({ id: i, key, name }) => ({ id: i, key, name })), ...known!.news.later];
      if (!next.soon.length) delete next.soon;
      tell(known!.news);
      // The job may have run in the hours between Valve's release and the day we saw it. Take those matches out again.
      if (snap.sources.ranked.to >= release || snap.sources.pro.to >= release) {
        const { from, ...before } = read(had, snap.patch.since, release);
        publish(build({ ...before, pro: only(await pros(had), (t) => t >= from && t < release), facts, abilityIds, patch: snap.patch, now, neutral: w.files.notes.patch === had ? w.files.notes.neutral : undefined }), facts, true);
        rows.push([`Patch ${had} rebuilt without matches of ${id}`, 'yes']);
      }
      return done();
    }
    const { from, ...piles } = mine, pro = only(await pros(id), (t) => t >= from);
    publish(build({ ...piles, pro, facts: good.facts, abilityIds, patch: { id, latest: good.facts.patch, since: release }, now, neutral: tiers(id) }), good.facts);
    tell(known!.news);
    if (known!.news.later.length) next.soon = known!.news.later;
    live.pro = pro.matches.length; next.ok = true;
    after(pro);
    say({ at: now, k: 'switch', id, from: had, pro: live.pro, ranked: live.ranked, high: true });
    return done();
  } catch (e) {
    // Keep the last good data. Only the small status file and Valve's notes may still go out.
    const what = e instanceof Error ? e.message : String(e), net = /^OpenDota|text files|fetch failed/.test(what);
    if (net && !wanted && !news.length) return { files: {}, news, review, rows: [['Quick look failed', what]] };
    for (const k of Object.keys(files) as Name[]) if (k !== 'notes') delete files[k];
    next.at = before.at; next.patch = before.patch; next.ok = false; if (before.wait) next.wait = before.wait; if (before.soon) next.soon = before.soon;
    return fail(next, before, now, what, { files, news, review, rows: [...rows, ['Kept the old data', what]] }, net && now - snap.generatedAt < 30 * HOUR);
  }
}
/**
 * Marks the update as failed. The owner hears about it once, and again only if the reason changes.
 * `wait`: OpenDota didn't answer but the data is still from today or yesterday, so the next tries come first.
 */
export function fail(next: Status, before: Status, now: number, what: string, r: Result, wait = false): Result {
  const told = !!before.fail?.told && before.fail.what === what;
  if (!told && !wait) r.news.push({ at: now, k: 'fail', what });
  const status: Status = { ...next, ok: false, fail: { since: before.fail?.since ?? now, what, ...(told || !wait ? { told: true } : {}) } };
  status.log = trim([...[...r.news].reverse(), ...before.log]);
  return { ...r, files: { ...r.files, status } };
}
const only = (p: Pro, ok: (t: number) => boolean): Pro => {
  const matches = p.matches.filter((m) => ok(m.t)), ids = new Set(matches.map((m) => m.m));
  return matches.length === p.matches.length ? p : { ...p, matches, players: p.players.filter((x) => ids.has(x.m)) };
};
/** Daily lines are many and alike: two months of them are enough. The rest stays. */
const trim = (log: Entry[]) => { let n = 0; return log.filter((e) => e.k !== 'data' || ++n <= 60).slice(0, 400); };
