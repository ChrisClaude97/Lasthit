/**
 * Looks at what OpenDota answers, with the key. For whoever works on the pipeline; it changes nothing and it is only started by hand.
 *   ASK='/live => x.map((g) => g.average_mmr)' npm run probe      a path or a query, one per line, and what to print of the answer `x`
 * What people wrote or how they are called is never printed.
 */
import { bringKey } from './key';
import { page, sql } from './opendota';

const HIDE = /account|steam|persona|name|avatar|profile|chat|url|salt/i;
const clean = (v: unknown): unknown => (Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !HIDE.test(k)).map(([k, x]) => [k, clean(x)])) : v);
async function main() {
  await bringKey(); const kept: Record<string, unknown> = {};
  for (const line of (process.env.ASK ?? '').split('\n').map((x: string) => x.trim()).filter(Boolean)) {
    const cut = line.indexOf(' => '), q = cut < 0 ? line : line.slice(0, cut), what = cut < 0 ? '' : line.slice(cut + 4);
    try { const x = await (q.startsWith('/') ? page<unknown>(q) : sql<unknown>(q)), y = what ? await (new Function('x', 'kept', 'page', 'sql', `return (async () => (${what}))()`))(x, kept, page, sql) : x; console.log(`\n> ${line.slice(0, 300)}\n${JSON.stringify(clean(y)).slice(0, 30_000)}`); } catch (e) { console.log(`\n> ${line.slice(0, 300)}\n${e instanceof Error ? e.message : e}`); }
  }
}
main();
