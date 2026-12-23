/** The only place that talks to OpenDota. One request at a time, spaced out, and it waits when told to. */
const HOST = 'https://api.opendota.com/api/explorer';
/** The free limit is per minute and per address. GitHub's machines share theirs with other projects, so it can run out through no fault of ours. */
const GAP = 1200, TRIES = 4, MINUTE = 61_000, MAX_WAITS = 25;
/** Optional. It only goes to OpenDota and is never printed. */
const KEY = process.env.OPENDOTA_KEY?.trim();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let last = 0;
export let calls = 0;
/** How many times it waited a minute because the limit was used up. */
export let waits = 0;

/** LOUD=1 prints every request. */
export async function sql<T>(query: string): Promise<T[]> {
  let why = ''; const start = Date.now(), say = (x: string) => { if (process.env.LOUD) console.error(`${x} ${Math.round((Date.now() - start) / 1000)} s: ${query.replace(/\s+/g, ' ').slice(0, 90)}`); };
  for (let i = 0; i < TRIES;) {
    await sleep(Math.max(0, last + GAP - Date.now()));
    last = Date.now(); calls++;
    try {
      const res = await fetch(`${HOST}?sql=${encodeURIComponent(query.replace(/\s+/g, ' ').trim())}${KEY ? `&api_key=${encodeURIComponent(KEY)}` : ''}`, { signal: AbortSignal.timeout(90_000) });
      const text = await res.text();
      if (res.ok) {
        const body = JSON.parse(text);
        if (!body.err && Array.isArray(body.rows)) { say(`${body.rows.length} rows`); return body.rows; }
        why = String(body.err ?? 'no rows');
      } else why = `HTTP ${res.status} ${text.slice(0, 200)}`;
      if (res.status === 429 && /minute/.test(text) && waits < MAX_WAITS) { waits++; say('waiting for the limit'); await sleep(MINUTE); continue; }
      if (res.status === 400 || res.status === 429) break;
    } catch (e) { why = String(e instanceof Error && e.cause ? e.cause : e); }
    say((KEY ? why.replaceAll(KEY, '(key)') : why).slice(0, 80)); if (++i < TRIES) await sleep(2500 * 2 ** i);
  }
  throw new Error(`OpenDota: ${KEY ? why.replaceAll(KEY, '(key)') : why}`);
}
