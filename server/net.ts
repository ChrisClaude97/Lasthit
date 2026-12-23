/** What other websites answer is never read without a limit: a huge or endless page would fill the server's memory. */
export const PAGE = 3_000_000, SMALL = 512_000;
/** `cut`: a longer page is read up to the limit. Without it, a longer answer is an error. */
export async function text(r: Response, max: number, cut = false): Promise<string> {
  if (!cut && Number(r.headers.get('content-length') ?? 0) > max) { await r.body?.cancel().catch(() => {}); throw new Error('too big'); }
  if (!r.body) return '';
  const from = r.body.getReader(), parts: Uint8Array[] = []; let size = 0;
  for (;;) {
    const { done, value } = await from.read(); if (done) break;
    size += value.length;
    if (size > max) { await from.cancel().catch(() => {}); if (!cut) throw new Error('too big'); parts.push(value.subarray(0, value.length - (size - max))); break; }
    parts.push(value);
  }
  return Buffer.concat(parts).toString('utf8');
}
export const json = async <T = any>(r: Response, max = SMALL): Promise<T> => JSON.parse(await text(r, max)) as T;

/**
 * Counts in memory, for questions so cheap that writing each one in the database would cost more than answering it.
 * Everything that is worth something (signing in, codes, emails, publishing) is counted in the database instead.
 */
export function brake(now: () => number) {
  const seen = new Map<string, { from: number; n: number }>();
  return (key: string, max: number, ms = 60_000): boolean => {
    const t = now(), x = seen.get(key);
    if (seen.size > 20_000) for (const [k, v] of seen) if (t - v.from > 60_000) seen.delete(k);
    if (seen.size > 40_000) seen.clear();
    if (!x || t - x.from >= ms) { seen.set(key, { from: t, n: 1 }); return true; }
    return ++x.n <= max;
  };
}
