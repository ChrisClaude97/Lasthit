import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { sql, waits } from '../pipeline/opendota';

/** Runs one query against these answers, without really waiting. Returns the waits it asked for. */
async function run(answers: [number, unknown][]) {
  const slept: number[] = [], left = [...answers];
  const timer = mock.method(globalThis, 'setTimeout', ((fn: () => void, ms: number) => { slept.push(ms); setImmediate(fn); }) as unknown as typeof setTimeout);
  const net = mock.method(globalThis, 'fetch', (async () => { const [status, body] = left.shift()!; return new Response(JSON.stringify(body), { status }); }) as typeof fetch);
  try { return { rows: await sql('select 1').catch((e: Error) => e.message), slept: slept.filter((ms) => ms > 2000), asked: net.mock.callCount() }; } finally { timer.mock.restore(); net.mock.restore(); }
}
const busy: [number, unknown] = [429, { error: 'minute rate limit exceeded' }], good: [number, unknown] = [200, { rows: [{ a: 1 }] }];

test('when the shared minute limit is used up, it waits a full minute each time and goes on', async () => {
  const r = await run([busy, busy, busy, busy, busy, busy, good]);
  assert.deepEqual(r.rows, [{ a: 1 }]); assert.deepEqual(r.slept, Array(6).fill(61_000)); assert.equal(waits, 6);
});
test('a server error is tried four times, a used-up day or a wrong query only once', async () => {
  assert.deepEqual((await run([[502, {}], [502, {}], good])).rows, [{ a: 1 }]);
  assert.equal((await run([[502, {}], [502, {}], [502, {}], [502, {}], good])).asked, 4);
  assert.equal((await run([[429, { error: 'daily api limit exceeded' }], good])).asked, 1);
  assert.equal((await run([[400, { err: 'syntax' }], good])).asked, 1);
});
