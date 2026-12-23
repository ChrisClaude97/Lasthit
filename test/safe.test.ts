import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { emptyBuild } from '../src/creators';
import { draftKey, readDraft, readLinks, sameDraft, type Draft } from '../src/creators/draft';
import { pickPos } from '../src/pick';
import { bracketMatches, meta, positions } from '../src/stats';
import type { Data } from '../src/types';
import { BIG, blend, fill, isLight, lighten, markOf, whole, type Big } from '../src/whole';

const file = (n: string) => readJson(`src/data/${n}.json`), data: Data = { snapshot: file('snapshot'), static: file('static'), previous: file('previous'), notes: file('notes'), status: file('status') }, facts = { heroes: data.static.heroes, items: data.static.items };
const id = (k: string) => facts.heroes.find((h) => h.key === k)!.id;

test('a good draft comes back exactly as it was', () => {
  const d: Draft = { hero: id('axe'), pos: 3, title: 'Guía con espacios', body: 'Uno\n\nDos', videos: ['https://youtu.be/dQw4w9WgXcQ', ''], build: { ...emptyBuild(), order: 'EQE', tal: [0, null, 1, null], items: { ...emptyBuild().items, core: ['blink'] } }, lang: 'en', at: 123 };
  assert.deepEqual(readDraft(JSON.stringify(d), facts), d); assert.ok(sameDraft(d, { ...d, title: ' Guía con espacios ' })); assert.ok(!sameDraft(d, { ...d, body: 'Uno' }));
  const swaps = [{ k: 'item' as const, x: 'blade_mail', vs: [14, 'phys' as const], why: 'Con su motivo ' }, { k: 'max' as const, x: '', vs: [], why: '' }], e: Draft = { ...d, build: { ...d.build, swaps } };
  assert.deepEqual(readDraft(JSON.stringify(e), facts), e, 'half-written variants come back too'); assert.ok(!sameDraft(d, e));
  assert.deepEqual(readDraft(JSON.stringify({ ...d, build: { ...d.build, swaps: [5, { k: 'item', x: 'gone', vs: 'x' }] } }), facts)!.build.swaps, [{ k: 'item', x: '', vs: [], why: '' }]);
});
test('a damaged draft gives back what can be read, or nothing, and never an error', () => {
  for (const x of [null, '', '{{{', '[]', '"x"', '5', 'null', 'true', '{}', '{"title":5,"body":[1]}']) assert.equal(readDraft(x, facts), null, String(x));
  const read = (x: object) => readDraft(JSON.stringify({ title: 'Mi guía', ...x }), facts)!;
  for (const x of [{ hero: 'x' }, { hero: 99999 }, { hero: id('axe'), build: 7 }, { hero: id('axe'), build: { items: null, order: [1], tal: 'x' } }, { hero: id('axe'), build: { items: { core: [1, 'no_such_item', '__proto__', 'constructor'] }, tal: [5, 5, 5], order: 'RRRRRR' } }, { pos: 9, videos: { a: 1 }, lang: 'fr', at: 'x' }]) {
    const d = read(x); assert.equal(d.title, 'Mi guía'); assert.deepEqual(d.build, emptyBuild(), JSON.stringify(x)); assert.ok(d.pos === 0 && d.videos.length >= 1 && d.videos.every((v) => typeof v === 'string') && d.lang === 'es' && d.at === 0);
  }
  const old = readDraft(JSON.stringify({ heroId: id('pudge'), pos: 4, title: 'De antes', body: 'x', videos: ['https://youtu.be/dQw4w9WgXcQ'], build: emptyBuild(), guideLang: 'en' }), facts)!; assert.deepEqual([old.hero, old.pos, old.lang], [id('pudge'), 4, 'en'], 'drafts written before this version still open');
  assert.deepEqual([readLinks(null), readLinks('{'), readLinks('[1,"a",""]')], [[], [], ['a']]);
});
test('each person and each guide has its own draft', () => { assert.equal(new Set([draftKey('Ana'), draftKey('Luis'), draftKey('Ana', 7), draftKey('Ana', 8), draftKey(undefined)]).size, 5); assert.equal(draftKey('Ana', 7), draftKey('ana', 7)); });

test('the first part of the data is small and says exactly the same on the front page and in the hero list', () => {
  const light = lighten(data), size = (x: unknown) => JSON.stringify(x).length; assert.ok(!whole(light) && whole(data)); assert.ok(size(light) < 0.2 * size(data), `${size(light)} of ${size(data)}`);
  for (const b of ['all', '1', '7']) { assert.deepEqual(meta(light.snapshot, b), meta(data.snapshot, b)); assert.equal(bracketMatches(light.snapshot, b), bracketMatches(data.snapshot, b)); }
  for (const h of facts.heroes) { assert.deepEqual(pickPos(light.snapshot, light.previous, h.id), pickPos(data.snapshot, data.previous, h.id), h.name); assert.deepEqual(positions(light.snapshot.heroes[h.id]), positions(data.snapshot.heroes[h.id])); }
  assert.deepEqual([light.snapshot.sources, light.snapshot.generatedAt, light.previous.source, light.status, light.static], [data.snapshot.sources, data.snapshot.generatedAt, data.previous.source, data.status, data.static]);
});
test('the rest completes it, and a piece of another day is refused', async () => {
  const light = lighten(data), read = async (n: Big) => data[n], full = await fill(light, [read]); assert.ok(whole(full)); for (const n of BIG) assert.equal(full[n], data[n]);
  const other = async (n: Big) => (n === 'snapshot' ? { ...data.snapshot, generatedAt: 5 } : { ...data[n], v: 'other' }), broken = async () => { throw new Error('x'); };
  await assert.rejects(fill(light, [other, broken, async () => null, async (n) => light[n]])); assert.ok(whole(await fill(light, [other, broken, read])), 'the next source is tried');
  const had = { ...data, notes: { ...data.notes, v: 'other' } }, mixed = blend(light, had); assert.deepEqual(BIG.map((n) => isLight(mixed[n])), [false, false, true]); assert.equal(markOf('notes', mixed.notes), data.notes.v);
  assert.equal(blend(data, light).snapshot, data.snapshot, 'what is complete is never replaced by a part');
});
