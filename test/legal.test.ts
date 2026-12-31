import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AGE } from '../server/app';
import { SCHEMA } from '../server/db';
import { strings } from '../src/i18n';
import { DOCS, LEGAL, SINCE } from '../src/legal';
import { pageOf } from '../src/nav';
import { createPush, type News } from '../server/push';
import { BOSS, DAYS, facts, guide, ORIGIN, start } from './server';

const all = (lang: 'es' | 'en', doc: (typeof DOCS)[number]) => LEGAL[lang][doc].parts.flatMap((x) => [x.h, ...x.p]).join(' ');
test('the four legal texts are complete and say the same in both languages', () => {
  for (const d of DOCS) { assert.deepEqual(LEGAL.es[d].parts.map((x) => x.p.length), LEGAL.en[d].parts.map((x) => x.p.length), d); assert.ok(LEGAL.es[d].parts.every((x, i) => x.h !== LEGAL.en[d].parts[i].h)); assert.deepEqual(all('es', d).match(/\d+/g), all('en', d).match(/\d+/g), `${d}: same numbers`); assert.deepEqual(pageOf(`https://x.example/${d}`), { k: 'legal', doc: d }); }
  assert.match(SINCE, /^\d{4}-\d\d-\d\d$/);
  for (const lang of ['es', 'en'] as const) { assert.match(all(lang, 'about'), /Valve/); assert.match(all(lang, 'about'), /opendota\.com/); assert.match(strings[lang].legal, /Valve/); assert.match(strings[lang].credit, /OpenDota/); assert.ok(!/@|gmail/i.test(DOCS.map((d) => all(lang, d)).join(' '))); }
});
test('the privacy policy matches what the server really keeps, and for how long', async () => {
  const tables = [...SCHEMA.matchAll(/create table if not exists (\w+)/g)].map((x) => x[1]).sort();
  assert.deepEqual(tables, ['actions', 'blocks', 'comments', 'counts', 'crashes', 'devices', 'dotas', 'feedback', 'follows', 'gifts', 'guides', 'likes', 'limits', 'notices', 'pushes', 'reports', 'resets', 'sessions', 'settings', 'signups', 'steam_tries', 'subs', 'tens', 'users', 'visits'], 'a new table means reading src/legal.ts again');
  const users = /create table if not exists users \(([\s\S]*?)\n\);/.exec(SCHEMA)![1]; assert.match(users, /email text not null unique/); assert.ok(!/phone|steam|real/i.test(users)); assert.match(all('es', 'rules'), new RegExp(`esperar ${AGE / DAYS} días`));
  const days = (f: string, table: string) => Number(new RegExp(`delete from ${table} where \\w+ < \\$1[^\\n]*?now\\(\\) - (\\d+) \\* DAY`).exec(readFileSync(f, 'utf8').replace(/'delete from/g, '\ndelete from'))![1]);
  const p = all('es', 'privacy'), said: [string, string, string][] = [['server/app.ts', 'visits', 'a los N días'], ['server/app.ts', 'notices', 'Los avisos: N días'], ['server/app.ts', 'gifts', 'se borra a los N días'], ['server/app.ts', 'sessions', 'Las sesiones: N días'], ['server/app.ts', 'feedback', 'N días después de resolverlo'], ['server/app.ts', 'crashes', 'N días después de la última vez'], ['server/push.ts', 'pushes', 'enviadas: N días'], ['server/push.ts', 'devices', 'N días sin abrir']];
  for (const [f, t, words] of said) assert.ok(p.includes(words.replace('N', String(days(f, t)))), `${t}: ${days(f, t)}`); assert.equal(days('server/app.ts', 'actions'), 365); assert.match(p, /moderación: 1 año/);
});
test('the owner summary counts everybody but the owner, and nobody else can read it', async () => {
  const s = await start(), boss = await s.join('Jefa', { boss: true }), ana = await s.join('Ana_Test'), sum = async () => (await s.call('GET', '/api/owner/summary', boss.token)).body;
  assert.equal((await s.call('GET', '/api/owner/summary')).status, 403); assert.equal((await s.call('GET', '/api/owner/summary', ana.token)).status, 403);
  const zero = await sum(); assert.deepEqual([zero.users, zero.users_week, zero.guides, zero.creators, zero.feedback, zero.devices, zero.invited, zero.signups], [1, 1, 0, 0, 0, 0, 0, true]); assert.ok(Object.entries(zero).every(([k, v]) => k === 'mail' || typeof v === 'number' || typeof v === 'boolean'));
  await s.join('Beto_Test', { from: 'Ana_Test' }); assert.equal((await s.call('POST', '/api/guides', ana.token, guide())).status, 200); await s.call('POST', '/api/feedback', null, { kind: 'idea', text: 'Una idea de prueba', lang: 'es' });
  await createPush({ app: s.app, origin: ORIGIN, heroes: () => facts.heroes, news: () => ({}) as News }); await s.call('PUT', '/api/push', null, { token: 'ExponentPushToken[test-phone]', lang: 'es', tz: 'America/Bogota', fav: [2], patch: true, creators: true, mine: true, quiet: [22, 8] });
  const one = await sum(); assert.deepEqual([one.users, one.invited, one.guides, one.guides_week, one.creators, one.feedback, one.devices], [2, 1, 1, 1, 1, 1, 1]);
  s.later(40 * DAYS); const old = await sum(); assert.deepEqual([old.users, old.users_week, old.guides, old.guides_week, old.creators], [2, 0, 1, 0, 0]);
  const [f] = (await s.call('GET', '/api/owner/feedback', boss.token)).body.list; await s.call('POST', `/api/owner/feedback/${f.id}`, boss.token, { done: true }); await s.app.tidyUp(); assert.equal((await s.call('GET', '/api/owner/feedback', boss.token)).body.list.length, 1);
  s.later(91 * DAYS); await s.app.tidyUp(); assert.equal(Number((await s.db.q('select count(*) n from feedback'))[0].n), 0, 'solved messages go after 90 days');
  assert.equal((await s.call('GET', '/api/owner/summary', (await s.call('POST', '/api/login', null, { email: BOSS, password: 'a long password' })).body.token)).body.users, 2);
});

test('a failed screen is one row with its count, without anything about the person, and only the owner reads it', async () => {
  const s = await start(), boss = await s.join('Jefa', { boss: true }), ana = await s.join('Ana_Test'), bad = { page: 'write', message: 'Cannot read x of ana@prueba.example', where: 'at Write (index.js?token=abc:1:2)', on: 'web' };
  assert.equal((await s.call('POST', '/api/crash', ana.token, bad)).status, 200); assert.equal((await s.call('POST', '/api/crash', null, bad)).status, 200); assert.equal((await s.call('POST', '/api/crash', null, { page: 'x' })).status, 422); assert.equal((await s.call('GET', '/api/owner/crashes', ana.token)).status, 403);
  const { list } = (await s.call('GET', '/api/owner/crashes', boss.token)).body; assert.deepEqual(list.map((x: any) => [x.page, x.n, x.message, x.on]), [['write', 2, 'Cannot read x of [email]', 'web']]); assert.ok(!JSON.stringify(await s.db.q('select * from crashes')).match(/ana|token=abc/i));
  // No name, no key, no picture and no Steam number is kept, whatever the device sent.
  await s.call('POST', '/api/crash', null, { page: 'program', message: 'Failed C:\\Users\\Cristina\\LastHit key abcdefghij1234567890ABCD steam 76561198000000000 data:image/png;base64,iVBORw0KGgo=', where: 'at /home/cristina/app/index.js', on: 'web' });
  assert.ok(!JSON.stringify(await s.db.q('select * from crashes')).match(/Cristina|cristina|abcdefghij|76561198|iVBOR|base64/));
  s.later(31 * DAYS); await s.app.tidyUp(); assert.equal((await s.db.q('select * from crashes')).length, 0);
});
