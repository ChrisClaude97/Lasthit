import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { deathReview, deathText } from '../src/me/deaths';
import type { Mine } from '../src/ten';

const game = (x: Partial<Mine>): Mine => ({ m: 1, t: 0, d: 2400, h: 1, pos: 2, won: false, gpm: 500, lh10: 50, dead: [], buy: [], ab: [], obs: 0, sen: 0, foes: [], how: '|0', lh: [null, null], fights: [], ...x });
const big = (k: string) => k === 'bfury' || k === 'black_king_bar';

test('avoidable deaths: alone, BKB unused, item right after, again; costliest first, late on top', () => {
  const r = deathReview(game({ dead: [500, 900, 1000, 1700], how: '-nfu|0', buy: [['bfury', 960], ['black_king_bar', 850]], fights: [[990, 1030, 4, 0, 1, 1]] }), big);
  assert.equal(r.all.length, 4);
  assert.deepEqual(r.all[0].why, ['alone']);
  assert.ok(r.all[1].why.includes('bkb') && r.all[1].why.includes('item') && r.all[1].item === 'bfury');
  assert.ok(r.all[2].why.includes('again') && r.all[2].why.includes('lost'));
  assert.deepEqual(r.all[3].why, ['late']);
  assert.equal(r.avoidable.length, 3, 'late alone is costly, not counted avoidable');
  assert.equal(r.costliest[0].at, 900, 'BKB unused + item right after costs most here');
  assert.equal(r.costliest.length, 3);
});

test('no deaths, and SIN DATO when OpenDota has no fight record', () => {
  assert.deepEqual(deathReview(game({}), big).all, []);
  const r = deathReview(game({ dead: [400], how: null, fights: null }), big);
  assert.equal(r.known, false);
  assert.equal(r.avoidable.length, 0, 'nothing invented without the record');
  assert.match(deathText.es.noData, /SIN DATO/);
});

test('no 1-100 score and no build blame in the words or the screen', () => {
  const words = JSON.stringify(deathText);
  assert.doesNotMatch(words, /1-100|score de|nota de \d|puntuaci/i);
  assert.match(deathText.es.note, /Sin nota y sin culpar las compras/);
  const screen = readFileSync('src/me/LastGame.tsx', 'utf8');
  assert.match(screen, /<Deaths j=\{j\} \/>/, 'shown in the summary, not hidden');
});
