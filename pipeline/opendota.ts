/** The only place that talks to OpenDota. One request at a time, spaced out, and it waits when told to. */
const HOST = 'https://api.opendota.com/api/explorer';
const GAP = 1200, TRIES = 4;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let last = 0;
export let calls = 0;

export async function sql<T>(query: string): Promise<T[]> {
  let why = '';
  for (let i = 0; i < TRIES; i++) {
    await sleep(Math.max(0, last + GAP - Date.now()));
    last = Date.now(); calls++;
    try {
      const res = await fetch(`${HOST}?sql=${encodeURIComponent(query.replace(/\s+/g, ' ').trim())}`, { signal: AbortSignal.timeout(90_000) });
      const text = await res.text();
      if (res.ok) {
        const body = JSON.parse(text);
        if (!body.err && Array.isArray(body.rows)) return body.rows;
        why = String(body.err ?? 'no rows');
      } else why = `HTTP ${res.status} ${text.slice(0, 200)}`;
      if (res.status === 400) break;
    } catch (e) { why = String(e instanceof Error && e.cause ? e.cause : e); }
    if (i < TRIES - 1) await sleep(5000 * 2 ** i);
  }
  throw new Error(`OpenDota: ${why}`);
}
