/** The only place that talks to OpenDota. One request at a time, spaced out, and it waits when told to. */
import { createHash } from 'node:crypto';

const HOST = 'https://api.opendota.com/api';
/** The free limit is per minute and per address. GitHub's machines share theirs with other projects, so it can run out through no fault of ours. */
const TRIES = 4, MINUTE = 61_000, MAX_WAITS = 25;
/** Optional. It only goes to OpenDota and is never printed. On GitHub it comes from the server (pipeline/key.ts). */
let KEY = process.env.OPENDOTA_KEY?.trim() || undefined;
export const keyed = () => !!KEY, useKey = (k: string) => { KEY = k.trim() || undefined; };
/** A secret of our own made from the key, to lock what only this job may read. The key can't be worked out from it. */
export const secret = (what: string) => (KEY ? createHash('sha256').update(`lasthit ${what} ${KEY}`).digest('hex') : null);
/** Between two requests. With the key OpenDota allows far more a minute than this. */
const gap = () => (KEY ? 40 : 1200);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let last = 0, until = 0;
export let calls = 0;
/** How many times it waited a minute because the limit was used up. */
export let waits = 0;

/** What the free limit still allows today, as OpenDota said in its last answer. */
export let left = Infinity;

/** One request, with its tries. `read` takes the answer apart and says why it is not good, if it isn't. */
async function ask<T>(url: string, name: string, read: (text: string) => { ok: T } | { why: string }, most = 90_000, method = 'GET'): Promise<T> {
  let why = ''; const start = Date.now(), say = (x: string) => { if (process.env.LOUD) console.error(`${x} ${Math.round((Date.now() - start) / 1000)} s: ${name}`); };
  for (let i = 0; i < TRIES;) {
    // Each request takes its turn before it waits, so several at once still leave one gap apart.
    const wait = Math.max(0, last + gap() - Date.now()); last = Date.now() + wait; if (wait) await sleep(wait); calls++;
    try {
      const res = await fetch(`${url}${KEY ? `${url.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(KEY)}` : ''}`, { method, signal: AbortSignal.timeout(most) });
      const text = await res.text(), rest = res.headers.get('x-rate-limit-remaining-day'); if (rest !== null && !KEY) left = Number(rest);
      if (res.ok) { const got = read(text); if ('ok' in got) { say('ok'); return got.ok; } why = got.why; } else why = `HTTP ${res.status} ${text.slice(0, 200)}`;
      // The limit is one for all: requests that meet it together wait together, and that is one wait.
      if (res.status === 429 && /minute/.test(text) && (Date.now() < until || waits < MAX_WAITS)) { if (Date.now() >= until) { waits++; until = Date.now() + MINUTE; last = Math.max(last, until - gap()); } say('waiting for the limit'); await sleep(until - Date.now()); continue; }
      // Its database running out of time comes as a 400 too, and that one is worth another try.
      if ((res.status === 400 && !/timeout/i.test(text)) || res.status === 404 || res.status === 429) break;
    } catch (e) { why = String(e instanceof Error && e.cause ? e.cause : e); }
    say((KEY ? why.replaceAll(KEY, '(key)') : why).slice(0, 80)); if (++i < TRIES) await sleep(2500 * 2 ** i);
  }
  throw new Error(`OpenDota: ${KEY ? why.replaceAll(KEY, '(key)') : why}`);
}
/** LOUD=1 prints every request. */
export const sql = <T>(query: string): Promise<T[]> => ask<T[]>(`${HOST}/explorer?sql=${encodeURIComponent(query.replace(/\s+/g, ' ').trim())}`, query.replace(/\s+/g, ' ').slice(0, 90), (text) => {
  const body = JSON.parse(text); return !body.err && Array.isArray(body.rows) ? { ok: body.rows } : { why: String(body.err ?? 'no rows') };
});
/** One of its ready-made answers, like /matches/123. */
export const page = <T>(path: string): Promise<T> => ask<T>(`${HOST}${path}`, path, (text) => ({ ok: JSON.parse(text) }), 40_000);
/** Asks OpenDota to read a match whole. It counts as ten requests. */
export const readWhole = (match: number): Promise<unknown> => ask<unknown>(`${HOST}/request/${match}`, `/request/${match}`, (text) => ({ ok: JSON.parse(text) }), 40_000, 'POST');
