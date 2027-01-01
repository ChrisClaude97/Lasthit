/**
 * Finds the ranked matches of 7,000 MMR or more and reads them whole, until every hero has enough: npm run gather
 * It needs the paid key (pipeline/key.ts). Each run goes on where the last one stopped, and it never goes over the month's limit.
 * Everything is kept in cache/parsed (see pipeline/pile.ts), with `people.lock` (who plays there, locked with the key), `samples.json` (the live
 * matches the measure comes from), `waiting.pack` and `reach.json`.
 * On GitHub those files are a branch of their own, `matches`, never part of the code (.github/workflows/matches.yml).
 */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { WINDOW } from '../src/config';
import type { Snapshot, StaticData } from '../src/types';
import { readJson } from './files';
import { crawl, forget, habits, line, proof, readPeople, savePeople, watch, type High, type World } from './high';
import { bringKey, site } from './key';
import { calls } from './opendota';
import { medals, rates, type Asked } from './medals';
import { collect, fair, finished, given, GOAL, pack, unpack, whole, type Parsed, type Reach, type Waiting } from './parsed';
import { looking, pace } from './pace';
import { DIR, IMMORTAL, normal, pile } from './pile';

/** What a day may take is in pipeline/pace.ts: 15 dollars a month at the very most, shared out evenly. */
const /** Matches read before December 25 2026 that may be read once more, in all: 5,000 for their neutral items and 5,000 for how they ended, 50 cents each. The new ones bring it all already, and in 30 days the old ones are gone. */ AGAIN = 10_000, /** The same for the matches of each medal: about 1,900, 19 cents. */ LOW = 2500, /** With fewer matches than this it is the first time, and finding them comes first. */ FEW = 20_000, FIND = 50_000, /** Matches OpenDota is asked to read each day for what is normal at each medal. With enough of all of them (EACH) it asks for fewer. */ NORMAL = 150, /** Matches in one file. */ FULL = 3000, MINUTE = 60_000;
const arg = (k: string, d: number) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : Number(process.argv[i + 1]); };
const put = (f: string, b: Buffer | string) => { writeFileSync(`${DIR}/${f}.part`, b); renameSync(`${DIR}/${f}.part`, `${DIR}/${f}`); }, get = (f: string) => (existsSync(`${DIR}/${f}`) ? readFileSync(`${DIR}/${f}`) : null);
/** Most of them read in one day, so the sample stays what it is: matches picked by hero, not by who uses LastHit. */
const GIVEN = 100;
/** The matches people let count. The site only tells our own job: GitHub signs who is asking (server/robot.ts). */
async function asked(): Promise<number[]> {
  const x = await site<{ matches?: unknown }>('/api/steam/games'); return x && Array.isArray(x.matches) ? x.matches.filter((n): n is number => Number.isSafeInteger(n)) : [];
}
async function main() {
  mkdirSync(DIR, { recursive: true }); if (!(await bringKey())) return console.log('Nothing is read without the key');
  const { patch }: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), start = Date.now(), now = Math.floor(start / 1000), today = new Date(start).toISOString().slice(0, 10), month = today.slice(0, 7);
  const kept: Reach | null = JSON.parse(get('reach.json')?.toString() ?? 'null'), same = kept?.patch === patch.id, reach: Reach = kept && same ? kept : { patch: patch.id, since: patch.since, n: 0, out: 0, day: '', asked: 0, month: kept?.month, spent: kept?.spent };
  // A new patch resets the daily gate: its matches are not yesterday's, however recently the old patch was read.
  // Once a day is enough (owner's order, 2027-01-01): the job is still asked every three hours, but OpenDota is only read on the first
  // ask of the day. 23 hours, not 24, so a run that starts a little later each day does not skip a day. Only --force or a --normal run
  // started by hand goes past this: the daily job also starts this one by dispatch, so the event name alone would let every ask through.
  const byHand = process.argv.includes('--force') || process.argv.includes('--normal');
  if (!byHand && reach.ranAt && now - reach.ranAt < 23 * 3600) return console.log(`Read once a day: last run ${new Date(reach.ranAt * 1000).toISOString()}, nothing asked of OpenDota now`);
  // ranAt is only written at the end of a run that finished (below): a run that fails or is cut off must not
  // lock the reader out for 23 hours. The day's pace cap still bounds what a retry can spend.
  // Until December 23 the pile had matches of every medal. They only say what is normal at each one.
  if (!reach.bad) { reach.bad = []; for (const f of readdirSync(DIR)) if (f.startsWith(`${patch.id}-`) && f.endsWith('.gz')) renameSync(`${DIR}/${f}`, `${DIR}/norm-${f}`); }
  if (reach.day !== today) { reach.day = today; reach.asked = 0; reach.looked = 0; reach.sought = 0; } if (reach.month !== month) { reach.month = month; reach.spent = 0; }
  // The first time, the file with the matches is small or isn't there.
  const first = (get('high.pack') ? unpack<High>(get('high.pack')!).length : 0) < FEW;
  const month0 = reach.spent ?? 0, day0 = reach.asked, day = pace(month0 - day0, start, first), room = () => Math.min(day - day0, arg('budget', day)) - calls, note = () => { reach.asked = day0 + calls; reach.spent = month0 + calls; put('reach.json', JSON.stringify(reach)); };
  if (room() <= 0) return console.log(`Today's requests are used up: ${day0} of ${day}, ${month0} this month`); console.log(`Today: ${day} requests at most, ${day0} already made`);
  // Nothing older than the window, and nothing of another patch, is ever used again.
  const from = Math.max(patch.since, now - WINDOW * 86400), files = () => readdirSync(DIR).filter((f) => f.endsWith('.gz'));
  for (const f of files()) if (!f.replace(/^norm-/, '').startsWith(`${patch.id}-`) || unpack(readFileSync(`${DIR}/${f}`)).every((m) => m[1] < from)) rmSync(`${DIR}/${f}`);

  // 1. Which matches there are.
  const w: World = { people: readPeople(get('people.lock') ?? Buffer.alloc(0)), high: new Map((get('high.pack') ? unpack<High>(get('high.pack')!) : []).map((h) => [h[0], h])), samples: JSON.parse(get('samples.json')?.toString() ?? '[]') };
  forget(w, now - WINDOW * 86400); reach.bad = reach.bad!.filter((id) => w.high.has(id)); const had = w.high.size;
  const keep = () => { const p = savePeople(w); if (p) put('people.lock', p); put('high.pack', pack([...w.high.values()])); put('samples.json', JSON.stringify(w.samples)); note(); }, stopped = (e: unknown) => console.log(`Stopped: ${e instanceof Error ? e.message : e}`);
  await watch(w, now).then((x) => console.log(`Live: ${x.live} ranked matches with their real average, ${x.got} new ones measured`), stopped); keep();
  const p = proof(w.samples); console.log(`Measured in: ${['eu', 'sea'].map((g) => `${g} ${line(w.samples, g)?.toFixed(0) ?? 'not yet'}`).join(', ')}. Checked against ${p.n} real averages: ${p.taken} taken for 7k or more, ${p.wrong} wrongly. Real minus ours: ${p.off.length ? `${Math.min(...p.off)} to ${Math.max(...p.off)}` : '-'}`);
  const look0 = Math.max(0, Math.min(room(), arg('find', (first ? FIND : looking(day)) - (reach.sought ?? 0))));
  await crawl(w, now - WINDOW * 86400, now, look0, keep, undefined, start + arg('look', 40) * MINUTE).then((x) => { reach.sought = (reach.sought ?? 0) + x.used; console.log(`Looked with ${x.used} requests: ${x.more} matches of 7k or more found, ${w.high.size} in all, ${w.people.size} players looked up, ${[...w.people.values()].filter((q) => q.rank).length} on the leaderboard, ${x.open} matches undecided`); }, stopped); keep();

  // 2. The ones with the heroes that need it, whole. Counted again every time, only the ones that count.
  const have = (reach.have = {} as Record<string, number>), read = new Set<number>(); reach.n = 0; for (const m of pile(patch.id, from) ?? []) { read.add(m[0]); reach.n++; if (whole(m) && fair(m)) for (const x of m[5]) have[x[0]] = (have[x[0]] ?? 0) + 1; }
  const bad = new Set(reach.bad), wait: Waiting[] = [...w.high.values()].filter((h) => h[6] && h[1] >= from && !read.has(h[0]) && !bad.has(h[0])).map((h) => [h[0], h[1], IMMORTAL, h[7]]);
  let part: Parsed[] = [], number = files().filter((f) => f.startsWith(`${patch.id}-${today}-`)).length, more = 0; const file = () => `${patch.id}-${today}-${String(number).padStart(2, '0')}.gz`;
  // What the matches of each medal need today is kept for them: a day with less doesn't leave the personal summary without its part.
  const times = new Map<number, number>(), known = w.high.size, got0 = more;
  await collect(reach, wait, facts, Math.max(0, room() - Math.max(0, NORMAL - (reach.looked ?? 0))), (list) => { if (list.length) { part.push(...list); more += list.length; put(file(), pack(part)); if (part.length >= FULL) { part = []; number++; } } note(); }, undefined, start + arg('read', 75) * MINUTE, (ids) => { for (const id of ids) times.set(id, (times.get(id) ?? 0) + 1); }).then((x) => console.log(`Read ${x.got} matches whole with ${x.used} requests, ${wait.length} left that no hero needs or that wait`), stopped);
  // With enough of them it is known who plays most, and tomorrow's search starts there.
  if (more - got0 >= 2000) { habits(w, times, (more - got0) / known); keep(); } note();

  // How matches ended that were read before anybody kept it, for the heroes with the fewest first. Each one takes the place of what was read of it (pipeline/pile.ts).
  let anew = 0; const again0 = reach.again ?? 0, back = Math.max(0, Math.min(AGAIN - again0, room(), arg('again', AGAIN)));
  if (back) {
    if (part.length) { part = []; number++; } const good = (pile(patch.id, from) ?? []).filter((m) => whole(m) && fair(m)), done: Record<string, number> = {}; for (const m of good) if (finished(m)) for (const x of m[5]) done[x[0]] = (done[x[0]] ?? 0) + 1;
    const old: Waiting[] = good.filter((m) => !finished(m)).map((m) => [m[0], m[1], m[4], m[5].map((x) => x[0])]), aside: Reach = { ...reach, have: done, bad: undefined, asked: 0 };
    await collect(aside, old, facts, back, (list) => { if (list.length) { part.push(...list); anew += list.length; put(file(), pack(part)); if (part.length >= FULL) { part = []; number++; } } reach.again = again0 + aside.asked; note(); }, undefined, start + arg('read', 75) * MINUTE).then((x) => console.log(`Read ${x.got} matches once more for how they ended with ${x.used} requests, ${old.length} still without it`), stopped); note();
  }

  // 3. A few of every medal, the same of each, for what is normal at each one. The ones people let count go here: the guide only takes them when they are of 7k or more.
  const mine = `norm-${patch.id}-${today}.gz`, few: Parsed[] = get(mine) ? unpack(get(mine)!) : [], asked0: Asked[] = same && get('asked.json') ? JSON.parse(get('asked.json')!.toString()) : [], todo = arg('normal', NORMAL - (reach.looked ?? 0)), aside: Reach = { ...reach, have: {}, bad: undefined, asked: 0, looked: 0 };
  // The ones read before anybody kept how a match ended: the summary needs their kills, last hits and damage. Once each, out of the day's own share.
  const low0 = reach.low ?? 0, short = (normal(patch.id, from) ?? []).filter((m) => whole(m) && fair(m) && !finished(m)), pay = Math.max(0, Math.min(LOW - low0, room()));
  if (short.length && pay) {
    const side: Reach = { ...reach, have: {}, bad: undefined, asked: 0 };
    await collect(side, short.map((m) => [m[0], m[1], m[4], m[5].map((x) => x[0])]), facts, pay, (list) => { if (list.length) { few.push(...list); anew += list.length; put(mine, pack(few)); } reach.low = low0 + side.asked; note(); }, undefined, Date.now() + 40 * MINUTE).then((x) => console.log(`Read ${x.got} matches of the medals once more for how they ended with ${x.used} requests, ${short.length} lacked it`), stopped);
  }
  if ((todo > 0 || asked0.length) && room() > 0) {
    const had = (normal(patch.id) ?? []).filter((m) => m[1] >= from), seen = new Set([...had.map((m) => m[0]), ...read]);
    await asked().then((l) => given(l, seen, aside, facts, from, Math.min(GIVEN, room()))).then((l) => { few.push(...l); if (l.length) put(mine, pack(few)); }).catch(stopped);
    await rates().then((x) => put('rates.json', JSON.stringify(x)), stopped); rmSync(`${DIR}/waiting.pack`, { force: true });
    const until = Date.now() + arg('wait', 12) * MINUTE, x = await medals({ had: had.filter(fair), asked: asked0, facts, most: Math.max(0, Math.min(todo, room())), until, save: (list, wait) => { few.push(...list); if (list.length) put(mine, pack(few)); put('asked.json', JSON.stringify(wait)); note(); } }).catch(stopped);
    const n = (normal(patch.id) ?? []).filter((m) => whole(m) && fair(m)).reduce<Record<number, number>>((a, m) => { const k = Math.floor(m[4] / 10); a[k] = (a[k] ?? 0) + 1; return a; }, {});
    if (x) console.log(`For each medal: ${x.sent} matches asked for, ${x.got} read, ${x.out} left out, ${x.wait} still waited for. Matches of each one, by their average: ${JSON.stringify(n)}`); reach.looked = NORMAL;
  }
  if (!process.argv.includes('--normal')) reach.ranAt = now;
  note(); const rows = facts.heroes.map((h) => [have[h.id] ?? 0, h.name] as const).sort((a, b) => a[0] - b[0]);
  console.log(`Patch ${patch.id}: ${more} matches of 7k or more read, ${reach.n} in all, ${reach.bad!.length} left out. Requests: ${calls} now, ${reach.asked} today, ${reach.spent} this month, ${(reach.spent! / 10_000).toFixed(2)} dollars`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `more=${more + anew + Math.max(0, w.high.size - had)}\n`);
  console.log(`Games of each hero, the fewest first: ${rows.slice(0, 20).map(([n, x]) => `${x} ${n}`).join(', ')}. Below 100: ${rows.filter(([n]) => n < 100).length}. Below ${GOAL}: ${rows.filter(([n]) => n < GOAL).length}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
