/**
 * Adds ranked matches, read whole, to the pile the ranked side of every hero is made of: npm run gather -- --budget 300
 * Without a budget it uses all that is left of the day's requests, so one run a day is enough.
 * The pile lives in cache/parsed: one packed file for each day of reading, `waiting.pack` with the matches found and not read yet,
 * and `reach.json` with where it looked, how many games each hero has and how much was asked today.
 * On GitHub those files are a branch of their own, `matches`, never part of the code (.github/workflows/matches.yml).
 */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { SITE } from '../src/config';
import type { Snapshot, StaticData } from '../src/types';
import { readJson } from './files';
import { collect, fair, given, later, look, LOOK, pack, unpack, whole, type Parsed, type Reach, type Waiting } from './parsed';
import { DIR, pile } from './pile';

/** OpenDota gives 2,000 free requests a day. Some are for the daily job. */
const DAY = 1800, /** Days of reading kept. */ FILES = 21, arg = (k: string, d: number) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : Number(process.argv[i + 1]); };
const put = (f: string, b: Buffer | string) => { writeFileSync(`${DIR}/${f}.part`, b); renameSync(`${DIR}/${f}.part`, `${DIR}/${f}`); };
/** Most of them read in one day, so the sample stays what it is: matches picked by hero, not by who uses LastHit. */
const GIVEN = 100;
/** The matches people let count. The site only tells our own job: GitHub signs who is asking (server/robot.ts). */
async function asked(): Promise<number[]> {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: pass } = process.env; if (!url || !pass) return [];
  const { value } = await (await fetch(`${url}&audience=${encodeURIComponent(SITE)}`, { headers: { authorization: `Bearer ${pass}` }, signal: AbortSignal.timeout(20_000) })).json() as { value: string };
  const r = await fetch(`${SITE}/api/steam/games`, { headers: { authorization: `Bearer ${value}` }, signal: AbortSignal.timeout(90_000) }); if (!r.ok) throw new Error(`the site said ${r.status}`);
  const x = await r.json() as { matches?: unknown }; return Array.isArray(x.matches) ? x.matches.filter((n): n is number => Number.isSafeInteger(n)) : [];
}
async function main() {
  mkdirSync(DIR, { recursive: true }); const { patch }: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json');
  const old: Reach | null = existsSync(`${DIR}/reach.json`) ? JSON.parse(readFileSync(`${DIR}/reach.json`, 'utf8')) : null, mineNow = old?.patch === patch.id;
  const reach: Reach = old && mineNow ? old : { patch: patch.id, since: patch.since, seen: [], n: 0, out: 0, day: '', asked: 0 }, today = new Date().toISOString().slice(0, 10), file = `${patch.id}-${today}.gz`, have = (reach.have ??= {});
  if (reach.day !== today) { reach.day = today; reach.asked = 0; reach.looked = 0; }
  const wait: Waiting[] = mineNow && existsSync(`${DIR}/waiting.pack`) ? unpack<Waiting>(readFileSync(`${DIR}/waiting.pack`)) : [];
  // The matches of an older patch are never used again. Of this one the oldest days make room for the new ones.
  for (const f of readdirSync(DIR)) if (f.endsWith('.gz') && !f.startsWith(`${patch.id}-`)) rmSync(`${DIR}/${f}`);
  for (const f of readdirSync(DIR).filter((x) => x.endsWith('.gz') && x !== file).sort().reverse().slice(FILES - 1)) { reach.n -= unpack(readFileSync(`${DIR}/${f}`)).length; rmSync(`${DIR}/${f}`); }
  // Counted again every time, only the ones that count, so the reader goes for the heroes that really lack games.
  for (const k of Object.keys(have)) delete have[k]; for (const m of pile(patch.id) ?? []) if (whole(m) && fair(m)) for (const p of m[5]) have[p[0]] = (have[p[0]] ?? 0) + 1;
  const mine: Parsed[] = existsSync(`${DIR}/${file}`) ? unpack(readFileSync(`${DIR}/${file}`)) : [], had = mine.length, budget = Math.min(arg('budget', DAY), DAY - reach.asked); if (budget <= 0) return console.log(`Today's ${DAY} requests are used up`);
  const note = (w: Waiting[]) => { put('waiting.pack', pack(later(w))); put('reach.json', JSON.stringify(reach)); }, stopped = (e: unknown) => console.log(`Stopped: ${e instanceof Error ? e.message : e}`), start = reach.asked;
  await look(reach, wait, Math.min(LOOK - (reach.looked ?? 0), Math.ceil(budget / 4)), undefined).then((x) => console.log(`Found ${x.got} more ranked matches in ${x.used} requests, ${wait.length} waiting`), stopped); note(wait);
  // A few from people who said yes. Without an answer from the site the day goes on the same.
  await asked().then((l) => given(l, new Set([...readdirSync(DIR).filter((f) => f.endsWith('.gz') && f !== file).sort().slice(-5).flatMap((f) => unpack(readFileSync(`${DIR}/${f}`))), ...mine].map((m) => m[0])), reach, facts, patch.since, Math.min(GIVEN, budget - (reach.asked - start)))).then((l) => { if (l.length) { mine.push(...l); put(file, pack(mine)); } }).catch(stopped); note(wait);
  // First the matches, then the note that they are read: stopped in between, they are read again and the pile drops the copies.
  await collect(reach, wait, facts, budget - (reach.asked - start), (list, w) => { if (list.length) { mine.push(...list); put(file, pack(mine)); } note(w); }).catch(stopped); note(wait);
  const rows = facts.heroes.map((h) => [have[h.id] ?? 0, h.name] as const).sort((a, b) => a[0] - b[0]);
  console.log(`Patch ${patch.id}: ${mine.length - had} matches more, ${reach.n} in all, ${reach.out} left out, ${reach.asked} requests today, ${wait.length} waiting, ${reach.seen.length} stretches`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `more=${mine.length - had}\n`);
  console.log(`Games of each hero, the fewest first: ${rows.slice(0, 8).map(([n, x]) => `${x} ${n}`).join(', ')}. Below 100: ${rows.filter(([n]) => n < 100).length}. Below 600: ${rows.filter(([n]) => n < 600).length}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
