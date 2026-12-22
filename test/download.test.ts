import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { APP_NAME, SNAPSHOT_URL } from '../src/config';
import { download, due, keep, kept, type Storage } from '../src/download';
import type { Snapshot } from '../src/types';

const now: Snapshot = readJson('src/data/snapshot.json'), HOUR = 3600, T = now.generatedAt;
const later = (s: Partial<Snapshot> = {}): Snapshot => ({ ...now, generatedAt: T + 24 * HOUR, ...s });
const site = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
/** Like Android: a saved text over 2 MB can't be read back. */
const phone = () => { const m = new Map<string, string>(); return { m, db: { getItem: async (k) => { const v = m.get(k) ?? null; if (v && v.length > 2_000_000) throw new Error('Row too big'); return v; }, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) } as Storage }; };

test('a phone asks for new data after 20 hours, then at most once an hour', () => {
  assert.equal(due(now, T + 19 * HOUR, 0), false);
  assert.equal(due(now, T + 21 * HOUR, 0), true);
  assert.equal(due(now, T + 21 * HOUR, T + 20.5 * HOUR), false);
  assert.equal(due(now, T + 21.6 * HOUR, T + 20.5 * HOUR), true);
});
test('newer data of the same patch is taken, the same data is not', async () => {
  assert.equal((await download('x', now, site(later()))).next?.generatedAt, T + 24 * HOUR);
  assert.deepEqual(await download('x', now, site(now)), {});
});
test('data of another patch is never used: it asks for an app update', async () => {
  const other = later({ patch: { ...now.patch, id: '9.99' } });
  assert.deepEqual(await download('x', now, site(other)), { patch: '9.99' });
  const { db } = phone(); await keep(db, other);
  assert.equal(await kept(db, now), null);
});
test('a broken or missing file is refused', async () => {
  await assert.rejects(download('x', now, site({ schema: 1 })));
  await assert.rejects(download('x', now, site(later(), false)));
});
test('data is saved for offline use, even over 2 MB, and the older copy is removed', async () => {
  const { db, m } = phone(), big = later({ pad: 'ñ'.repeat(2_500_000) } as Partial<Snapshot>);
  await keep(db, big); assert.deepEqual(await kept(db, now), big);
  const next = later({ generatedAt: T + 48 * HOUR }); await keep(db, next);
  assert.deepEqual(await kept(db, now), next);
  assert.ok([...m.keys()].every((k) => k === 'lh.snapshot' || k.includes(String(next.generatedAt))));
});
test('a save cut short never replaces the good copy, and an updated app prefers its own newer data', async () => {
  const { db, m } = phone(), good = later(); await keep(db, good);
  let left = 1; const cut: Storage = { ...db, setItem: async (k, v) => { if (!left--) throw new Error('closed'); m.set(k, v); } };
  await assert.rejects(keep(cut, later({ generatedAt: T + 48 * HOUR })));
  assert.deepEqual(await kept(db, now), good);
  assert.equal(await kept(db, later({ generatedAt: T + 72 * HOUR })), null);
});
test('the app is called LastHit everywhere, and phones look in the right repository', () => {
  const app = readJson('app.json').expo;
  assert.deepEqual([APP_NAME, app.name, app.slug, app.ios.bundleIdentifier, app.android.package, readJson('package.json').name], ['LastHit', 'LastHit', 'lasthit', 'app.lasthit.guide', 'app.lasthit.guide', 'lasthit']);
  assert.equal(SNAPSHOT_URL, 'https://raw.githubusercontent.com/ChrisClaude97/Lasthit/main/src/data/snapshot.json');
  const old = new RegExp(['gan', 'keo'].join(''), 'i');
  for (const dir of ['.', 'src', 'src/hero', 'src/screens', 'pipeline', 'scripts', 'test', '.github/workflows']) for (const f of readdirSync(dir, { withFileTypes: true })) if (f.isFile()) assert.ok(!old.test(readFileSync(`${dir}/${f.name}`, 'utf8')), `${dir}/${f.name}`);
});
