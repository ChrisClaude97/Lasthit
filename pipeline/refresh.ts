/** Daily job: about 50 OpenDota requests. The old snapshot stays unless the new one passes every check. */
import { appendFileSync } from 'node:fs';
import type { Snapshot, StaticData } from '../src/types';
import { assemble } from './assemble';
import { fetchPro, fetchRanked } from './fetch';
import { readJson, writeJson } from './files';
import { calls, sql, waits } from './opendota';
import { check, checks } from './validate';

const RANKED = 600_000, SNAPSHOT = 'src/data/snapshot.json';
const facts: StaticData = readJson('src/data/static.json'), old: Snapshot = readJson(SNAPSHOT);
const known: { name: string; date: string }[] = readJson('node_modules/dotaconstants/build/patch.json');

async function main() {
  const [now] = await sql<{ patch: string }>('select patch from match_patch order by match_id desc limit 1');
  const release = known.find((p) => p.name === now.patch);
  if (!release || !facts.patch.startsWith(now.patch)) throw new Error(`Patch ${now.patch} is out but the hero facts are from ${facts.patch}. Update dotaconstants and run "npm run static".`);
  const patch = { id: now.patch, latest: facts.patch, since: old.patch.id === now.patch ? old.patch.since : Math.floor(Date.parse(release.date) / 1000) };

  const pro = await fetchPro(patch.id), matches = await fetchRanked(RANKED, patch.since);
  const next = assemble({ pro, matches, facts, abilityIds: readJson('node_modules/dotaconstants/build/ability_ids.json'), patch, history: old.history, now: Math.floor(Date.now() / 1000) });
  const problems = check(next, facts);
  if (problems.length) { console.error(`Kept the old data. ${problems.length} problems:\n${problems.slice(0, 40).join('\n')}`); process.exit(1); }
  writeJson(SNAPSHOT, next);
  const rows = [['Patch', patch.latest], ['Ranked matches', next.sources.ranked.matches], ['Pro matches', next.sources.pro.matches], ['Pro matches in the previous data', old.sources.pro.matches],
    ['Data checks passed', `${checks} of ${checks}`], ['OpenDota requests', calls], ['Minutes waited for OpenDota', waits], ['Data time (UTC)', new Date(next.generatedAt * 1000).toISOString()]];
  console.log(rows.map((r) => r.join(': ')).join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| Data refresh | |\n|---|---|\n${rows.map((r) => `| ${r[0]} | ${r[1]} |`).join('\n')}\n`);
}
main().catch((e) => { console.error(`Kept the old data. ${e instanceof Error ? e.message : e}`); process.exit(1); });
