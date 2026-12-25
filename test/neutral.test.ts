/** Neutral items: what the files say of each tier, what the matches say of each hero and position, and that every page and guide that names them says the truth. */
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import test from 'node:test';
import { MIN } from '../src/config';
import { readJson } from '../pipeline/files';
import { chosen, neutralsIn, packed, unlisted, tierOf } from '../pipeline/neutral';
import { pack, crafted, type More, type Parsed } from '../pipeline/parsed';
import { pile } from '../pipeline/pile';
import type { Notes, Snapshot } from '../src/types';

const notes: Notes = readJson('src/data/notes.json'), snap: Snapshot = readJson('src/data/snapshot.json'), tiers = notes.neutral!.tiers, key = (t: number, i = 0) => tiers[t].items[i].k;

test('what a player crafts is read by tier: the last one of each, and the ones who kept the item from before', () => {
  assert.equal(packed(undefined), undefined); assert.equal(packed(null), ''); assert.equal(packed([{ time: 533, item_neutral: 'brick', item_neutral_enhancement: 'enhancement_brawny' }, { time: 1900, item_neutral_enhancement: 'enhancement_vital' }]), '533:brick:brawny,1900::vital');
  const [a, a2, b, c] = [key(0), key(0, 1), key(1), key(2)];
  assert.deepEqual(chosen(`500:${a}:brawny,1000:${b}:vital,2000:${c}:quickened`, tiers), [[a, 'brawny'], [b, 'vital'], [c, 'quickened'], undefined]);
  assert.deepEqual(chosen(`500:${a}:brawny,700:${a2}:vital`, tiers), [[a2, 'vital'], undefined, undefined, undefined], 'the last one of a tier counts');
  assert.deepEqual(chosen(`500:${a}:brawny,1000::vital,1900:${c}:quickened`, tiers), [[a, 'brawny'], ['', 'vital'], [c, 'quickened'], undefined], 'without an item, the one from before was kept');
  assert.deepEqual(chosen(`500:${a}:brawny,600::vital`, tiers), [[a, 'vital'], undefined, undefined, undefined], 'before the minute of the next tier it is still this one');
  assert.deepEqual(chosen('', tiers), [undefined, undefined, undefined, undefined]);
  // The log's other name for one of them, and what is left of a broken one.
  assert.deepEqual(chosen('1000:guardian_shell:vital,3100:divine_regalia:manic,3300:divine_regalia_broken:manic', tiers).map((x) => x?.[0]), [undefined, 'defiant_shell', undefined, 'divine_regalia']);
  assert.deepEqual(unlisted('1000:guardian_shell:vital,3300:divine_regalia_broken:manic,5:made_up:vital,6::vital', tierOf(tiers)), ['made_up']);
});
test('a hero in one position: every tier with its games, and no list below the minimum', () => {
  const [a, b, c] = [key(0), key(0, 1), key(1)], game = (neu: string | null, won = true) => ({ neu, won });
  const list = [...Array.from({ length: 20 }, () => game(`500:${a}:brawny,1000:${c}:vital`)), ...Array.from({ length: 11 }, (_, i) => game(`500:${b}:vital`, i < 4)), game(null)], x = neutralsIn(list, tiers, 30)!;
  assert.equal(x.n, 31, 'the game without the log is not counted'); assert.deepEqual(x.t[0], { n: 31, l: [[a, 20, 20], [b, 11, 4]], e: [['enhancement_brawny', 20], ['enhancement_vital', 11]] });
  assert.deepEqual(x.t.slice(1), [{ n: 20 }, { n: 0 }, { n: 0 }]); assert.equal(neutralsIn([game(null)], tiers, 30), undefined, 'without the log nothing is said');
  const kept = neutralsIn(Array.from({ length: 30 }, (_, i) => game(i < 10 ? `500:${a}:brawny,1000::vital` : `500:${a}:brawny,1000:${c}:vital`)), tiers, 30)!; assert.deepEqual([kept.t[1].n, kept.t[1].kept, kept.t[1].l], [30, 10, [[c, 20, 20]]]);
});
test('a match read twice counts once, and the one with the neutral items stays', () => {
  const dir = mkdtempSync(`${tmpdir()}/pile-`), more = (neu?: string) => [1, 1, 1, [], [], [], 0, {}, 0, 0, 0, 0, 0, 0, 0, 0, {}, '', ...(neu === undefined ? [] : [null, null, null, neu])] as unknown as More, match = (neu?: string): Parsed => [7, 1000, 2000, 1, 80, Array.from({ length: 10 }, (_, i) => [i + 1, 1, 1, '', '', 0, 0, 0, more(neu)] as Parsed[5][number])];
  assert.deepEqual([crafted(match()), crafted(match('')), crafted(match('500:brick:vital'))], [false, true, true]);
  for (const [first, second] of [[match('5:brick:vital'), match()], [match(), match('5:brick:vital')]]) { writeFileSync(`${dir}/7.42-2026-12-24-00.gz`, pack([first])); writeFileSync(`${dir}/7.42-2026-12-25-00.gz`, pack([second])); const got = pile('7.42', 0, dir)!; assert.equal(got.length, 1); assert.ok(crafted(got[0])); }
});
test('neutral items of every hero and position: each one of its own tier, and nothing said below the minimum', () => {
  let told = 0; const all = tiers.map((t) => new Set(t.items.map((x) => x.k))), extras = tiers.map((t) => new Set(t.extra.map((x) => x.k)));
  for (const [id, h] of Object.entries(snap.heroes)) for (const [side, by] of [['ranked', h.rk?.by], ['pro', h.by]] as const) for (const [pos, d] of Object.entries(by ?? {})) {
    const at = `${id} ${side} ${pos}`; if (!d.neu) continue; assert.equal(d.neu.t.length, tiers.length, at); assert.ok(d.neu.n <= d.n, at);
    d.neu.t.forEach((t, i) => {
      assert.equal(!!t.l, t.n >= MIN.neutral, `${at}: tier ${i + 1} with ${t.n} games`); if (!t.l) return; told++;
      assert.ok(t.l.length > 0 && t.l.every(([k, n, w]) => all[i].has(k) && n > 0 && w <= n), `${at}: tier ${i + 1}`); assert.ok(t.e!.every(([k, n]) => extras[i].has(k) && n <= t.n), `${at}: tier ${i + 1}`);
      assert.ok((t.kept ?? 0) + t.l.reduce((a, x) => a + x[1], 0) <= t.n, at);
    });
  }
  if (snap.generatedAt > Date.UTC(2026, 11, 26) / 1000) assert.ok(told > 100, String(told));
});
