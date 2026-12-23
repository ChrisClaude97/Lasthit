/** Looks at what OpenDota answers, with the key: npm run probe. For whoever works on the pipeline; it changes nothing. People's names and numbers are never printed. */
import { bringKey } from './key';
import { page, sql } from './opendota';

const HIDE = /account|steam|persona|name|avatar|profile|chat|url/i;
const clean = (v: unknown): unknown => (Array.isArray(v) ? v.map(clean) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !HIDE.test(k)).map(([k, x]) => [k, clean(x)])) : v);
async function main() {
  await bringKey();
  for (const q of (process.env.ASK ?? '').split('\n').map((x: string) => x.trim()).filter(Boolean)) {
    const x = await (q.startsWith('/') ? page<unknown>(q) : sql<unknown>(q)).catch((e: Error) => e.message);
    console.log(`\n> ${q}\n${JSON.stringify(clean(x)).slice(0, 12_000)}`);
  }
}
main();
