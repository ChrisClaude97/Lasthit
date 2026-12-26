import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLOOR, JOB, looking, MONTH, MOST, pace } from '../pipeline/pace';

const at = (text: string) => Date.parse(`${text}T12:00:00Z`);
/** Plays a month: each day takes what `wants` says, never more than it may. */
function month(from: string, wants: (day: number) => number, first: number[] = []) {
  const d = new Date(at(from)), days = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(), out: number[] = []; let spent = 0;
  for (let i = 1; i <= days; i++) { const may = pace(spent, Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), i, 12), first.includes(i)); out.push(Math.min(may, wants(i))); spent += out[i - 1]; }
  return { out, spent };
}
test('15 dollars a month at the very most, whatever each day wants', () => {
  assert.equal(MONTH / 10_000, 15);
  for (const m of ['2027-01-01', '2027-02-01', '2027-04-01', '2028-02-01']) for (const first of [[], [1], [12], [28], [1, 2, 3]]) assert.ok(month(m, () => Infinity, first).spent <= MONTH - JOB, `${m} ${first}`);
});
test('a normal day of January takes about 48 cents, and most of it is not spent looking', () => {
  const day = pace(0, at('2027-01-01')); assert.ok(day >= 4_600 && day <= 4_850, String(day)); assert.ok(Math.abs((day + JOB / 31) / 100 - 48) < 1);
  assert.ok(looking(day) > 2_000 && looking(day) < 2_300, String(looking(day))); assert.equal(looking(20_000), 3_000);
});
test('a day that takes more is made up on the next ones, and no day is left without reading', () => {
  const { out } = month('2027-01-01', () => Infinity, [10]); assert.ok(out[9] > 40_000); assert.ok(out[10] < out[8]); assert.ok(out.every((x) => x >= FLOOR), String(Math.min(...out)));
  const late = month('2027-01-01', () => Infinity, [30]).out; assert.ok(late.every((x) => x >= FLOOR));
});
test('what a quiet day leaves goes to the days that are left', () => {
  const { out } = month('2027-01-01', (d) => (d < 11 ? 2_000 : Infinity)); assert.ok(out[20] > 5_500); assert.ok(out.every((x) => x <= MOST));
});
