import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drafted, ended, phaseOfPick, readEnd, starting } from '../pipeline/ending';

const picks = (l: number[]) => l.map((hero_id, order) => ({ is_pick: true, hero_id, order })), ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

test('how a match ended is kept in one short text and read back whole', () => {
  const p = { kills: 9, deaths: 6, assists: 14, last_hits: 1016, net_worth: 43074, aghanims_scepter: 1, aghanims_shard: 0, moonshard: 1, item_0: 116, item_1: 208, item_2: 0, item_3: 0, item_4: 139, item_5: 0,
    purchase_log: [{ key: 'tango', time: -89 }, { key: 'branches', time: -89 }, { key: 'branches', time: -80 }, { key: 'recipe_x', time: -5 }, { key: 'ward_observer', time: -5 }, { key: 'boots', time: 40 }] };
  assert.deepEqual(readEnd(ended(p, 4)!), { k: 9, d: 6, a: 14, cs: 1016, nw: 43074, pick: 4, bag: [116, 208, 139], extra: 5, start: 'branches*2,tango' });
  // Nothing is made up: without one of the numbers there is no line at all.
  assert.equal(ended({ ...p, kills: null }), null); assert.equal(readEnd(ended(p)!).pick, -1); assert.equal(starting([]), '');
});
test('a draft counts only when it names the ten heroes once each', () => {
  assert.equal(drafted(picks([...ten].reverse()), ten).get(10), 0);
  for (const bad of [picks(ten.slice(1)), picks([1, 1, ...ten.slice(2)]), picks([11, ...ten.slice(1)]), picks([...ten, 11]), null]) assert.equal(drafted(bad, ten).size, 0);
  assert.deepEqual([0, 3, 4, 7, 8, 9, -1].map((x) => phaseOfPick(x, false)), [0, 0, 1, 1, 2, 2, -1]); assert.deepEqual([0, 1, 2, 7, 8, 9].map((x) => phaseOfPick(x, true)), [0, 0, 1, 1, 2, 2]);
});
