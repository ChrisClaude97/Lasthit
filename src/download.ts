import { REFRESH_HOURS } from './config';
import type { Snapshot } from './types';

/** The daily data on the phone: when to ask for it, what to accept, and how to keep it. No React here, so tests can run it. */
export interface Storage { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>; removeItem(k: string): Promise<void> }
const KEY = 'lh.snapshot', PART = 500_000, HOUR = 3600;

export const valid = (s: any): s is Snapshot =>
  s?.schema === 2 && !!s.patch?.id && s.generatedAt > 0 && Object.keys(s.heroes ?? {}).length > 100;

/** Only when the data is old, and at most once an hour while the new one isn't out yet. Times in seconds. */
export const due = (s: Snapshot, now: number, lastTry: number) => now - s.generatedAt >= HOUR * REFRESH_HOURS && now - lastTry >= HOUR;

/**
 * `next` is newer data for the patch this app was built for. Data of another patch is never used, because the hero facts
 * inside the app would not match it: `patch` then says which one is out, and the person needs an app update.
 */
export async function download(url: string, current: Snapshot, get: typeof fetch = fetch): Promise<{ next?: Snapshot; patch?: string }> {
  const res = await get(url), s = await res.json();
  if (!res.ok || !valid(s)) throw new Error('bad snapshot');
  if (s.generatedAt <= current.generatedAt) return {};
  return s.patch.id === current.patch.id ? { next: s } : { patch: s.patch.id };
}

const index = async (db: Storage): Promise<{ at: number; n: number } | null> => JSON.parse((await db.getItem(KEY)) ?? 'null');
/** In parts, because Android can't read back one saved text over 2 MB. The index goes last: a save cut short keeps the old data. */
export async function keep(db: Storage, s: Snapshot) {
  const old = await index(db).catch(() => null), text = JSON.stringify(s), n = Math.ceil(text.length / PART);
  for (let i = 0; i < n; i++) await db.setItem(`${KEY}.${s.generatedAt}.${i}`, text.slice(i * PART, (i + 1) * PART));
  await db.setItem(KEY, JSON.stringify({ at: s.generatedAt, n }));
  if (old && old.at !== s.generatedAt) for (let i = 0; i < old.n; i++) await db.removeItem(`${KEY}.${old.at}.${i}`);
}
/** The saved data, only if it is newer than the bundled one and from the same patch. */
export async function kept(db: Storage, bundled: Snapshot): Promise<Snapshot | null> {
  try {
    const at = await index(db);
    if (!at || at.at <= bundled.generatedAt) return null;
    const parts = await Promise.all(Array.from({ length: at.n }, (_, i) => db.getItem(`${KEY}.${at.at}.${i}`)));
    const s = JSON.parse(parts.join(''));
    return valid(s) && s.patch.id === bundled.patch.id ? s : null;
  } catch { return null; }
}
