import type { Data, Notes, Snapshot, StaticData, Status } from './types';
import { BIG, isLight, markOf } from './whole';

/** The daily data on the phone: when to ask for it, what to accept, and how to keep it. No React here, so tests can run it. */
export interface Storage { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void>; removeItem(k: string): Promise<void> }
const KEY = 'lh.data', PART = 500_000, HOUR = 3600, SCHEMA = 3;
const NAMES = ['static', 'notes', 'snapshot', 'status'] as const;
type Name = keyof Data;

/** 7.42 < 7.43. The letter doesn't matter: 7.42a is the same patch. */
const rank = (id: string) => { const [a, b] = id.split('.').map((x) => parseInt(x, 10)); return a * 1000 + b; };
export const newer = (a: string, b: string) => rank(a) > rank(b);

/** The files must have been made together. Anything else is refused, so the numbers of two patches never meet. */
export const coherent = (d: Omit<Data, 'status'>) => d.snapshot?.schema === SCHEMA && d.snapshot.generatedAt > 0 && !!d.static?.v && d.snapshot.set?.static === d.static.v && d.static.patch === d.snapshot.patch.latest
  && d.static.heroes.length > 100 && d.static.heroes.every((h) => d.snapshot.heroes[h.id]);
const goodStatus = (s: any): s is Status => s?.schema === 1 && s.checkedAt > 0 && !!s.live?.id && Array.isArray(s.log);

/** The status file is small, so the phone looks once an hour at most. Times in seconds. */
export const due = (now: number, lastTry: number) => now - lastTry >= HOUR;

/**
 * Reads the status first. The big files are fetched only when there is something new, and used only all together.
 * `app`: the data is made for a newer version of the app.
 */
export async function download(base: string, now: Data, get: typeof fetch = fetch): Promise<{ next?: Data; app?: boolean }> {
  const read = async <T,>(name: Name): Promise<T> => { const res = await get(`${base}${name}.json`); if (!res.ok) throw new Error(`${name} ${res.status}`); return res.json() as Promise<T>; };
  const status = await read<Status>('status');
  if (!goodStatus(status)) throw new Error('bad status');
  // The same moment means the same data. GitHub hands out old files for some minutes, and those would undo what came with the app.
  if (status.checkedAt <= now.status.checkedAt) return {};
  let next: Data = { ...now, status };
  if (status.notes !== now.notes.v) { const notes = await read<Notes>('notes').catch(() => null); if (notes?.v === status.notes) next = { ...next, notes }; }
  if (status.at > now.snapshot.generatedAt) {
    const snapshot = await read<Snapshot>('snapshot');
    if ((snapshot.schema as number) > SCHEMA) return { next, app: true };
    const all = { ...next, snapshot, static: now.static.v === snapshot.set?.static ? now.static : await read<StaticData>('static') };
    // Right after an update the server may still hand out one old file. The label is already right; the numbers come next time.
    if (coherent(all) && snapshot.generatedAt > now.snapshot.generatedAt) next = all;
  }
  return JSON.stringify(status) === JSON.stringify(now.status) && next.snapshot === now.snapshot && next.notes === now.notes ? {} : { next };
}

/** The status with the letter of the numbers on screen, when both are of the same patch. A patch with another number keeps its own name: the pages say apart that the numbers are from the one before. */
export const oneLabel = (s: Status, snap: Snapshot): Status => (s.live.id === snap.patch.id && s.live.latest !== snap.patch.latest ? { ...s, live: { ...s.live, latest: snap.patch.latest } } : s);
const mark = (d: Data, n: Name) => (n === 'snapshot' ? String(d.snapshot.generatedAt) : n === 'status' ? String(d.status.checkedAt) : d[n].v!);
type Index = Record<Name, { id: string; n: number }>;
const index = async (db: Storage): Promise<Partial<Index>> => { try { return JSON.parse((await db.getItem(KEY)) ?? '{}'); } catch { return {}; } };
/** In parts, because Android can't read back one saved text over 2 MB. The index goes last: a save cut short keeps the old copy. */
export async function keep(db: Storage, d: Data) {
  const old = await index(db), next = { ...old }, gone: string[] = [], fresh: string[] = [];
  // A browser gives little room. What was written before it ran out goes, or it would fill the place of the drafts.
  const put = async (k: string, v: string) => { try { await db.setItem(k, v); fresh.push(k); } catch (e) { for (const x of fresh) await db.removeItem(x).catch(() => {}); throw e; } };
  for (const name of NAMES) {
    const id = mark(d, name), was = old[name]; if (was?.id === id) continue;
    const text = JSON.stringify(d[name]), n = Math.ceil(text.length / PART);
    for (let i = 0; i < n; i++) await put(`${KEY}.${name}.${id}.${i}`, text.slice(i * PART, (i + 1) * PART));
    next[name] = { id, n }; if (was) for (let i = 0; i < was.n; i++) gone.push(`${KEY}.${name}.${was.id}.${i}`);
  }
  await put(KEY, JSON.stringify(next));
  for (const k of gone) await db.removeItem(k);
  await db.removeItem('lh.snapshot').catch(() => {});
}
/** The saved copy where it is newer than what came with the app. The numbers count only if all their files fit together. */
export async function kept(db: Storage, bundled: Data): Promise<Data | null> {
  const at = await index(db);
  const read = async (name: Name) => {
    const x = at[name]; if (!x) return null; if (x.id === mark(bundled, name) && !isLight(bundled[name])) return bundled[name];
    try { return JSON.parse((await Promise.all(Array.from({ length: x.n }, (_, i) => db.getItem(`${KEY}.${name}.${x.id}.${i}`)))).join('')); } catch { return null; }
  };
  const [facts, notes, snapshot, status] = await Promise.all(NAMES.map(read)), out: Data = { ...bundled };
  if (goodStatus(status) && status.checkedAt > bundled.status.checkedAt) { out.status = status; if (notes?.v && notes.v === status.notes) out.notes = notes; }
  if (snapshot && facts && snapshot.generatedAt > bundled.snapshot.generatedAt && coherent({ snapshot, static: facts, notes: out.notes })) Object.assign(out, { snapshot, static: facts });
  // The website opens with a part of the data. What this browser already saved of the same version completes it.
  const saved = { snapshot, notes }; for (const n of BIG) if (isLight(out[n]) && saved[n] && markOf(n, saved[n]) === markOf(n, out[n])) Object.assign(out, { [n]: saved[n] });
  return out.status === bundled.status && !BIG.some((n) => out[n] !== bundled[n]) ? null : out;
}
