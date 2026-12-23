/**
 * Adds ranked matches to the pile the variants are made of: npm run gather -- --budget 300
 * The pile lives in cache/parsed: one packed file for each day of reading, and `reach.json` with what is already read and how much was asked today.
 * On GitHub those files are a branch of their own, `matches`, never part of the code (.github/workflows/matches.yml).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import type { Snapshot, StaticData } from '../src/types';
import { readJson } from './files';
import { collect, pack, unpack, type Parsed, type Reach } from './parsed';
import { DIR } from './pile';

/** OpenDota gives 2,000 free requests a day. Some are for the daily job. */
const DAY = 1800, arg = (k: string, d: number) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : Number(process.argv[i + 1]); };
const put = (f: string, b: Buffer | string) => { writeFileSync(`${DIR}/${f}.part`, b); renameSync(`${DIR}/${f}.part`, `${DIR}/${f}`); };
async function main() {
  mkdirSync(DIR, { recursive: true }); const { patch }: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json');
  const old: Reach | null = existsSync(`${DIR}/reach.json`) ? JSON.parse(readFileSync(`${DIR}/reach.json`, 'utf8')) : null;
  const reach: Reach = old && old.patch === patch.id ? old : { patch: patch.id, since: patch.since, seen: [], n: 0, out: 0, day: '', asked: 0 }, today = new Date().toISOString().slice(0, 10), file = `${patch.id}-${today}.gz`;
  if (reach.day !== today) { reach.day = today; reach.asked = 0; }
  // The matches of an older patch are never used again.
  for (const f of readdirSync(DIR)) if (f.endsWith('.gz') && !f.startsWith(`${patch.id}-`)) rmSync(`${DIR}/${f}`);
  const mine: Parsed[] = existsSync(`${DIR}/${file}`) ? unpack(readFileSync(`${DIR}/${file}`)) : [], had = mine.length, start = reach.asked, budget = Math.min(arg('budget', 300), DAY - start); if (budget <= 0) return console.log(`Today's ${DAY} requests are used up`);
  // First the matches, then the note that they are read: stopped in between, they are read again and the pile drops the copies.
  const save = (list: Parsed[], r: Reach, used: number) => { r.asked = start + used; if (list.length) { mine.push(...list); put(file, pack(mine)); } put('reach.json', JSON.stringify(r)); };
  await collect(reach, facts, budget, save).catch((e) => console.log(`Stopped: ${e instanceof Error ? e.message : e}`));
  console.log(`Patch ${patch.id}: ${mine.length - had} matches more, ${reach.n} in all, ${reach.out} left out, ${reach.asked} requests today, ${reach.seen.length} stretches`);
}
main().catch((e) => { console.error(e); process.exit(1); });
