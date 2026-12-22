import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { APP_NAME, DATA_URL } from '../src/config';
import { coherent, download, due, keep, kept, newer, type Storage } from '../src/download';
import type { Data } from '../src/types';

const file = (n: string) => readJson(`src/data/${n}.json`), HOUR = 3600;
const now: Data = { snapshot: file('snapshot'), static: file('static'), previous: file('previous'), notes: file('notes'), status: file('status') }, T = now.snapshot.generatedAt, P = now.snapshot.patch.id;
/** Tomorrow's data of the same patch. */
const later = (h = 24, pad = ''): Data => ({ ...now, snapshot: { ...now.snapshot, generatedAt: T + h * HOUR, ...(pad ? { pad } : {}) }, status: { ...now.status, checkedAt: now.status.checkedAt + h * HOUR, at: T + h * HOUR } });
/** A whole new patch: every file changes together. */
const next = (h = 48): Data => {
  const d = later(h), latest = '99.1a', id = '99.1';
  return {
    snapshot: { ...d.snapshot, patch: { id, latest, since: T }, set: { static: 'new-static', previous: 'new-prev' } }, static: { ...now.static, v: 'new-static', patch: latest },
    previous: { ...now.previous, v: 'new-prev', patch: P, fills: id }, notes: { ...now.notes, v: 'new-notes', patch: id }, status: { ...d.status, patch: id, notes: 'new-notes', live: { ...d.status.live, id, latest } },
  };
};
const site = (d: Partial<Record<keyof Data, unknown>>) => { const asked: string[] = []; return { asked, get: (async (url: string) => { const n = url.replace('x/', '').replace('.json', '') as keyof Data; asked.push(n); return { ok: n in d, status: n in d ? 200 : 404, json: async () => structuredClone(d[n]) }; }) as unknown as typeof fetch }; };
/** Like Android: a saved text over 2 MB can't be read back. */
const phone = () => { const m = new Map<string, string>(); const db: Storage = { getItem: async (k) => { const v = m.get(k) ?? null; if (v && v.length > 2_000_000) throw new Error('Row too big'); return v; }, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) }; return { m, db }; };

test('a phone looks at most once an hour', () => { assert.equal(due(T + 59 * 60, T), false); assert.equal(due(T + HOUR, T), true); });
test('patch numbers compare as numbers', () => { assert.ok(newer('7.43', '7.42') && newer('7.100', '7.99') && newer('8.0', '7.99') && !newer('7.42', '7.42') && !newer('7.42a', '7.42')); });
test('with nothing new it reads one small file and changes nothing', async () => {
  const s = site(now); assert.deepEqual(await download('x/', now, s.get), {}); assert.deepEqual(s.asked, ['status']);
});
test('new data of the same patch: only the numbers are downloaded', async () => {
  const s = site(later()), r = await download('x/', now, s.get);
  assert.equal(r.next!.snapshot.generatedAt, T + 24 * HOUR); assert.equal(r.next!.static, now.static); assert.deepEqual(s.asked, ['status', 'snapshot']);
});
test('a new patch arrives whole, with no app update', async () => {
  const s = site(next()), r = await download('x/', now, s.get);
  assert.deepEqual([r.next!.snapshot.patch.id, r.next!.static.patch, r.next!.previous.fills, r.next!.previous.patch, r.next!.notes.patch], ['99.1', '99.1a', '99.1', P, '99.1']);
  assert.ok(coherent(r.next!)); assert.deepEqual(s.asked.sort(), ['notes', 'previous', 'snapshot', 'static', 'status']);
});
test('files of two patches are never used together', async () => {
  // The server still hands out one old file: the label changes at once, the numbers wait.
  for (const old of ['static', 'previous'] as const) {
    const r = await download('x/', now, site({ ...next(), [old]: now[old] }).get);
    assert.equal(r.next!.snapshot, now.snapshot, old); assert.equal(r.next!.static, now.static); assert.equal(r.next!.status.live.id, '99.1');
  }
  for (const bad of [{ ...next(), static: now.static }, { ...next(), previous: now.previous }, { ...now, snapshot: next().snapshot }]) assert.ok(!coherent(bad));
});
test('a detected patch with no data yet only changes the labels', async () => {
  const d = { ...now, status: { ...now.status, checkedAt: now.status.checkedAt + HOUR, wait: 'facts' as const, live: { ...now.status.live, id: '99.1', latest: '99.1', pro: 0 } } };
  const r = await download('x/', now, site(d).get);
  assert.equal(r.next!.snapshot, now.snapshot); assert.ok(newer(r.next!.status.live.id, r.next!.snapshot.patch.id));
});
test('data made for a newer app asks for an app update and leaves the numbers alone', async () => {
  const d = later(), r = await download('x/', now, site({ ...d, snapshot: { ...d.snapshot, schema: 3 } }).get);
  assert.ok(r.app); assert.equal(r.next!.snapshot, now.snapshot);
});
test('a broken, missing or older status file is refused', async () => {
  await assert.rejects(download('x/', now, site({}).get)); await assert.rejects(download('x/', now, site({ status: { schema: 9 } }).get));
  assert.deepEqual(await download('x/', later(), site(now).get), {});
});
test('data is saved for offline use, even over 2 MB, and older copies are removed', async () => {
  const { db, m } = phone(), big = later(24, 'ñ'.repeat(2_500_000));
  await keep(db, big); assert.deepEqual(await kept(db, now), big);
  const patch = next(); await keep(db, patch); assert.deepEqual(await kept(db, now), patch);
  const ids = [String(patch.snapshot.generatedAt), String(patch.status.checkedAt), 'new-static', 'new-prev', 'new-notes']; assert.ok([...m.keys()].every((k) => k === 'lh.data' || ids.some((id) => k.includes(id))), [...m.keys()].join());
});
test('a save cut short never replaces the good copy, and an updated app prefers its own newer data', async () => {
  const { db, m } = phone(), good = later(); await keep(db, good);
  for (const stop of [1, 3, 5]) { let left = stop; const cut: Storage = { ...db, setItem: async (k, v) => { if (!left--) throw new Error('closed'); m.set(k, v); } }; await assert.rejects(keep(cut, next())); assert.deepEqual(await kept(db, now), good); }
  assert.equal(await kept(db, next(72)), null); assert.equal(await kept(phone().db, now), null);
});
test('a damaged file on the phone falls back to the data inside the app', async () => {
  const { db, m } = phone(); await keep(db, next()); m.set([...m.keys()].find((k) => k.includes('new-static'))!, '{"broken":');
  assert.equal((await kept(db, now))!.snapshot, now.snapshot);
});
test('the app is called LastHit everywhere, and phones look in the right repository', () => {
  const app = readJson('app.json').expo;
  assert.deepEqual([APP_NAME, app.name, app.slug, app.ios.bundleIdentifier, app.android.package, readJson('package.json').name], ['LastHit', 'LastHit', 'lasthit', 'app.lasthit.guide', 'app.lasthit.guide', 'lasthit']);
  assert.equal(DATA_URL, 'https://raw.githubusercontent.com/ChrisClaude97/Lasthit/main/src/data/');
  const old = new RegExp(['gan', 'keo'].join(''), 'i');
  for (const dir of ['.', 'src', 'src/hero', 'src/screens', 'src/creators', 'server', 'pipeline', 'scripts', 'test', '.github/workflows']) for (const f of readdirSync(dir, { withFileTypes: true })) if (f.isFile() && !f.name.endsWith('.tmp.ts')) assert.ok(!old.test(readFileSync(`${dir}/${f.name}`, 'utf8')), `${dir}/${f.name}`);
});
