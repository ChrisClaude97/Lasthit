/**
 * The hourly job. Most rounds only look for a new patch (three requests). Once a day, or while a new patch settles, it
 * builds the data again. Nothing is written unless every check passes (pipeline/update.ts).
 *
 *   npm run refresh              one round
 *   npm run refresh -- --force   the full round now
 *   npm run refresh -- --undo "why"   put back the last good files and mark the update as failed (used if the tests fail)
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fetchPro, type Pro } from './fetch';
import { path, readJson, writeJson } from './files';
import { bringKey } from './key';
import { calls, sql, waits } from './opendota';
import { high, normal, pile, rates } from './pile';
import { DEEP_DIR, saveDeep } from './deep';
import { missing } from './pictures';
import { disk } from './static';
import { fail, FILES, update, type Files, type Result } from './update';
import { valve } from './valve';

const now = Math.floor(Date.now() / 1000), names = Object.keys(FILES) as (keyof Files)[];
const all = () => Object.fromEntries(names.map((k) => [k, readJson(FILES[k])])) as unknown as Files;
const PACKAGES = ['package.json', 'package-lock.json'];
/** Long downloads keep their finished parts, so a round cut short goes on where it stopped. */
const parts = (patch: string) => {
  const dir = path(`cache/${patch}`), file = (i: number) => `${dir}/${i}.json`; mkdirSync(dir, { recursive: true });
  return { get: (i: number): Pro | null => (existsSync(file(i)) ? JSON.parse(readFileSync(file(i), 'utf8')) : null), set: (i: number, p: Pro) => writeFileSync(file(i), JSON.stringify(p)) };
};

function finish(r: Result) {
  for (const k of names) if (r.files[k]) writeJson(FILES[k], r.files[k]);
  const changed = names.filter((k) => r.files[k]).map((k) => FILES[k] as string);
  if (r.deep) { saveDeep(r.deep); changed.push(DEEP_DIR); }
  // The game files are pinned to the version the facts were made with.
  if (changed.length) changed.push(...PACKAGES);
  mkdirSync(path('cache'), { recursive: true });
  writeJson('cache/round.json', { changed, data: !!r.files.snapshot, news: r.news, review: r.review, status: r.files.status ?? readJson(FILES.status) });
  const rows = [...r.rows, ['OpenDota requests', calls], ['Minutes waited for OpenDota', waits], ['Time (UTC)', new Date(now * 1000).toISOString()], ...r.review.map((x) => ['To review', x])];
  console.log(rows.map((x) => x.join(': ')).join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| Data update | |\n|---|---|\n${rows.map((x) => `| ${x[0]} | ${String(x[1]).replaceAll('|', '/')} |`).join('\n')}\n`);
}
async function main() {
  const undo = process.argv.indexOf('--undo');
  if (undo > 0) {
    const last = readJson('cache/round.json');
    execFileSync('git', ['checkout', 'HEAD', '--', ...last.changed], { cwd: path('.') });
    const before = all().status;
    // What was seen stays true. Only the claim that it was published goes.
    const news = last.news.filter((e: { k: string }) => ['patch', 'letter'].includes(e.k));
    return finish(fail({ ...before, live: last.status.live, checkedAt: now }, before, now, process.argv[undo + 1] ?? 'The tests failed', { files: {}, news, review: last.review, rows: [] }));
  }
  await bringKey(); const files = all();
  finish(await update({
    now, force: process.argv.includes('--force'), dc: disk, valve, files,
    patches: () => sql('select patch, n, (select start_time from matches where match_id = a)::int first from (select patch, count(*)::int n, min(match_id) a from match_patch group by patch order by min(match_id) desc limit 3) t'),
    pro: (patch) => fetchPro(patch, patch === files.snapshot.patch.id && files.status.live.id !== patch ? parts(patch) : undefined), missing, high, pile, normal, rates,
  }));
}
main().catch((e) => { console.error(e instanceof Error ? e.stack : e); process.exit(1); });
