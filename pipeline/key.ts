/** OpenDota's paid key lives only in the server's settings. A job of ours on GitHub asks for it there, and it stays in this process: never written, never printed. */
import { SITE } from '../src/config';
import { keyed, useKey } from './opendota';

/** GitHub's signed note that says which repository and branch is running. Null outside GitHub. */
export async function pass(): Promise<string | null> {
  const { ACTIONS_ID_TOKEN_REQUEST_URL: url, ACTIONS_ID_TOKEN_REQUEST_TOKEN: word } = process.env; if (!url || !word) return null;
  return ((await (await fetch(`${url}&audience=${encodeURIComponent(SITE)}`, { headers: { authorization: `Bearer ${word}` }, signal: AbortSignal.timeout(20_000) })).json()) as { value: string }).value;
}
/** One question to the site as our own job. The free server may be asleep, so it gets time to wake up. */
export async function site<T>(path: string): Promise<T | null> {
  const p = await pass(); if (!p) return null;
  const r = await fetch(`${SITE}${path}`, { headers: { authorization: `Bearer ${p}` }, signal: AbortSignal.timeout(90_000) }); if (!r.ok) throw new Error(`the site said ${r.status}`);
  return r.json() as Promise<T>;
}
/** True when there is a key. Without one everything goes on with the free limit. */
export async function bringKey(): Promise<boolean> {
  if (!keyed()) for (let i = 0; i < 3; i++) try { const x = await site<{ key: string | null }>('/api/robot/key'); if (x?.key) useKey(x.key); break; } catch (e) { console.log(`The site did not give the key: ${e instanceof Error ? e.message : 'no answer'}`); }
  console.log(keyed() ? 'With the paid key' : 'Without a key: the free limit'); return keyed();
}
