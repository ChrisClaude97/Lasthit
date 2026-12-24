import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { mock, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { page, sql, waits } from '../pipeline/opendota';

/** Runs one query against these answers, without really waiting: the clock jumps instead. Returns the waits it asked for. */
let clock = Date.now();
async function run(answers: [number, unknown][], go: () => Promise<unknown> = () => sql('select 1')) {
  const slept: number[] = [], left = [...answers];
  const timer = mock.method(globalThis, 'setTimeout', ((fn: () => void, ms: number) => { slept.push(ms); const at = clock + ms; setImmediate(() => { clock = Math.max(clock, at); fn(); }); }) as unknown as typeof setTimeout);
  const now = mock.method(Date, 'now', () => clock), net = mock.method(globalThis, 'fetch', (async () => { const [status, body] = left.shift()!; return new Response(JSON.stringify(body), { status }); }) as typeof fetch);
  try { return { rows: await go().catch((e: Error) => e.message), slept: slept.filter((ms) => ms > 2000), asked: net.mock.callCount() }; } finally { timer.mock.restore(); net.mock.restore(); now.mock.restore(); }
}
const busy: [number, unknown] = [429, { error: 'minute rate limit exceeded' }], good: [number, unknown] = [200, { rows: [{ a: 1 }] }];

test('when the shared minute limit is used up, it waits a full minute each time and goes on', async () => {
  const r = await run([busy, busy, busy, busy, busy, busy, good]);
  assert.deepEqual(r.rows, [{ a: 1 }]); assert.deepEqual(r.slept, Array(6).fill(61_000)); assert.equal(waits, 6);
});
test('several requests at once that meet the limit wait together, and it counts as one wait', async () => {
  const was = waits, r = await run([busy, busy, busy, good, good, good], () => Promise.all([page('/a'), page('/b'), page('/c')]));
  assert.equal((r.rows as unknown[]).length, 3); assert.equal(waits, was + 1); assert.equal(r.asked, 6);
});
test('a server error is tried four times, a used-up day or a wrong query only once', async () => {
  assert.deepEqual((await run([[502, {}], [502, {}], good])).rows, [{ a: 1 }]);
  assert.equal((await run([[502, {}], [502, {}], [502, {}], [502, {}], good])).asked, 4);
  assert.equal((await run([[429, { error: 'daily api limit exceeded' }], good])).asked, 1);
  assert.equal((await run([[400, { err: 'syntax' }], good])).asked, 1);
});
test('the job runs only exact versions: actions by their fingerprint, game files by version and hash', () => {
  const at = (f: string) => fileURLToPath(new URL(`../${f}`, import.meta.url).href), yml = readdirSync(at('.github/workflows')).map((f) => readFileSync(at(`.github/workflows/${f}`), 'utf8')), uses = yml.flatMap((y) => [...y.matchAll(/uses: (\S+)/g)].map((m) => m[1]));
  assert.ok(yml.length === 5 && uses.length >= 4 && uses.every((u) => /^actions\/[\w-]+@[0-9a-f]{40}$/.test(u)), uses.join(', '));
  const json = (f: string) => JSON.parse(readFileSync(at(f), 'utf8')), lock = json('package-lock.json').packages['node_modules/dotaconstants'];
  assert.match(json('package.json').devDependencies.dotaconstants, /^\d+\.\d+\.\d+$/); assert.equal(lock.version, json('package.json').devDependencies.dotaconstants); assert.match(lock.integrity, /^sha512-/);
});
test('an OpenDota key is sent only when there is one, and never shows up in an error', () => {
  const go = (key?: string) => execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', `globalThis.fetch = async (u) => { console.log(new URL(u).searchParams.get('api_key')); throw new Error('failed ' + u); }; globalThis.setTimeout = (f) => { setImmediate(f); return 0; }; const { sql } = await import('./pipeline/opendota.ts'); await sql('select 1').catch((e) => console.log(e.message));`], { cwd: fileURLToPath(new URL('..', import.meta.url).href), env: { ...process.env, OPENDOTA_KEY: key ?? '', LOUD: '' }, encoding: 'utf8' }).trim().split('\n');
  assert.deepEqual(go().slice(0, 4), ['null', 'null', 'null', 'null']); const r = go('abc-123'); assert.equal(r[0], 'abc-123'); assert.match(r.at(-1)!, /OpenDota: .*\(key\)/); assert.ok(!r.at(-1)!.includes('abc-123'));
});
test('the paid key comes from the server into the memory of our own job, and is never printed', () => {
  const go = (answer: string) => execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', `const seen = []; globalThis.fetch = async (u, o) => { seen.push([String(u).replace(/api_key=.*/, 'api_key=yes'), o?.headers?.authorization ?? '']); return String(u).startsWith('https://git.example') ? Response.json({ value: 'signed' }) : String(u).includes('/api/robot/key') ? ${answer} : Response.json([]); }; globalThis.setTimeout = (f) => { setImmediate(f); return 0; }; const { bringKey } = await import('./pipeline/key.ts'), { page } = await import('./pipeline/opendota.ts'); await bringKey(); await page('/live'); console.log(JSON.stringify(seen));`], { cwd: fileURLToPath(new URL('..', import.meta.url).href), env: { ...process.env, OPENDOTA_KEY: '', LOUD: '1', ACTIONS_ID_TOKEN_REQUEST_URL: 'https://git.example/note?v=1', ACTIONS_ID_TOKEN_REQUEST_TOKEN: 'word' }, encoding: 'utf8' });
  const yes = go("Response.json({ key: 'abc-123' })"), no = go("new Response('', { status: 403 })"); assert.ok(!yes.includes('abc-123')); assert.match(yes, /With the paid key/);
  assert.deepEqual(JSON.parse(yes.trim().split('\n').at(-1)!), [['https://git.example/note?v=1&audience=https%3A%2F%2Fplaylasthit.com', 'Bearer word'], ['https://playlasthit.com/api/robot/key', 'Bearer signed'], ['https://api.opendota.com/api/live?api_key=yes', '']]);
  assert.match(no, /free limit/); assert.ok(!no.includes('api_key'));
});
