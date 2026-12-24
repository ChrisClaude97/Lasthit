import assert from 'node:assert/strict';
import test from 'node:test';
import { dropTester } from '../server/once';
import { memory } from './server';

const NOW = new Date('2026-12-24T01:00:00Z');
async function people() {
  const db = await memory(), add = async (name: string, owner = false) => (await db.q<{ id: number }>("insert into users (name, key, email, pass, owner, created_at, seen_at) values ($1, $2, $3, 'x', $4, $5, $5) returning id", [name, name.toLowerCase(), `${name}@people.example`, owner, NOW]))[0].id;
  const boss = await add('Boss', true), tester = await add('Tester'), other = await add('Other'), [g] = await db.q<{ id: number }>("insert into guides (user_id, hero, pos, title, body, lang, patch, likes, state, created_at, updated_at) values ($1, 2, 3, 'Axe', 'x', 'es', '7.42', 1, 'live', $2, $2) returning id", [other, NOW]);
  await db.q('insert into likes (user_id, guide_id, at) values ($1, $2, $3)', [tester, g.id, NOW]);
  for (const u of [tester, other]) await db.q("insert into comments (guide_id, user_id, body, state, at) values ($1, $2, 'hola', 'live', $3)", [g.id, u, NOW]);
  return { db, boss, tester, other, guide: g.id };
}
test('the test account goes with its comments and likes, and nobody else loses anything', async () => {
  const { db, guide } = await people(); assert.match((await dropTester(db, 'tester'))!, /^Test account Tester deleted\. It held: guides 0, comments 1, likes 1,/);
  assert.deepEqual((await db.q<{ name: string }>('select name from users order by id')).map((u) => u.name), ['Boss', 'Other']); assert.equal((await db.q('select 1 from comments')).length, 1); assert.equal((await db.q<{ likes: number }>('select likes from guides where id = $1', [guide]))[0].likes, 0);
  assert.equal(await dropTester(db, 'tester'), null);
});
test('it stays if it holds something the owner did not name, and the owner can never be deleted', async () => {
  const { db, tester } = await people(); assert.match((await dropTester(db, 'other'))!, /NOT deleted.*guides 1/); assert.match((await dropTester(db, 'boss'))!, /NOT deleted/);
  await db.q('update users set dota = 5 where id = $1', [tester]); assert.match((await dropTester(db, 'tester'))!, /NOT deleted.*steam 1/); assert.equal((await db.q('select 1 from users')).length, 3);
});
