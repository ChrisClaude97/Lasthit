/**
 * One round of the update job: which patch is out, whether its data can be shown yet, and what to publish.
 * It touches no file and no network by itself (everything comes in through `World`), so a whole patch change can be rehearsed.
 *
 * A new patch goes through three steps:
 *  1. Seen: logged with date and time, the owner is told, and phones label everything as possibly outdated.
 *  2. Waiting: for Valve's game files, then for enough ranked matches. The last good data stays.
 *  3. Switch: win rates and counters move together. Each block of pro numbers moves on the phone, alone, when it has enough
 *     pro games on the new patch (src/pick.ts). Until then it shows the patch before, in its own labelled frame.
 */
import { ENOUGH_RANKED } from '../src/config';
import type { Entry, Notes, Previous, Snapshot, StaticData, Status } from '../src/types';
import { broken } from '../src/timings';
import { heroOfTheWeek } from '../src/weekly';
import { tally, usable } from './aggregate';
import { assemble } from './assemble';
import { renew, type Base, type Dc, type News } from './base';
import { whole, type Pro, type RankedMatch } from './fetch';
import { stamp } from './files';
import { main, newest, noted, order, patchNotes } from './notes';
import { pictures } from './pictures';
import { build, refit } from './previous';
import { facts as makeFacts, versionOf } from './static';
import { check, checkPrevious, checks, COMPLETE, LEAST, minimums } from './validate';
import type { Parsed } from './parsed';
import type { Valve } from './valve';

export const RANKED = 600_000, ENOUGH = ENOUGH_RANKED;
const HOUR = 3600, /** While it waits or fails. */ AGAIN = 3 * HOUR, /** A new round of data is due from 9:00 UTC on. */ START = 9 * HOUR;
export const due = (made: number, now: number) => Math.floor((now - START) / (24 * HOUR)) > Math.floor((made - START) / (24 * HOUR));
export const FILES = { snapshot: 'src/data/snapshot.json', static: 'src/data/static.json', previous: 'src/data/previous.json', notes: 'src/data/notes.json', status: 'src/data/status.json', base: 'pipeline/valve-base.json' } as const;
type Name = keyof typeof FILES;
export interface Files { snapshot: Snapshot; static: StaticData; previous: Previous; notes: Notes; status: Status; base: Base }
export interface World {
  now: number; /** Do the full round even if today's is done. */ force?: boolean; /** Only for tests: a smaller minimum of ranked matches. */ least?: number;
  dc: Dc; valve(): Promise<Valve>; files: Files;
  /** Newest patches with their pro matches, as OpenDota labels them. */ patches(): Promise<{ patch: string; n: number; first: number }[]>;
  pro(patch: string): Promise<Pro>; ranked(want: number, since: number, until?: number): Promise<RankedMatch[]>;
  /** Ranked matches of a patch read whole (pipeline/gather.ts), or null if the pile isn't at hand. */ pile?(patch: string): Parsed[] | null;
  /** Which of these official pictures don't exist. Throws if Valve's server doesn't answer. */ missing(paths: string[]): Promise<string[]>;
}
export interface Result {
  /** Only what changed. Empty = nothing to publish. */ files: Partial<Files>;
  /** What the owner should hear about. */ news: Entry[]; review: string[]; rows: [string, string | number][];
}

export async function update(w: World): Promise<Result> {
  const { snapshot: snap, status: before, base, static: facts } = w.files, now = w.now, had = snap.patch.id;
  const news: Entry[] = [], review: string[] = [], rows: Result['rows'] = [], files: Partial<Files> = {};
  const say = (e: Entry) => { news.push(e); };
  const live = { ...before.live }, start = checks, next: Status = { ...before, checkedAt: now, live };
  delete next.wait; delete next.soon;
  const hold0 = before.live.id !== had, wanted = !!w.force || hold0 || !!before.fail || due(snap.generatedAt, now);
  const done = (): Result => {
    if (next.ok && before.fail) { if (before.fail.told) say({ at: now, k: 'fixed', since: before.fail.since }); delete next.fail; }
    next.log = trim([...[...news].reverse(), ...before.log]);
    files.status = next;
    return { files, news, review, rows };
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
      // Pictures never stop an update. If Valve's server doesn't answer, the notes we have stay, unless they are from the patch before.
      const art = await pictures(f, raw, w.dc, (list) => w.missing(list), (good?.base ?? base).gone).catch(() => null), n = stamp(raw);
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
    /** `cut`: the same patch on purpose with fewer matches, without the ones of the next patch. */
    const publish = (s: Snapshot, f: StaticData, p: Previous, cut = false) => {
      const problems = [...minimums(s, cut ? null : snap, RANKED, w.least ?? LEAST), ...check(s, f), ...checkPrevious(p, f)];
      if (problems.length) throw new Error(`${problems.length} checks failed: ${problems.slice(0, 5).join('; ')}`);
      files.snapshot = { ...s, set: { static: f.v!, previous: p.v! } };
      if (f.v !== facts.v) { files.static = f; files.base = good!.base; }
      if (p.v !== w.files.previous.v) files.previous = p;
      next.at = s.generatedAt; next.patch = s.patch.id;
      rows.push(['Ranked matches', s.sources.ranked.matches], ['Pro matches', s.sources.pro.matches], ['Data checks passed', `${checks - start} of ${checks - start}`]);
    };
    rows.push(['Patch', latest]);
    /** Heroes people already play that Valve's files don't explain yet. Their matches can't be counted. */
    const strange = (m: RankedMatch[], f: StaticData) => {
      const ids = new Set(f.heroes.map((h) => h.id)), seen = new Map<number, number>();
      for (const x of m) for (const h of [...x.r, ...x.e]) if (h && !ids.has(h)) seen.set(h, (seen.get(h) ?? 0) + 1);
      for (const [h, n] of seen) if (n >= 100) review.push(`El héroe número ${h} sale en ${n} partidas clasificatorias, pero todavía no está en los archivos del juego. Esas partidas no se cuentan.`);
    };

    /** Every pro match counts only with its ten players, and nearly all that OpenDota lists must arrive like that. */
    const pros = async (patch: string): Promise<Pro> => {
      const got = await w.pro(patch), p = whole(got), n = Math.max(got.asked ?? 0, got.matches.length, seen.find((x) => x.patch === patch)?.n ?? 0);
      if (p.matches.length < COMPLETE * n) throw new Error(`Pro matches of ${patch}: ${p.matches.length} of ${n} arrived with their ten players. There must be ten per match`);
      if (p.matches.length < n) review.push(`${n - p.matches.length} de ${n} partidas profesionales del Parche ${patch} llegaron incompletas y no se cuentan.`);
      return p;
    };
    /** Ranked games of the patch before, to say how each hero moved. Without them there is just no hero of the week. */
    const older = async (p: Previous, f: StaticData, end: number): Promise<Previous> => {
      const t = tally(await w.ranked(RANKED, p.source.from, end).catch(() => []), f.heroes.map((h) => h.id));
      return t.matches >= ENOUGH ? stamp({ ...p, ranked: t }) : p;
    };
    /** Choices that need the numbers just published. */
    const after = (pro: Pro) => { const e = heroOfTheWeek(files.snapshot!, files.previous ?? w.files.previous, before.log, now); if (e) say(e); review.push(...broken(pro.matches)); };

    if (!hold) {
      if (stop.length) review.push(...stop, 'Se mantienen los datos del juego que ya teníamos.');
      const f = good?.facts ?? facts, since = snap.patch.since, inside = (t: number) => t >= since;
      let prev: Previous = f.v !== facts.v ? stamp(refit(w.files.previous, f, notes, abilityIds, good!.base.gone)) : w.files.previous;
      if (!prev.ranked) prev = await older(prev, f, since);
      const pro = only(await pros(id), inside), matches = await w.ranked(RANKED, since);
      strange(matches, f);
      publish(assemble({ pro, matches, facts: f, abilityIds, patch: { id, latest: f.patch, since }, history: snap.history, now, pile: w.pile?.(id), had: snap }), f, prev);
      if (known && good) tell(known.news);
      live.pro = pro.matches.length; live.ranked = files.snapshot!.sources.ranked.matches; next.ok = true;
      after(pro);
      say({ at: now, k: 'data', id, pro: live.pro, ranked: live.ranked, checks: checks - start });
      return done();
    }

    // 3. A new patch. Everything the phones show is from the one before until all of this works.
    if (stop.length) throw new Error(`Patch ${id}: ${stop.slice(0, 5).join('; ')}`);
    if (!good || !release) { next.wait = 'facts'; next.ok = true; rows.push(['Waiting for', "Valve's game files"]); return done(); }
    const matches = await w.ranked(RANKED, release), heroes = new Set(good.facts.heroes.map((h) => h.id));
    strange(matches, good.facts);
    live.ranked = matches.filter((m) => usable(m, heroes)).length;
    if (live.ranked < ENOUGH) {
      next.wait = 'matches'; next.ok = true; rows.push(['Waiting for', `${ENOUGH} ranked matches, ${live.ranked} so far`]);
      next.soon = [...known!.news.heroes.map((x) => good.facts.heroes.find((h) => h.id === x)!).map(({ id: i, key, name }) => ({ id: i, key, name })), ...known!.news.later];
      if (!next.soon.length) delete next.soon;
      tell(known!.news);
      // The job may have run in the hours between Valve's release and the day we saw it. Take those matches out again.
      if (snap.sources.ranked.to >= release || snap.sources.pro.to >= release) {
        const day = new Date(release * 1000).toISOString().slice(0, 10), mine = (t: number) => t >= snap.patch.since && t < release;
        publish(assemble({ pro: only(await pros(had), mine), matches: await w.ranked(RANKED, snap.patch.since, release), facts, abilityIds, patch: snap.patch, history: snap.history.filter((d) => d.day < day), now, had: snap }), facts, w.files.previous, true);
        rows.push([`Patch ${had} rebuilt without matches of ${id}`, 'yes']);
      }
      return done();
    }
    const old = only(await pros(had), (t) => t >= snap.patch.since && t < release), pro = only(await pros(id), (t) => t >= release);
    let prev: Previous = stamp(build({ pro: old, facts: good.facts, ids: abilityIds, notes, gone: good.base.gone, patch: had, fills: id }));
    if (snap.sources.ranked.to >= release) prev = await older(prev, good.facts, release);
    else prev = stamp({ ...prev, ranked: { ...snap.sources.ranked, h: Object.fromEntries(Object.entries(snap.heroes).map(([k, h]) => [k, Object.values(h.br).reduce<[number, number]>((x, y) => [x[0] + y[0], x[1] + y[1]], [0, 0])])) } });
    publish(assemble({ pro, matches, facts: good.facts, abilityIds, patch: { id, latest: good.facts.patch, since: release }, history: [], now }), good.facts, prev);
    tell(known!.news);
    if (known!.news.later.length) next.soon = known!.news.later;
    live.pro = pro.matches.length; next.ok = true;
    after(pro);
    say({ at: now, k: 'switch', id, from: had, pro: live.pro, ranked: live.ranked });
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
  return matches.length === p.matches.length ? p : { matches, players: p.players.filter((x) => ids.has(x.m)) };
};
/** Daily lines are many and alike: two months of them are enough. The rest stays. */
const trim = (log: Entry[]) => { let n = 0; return log.filter((e) => e.k !== 'data' || ++n <= 60).slice(0, 400); };
