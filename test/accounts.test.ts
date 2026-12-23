import assert from 'node:assert/strict';
import { test } from 'node:test';
import { disposable, MAILS_A_DAY, RULES } from '../server/accounts';
import { tidyEmail } from '../server/auth';
import { STAY } from '../server/app';
import { visitor } from '../server/ip';
import { resend } from '../server/mail';
import { BOSS, DAYS, HOUR, mailOf, ORIGIN, start } from './server';

const err = (r: { status: number; body: any }) => `${r.status} ${r.body.error ?? 'ok'}`, MIN = 60_000, count = async (s: Awaited<ReturnType<typeof start>>, table: string) => Number((await s.db.q(`select count(*) n from ${table}`))[0].n);

test('there is no account until the code from the email is written', async () => {
  const s = await start(), f = s.form('Niño_Test', { email: '  Nino@People.Example ' }), a = await s.call('POST', '/api/signup', null, f);
  assert.deepEqual([a.status, a.body], [200, { pending: true, email: 'nino@people.example', wait: 60 }]); assert.equal(await count(s, 'users'), 0);
  const email = a.body.email, m = s.box[0], good = s.code(email); assert.equal(m.to, email); assert.equal(m.subject, `${good} es tu código de LastHit`); assert.match(m.html, /Last<span[^>]*>Hit/); assert.match(m.text, new RegExp(`${ORIGIN}/verify#token=`));
  assert.ok(!/clause/i.test(m.subject + m.text + m.html), 'says LastHit and nothing else');
  // The right password of a sign-up without its code goes back to the code, and a wrong one says nothing.
  assert.deepEqual((await s.call('POST', '/api/login', null, { email, password: f.password })).body, { pending: true, email, wait: 0 }); assert.equal(err(await s.call('POST', '/api/login', null, { email, password: 'other password' })), '403 wrong');
  const bad = await s.call('POST', '/api/verify', null, { email, password: f.password, code: good === '000000' ? '111111' : '000000' }); assert.deepEqual([err(bad), bad.body.left], ['403 badCode', 4]);
  assert.equal(err(await s.call('POST', '/api/verify', null, { email, password: 'not the password', code: good })), '403 wrongPass', 'reading the email is not enough');
  const ok = await s.call('POST', '/api/verify', null, { email, password: f.password, code: `${good.slice(0, 3)} ${good.slice(3)}` }); assert.equal(ok.body.me.name, 'Niño_Test'); assert.equal(ok.body.me.email, email);
  assert.equal((await s.call('GET', '/api/state', ok.body.token)).body.me.name, 'Niño_Test'); assert.equal(await count(s, 'signups'), 0);
  assert.equal(err(await s.call('POST', '/api/verify', null, { email, password: f.password, code: good })), '403 badCode', 'a code works once');
});
test('every field of the form is checked, and says which one', async () => {
  const s = await start(); await s.join('Ya_Existe');
  const all: [object, string, string][] = [[{ email: 'nada' }, 'email', 'email'], [{ email: 'a@b' }, 'email', 'email'], [{ email: 'a b@c.example' }, 'email', 'email'], [{ email: 'x@mailinator.com' }, 'disposable', 'email'], [{ email: 'x@sub.mailinator.com' }, 'disposable', 'email'], [{ name: 'ab' }, 'name', 'name'], [{ name: 'LastHit' }, 'reserved', 'name'], [{ name: 'a b c' }, 'name', 'name'], [{ name: 'Fuck' }, 'words', 'name'], [{ name: 'ya_existe' }, 'taken', 'name'], [{ password: 'short' }, 'password', 'password'], [{ password: 'Prueba__1', name: 'prueba__1' }, 'password', 'password'], [{ age: false }, 'age', 'age'], [{ rules: undefined }, 'rules', 'rules']];
  let n = 0; for (const [b, e, field] of all) { const r = await s.call('POST', '/api/signup', null, s.form('Prueba', b), `form${n++}`); assert.deepEqual([r.body.error, r.body.field], [e, field]); }
  assert.equal(s.box.length, 1, 'no email for a form that is wrong');
  for (const x of ['guerrillamail.com', 'yopmail.com', '10minutemail.com', 'deep.down.yopmail.com']) assert.ok(disposable(`a@${x}`), x); for (const x of ['gmail.com', 'outlook.es', 'hotmail.com', 'icloud.com', 'yahoo.com.mx', 'proton.me']) assert.ok(!disposable(`a@${x}`), x);
  assert.equal(tidyEmail('A.B+c@Sub.Example.com'), 'a.b+c@sub.example.com'); for (const x of ['a..b@c.example', '"a"@c.example', 'a@b@c.example', 'a@c.example,d@e.example', `${'a'.repeat(250)}@c.example`, 'a@c.example\nBcc: x@y.example', null, 7]) assert.equal(tidyEmail(x), null, String(x));
});
test('codes run out: five tries, fifteen minutes, a day for the link', async () => {
  const s = await start(), f = s.form('Prueba1'), send = () => s.call('POST', '/api/signup', null, f), v = (code: string) => s.call('POST', '/api/verify', null, { email: f.email, password: f.password, code });
  await send(); let good = s.code(f.email); const wrong = good === '123123' ? '321321' : '123123';
  const many = await Promise.all(Array.from({ length: 5 }, () => v(wrong))); assert.deepEqual(many.map((r) => r.body.left).sort(), [0, 1, 2, 3, 4], 'counted even all at once'); assert.equal(err(await v(good)), '403 locked');
  s.later(RULES.again + 1000); assert.equal((await s.call('POST', '/api/resend', null, { email: f.email })).status, 200); good = s.code(f.email); s.later(RULES.code + 1000); assert.equal(err(await v(good)), '403 codeOld');
  const link = s.link(f.email); s.later(RULES.link); assert.equal(err(await s.call('POST', '/api/verify', null, { token: link, password: f.password })), '403 linkOld');
  await send(); const l = s.link(f.email); s.later(23 * HOUR); assert.equal(err(await s.call('POST', '/api/verify', null, { token: l, password: 'other password' })), '403 wrongPass'); assert.equal((await s.call('POST', '/api/verify', null, { token: l, password: f.password })).body.me.name, 'Prueba1');
});
test('sending the code again: a minute apart, five emails a day, and the old code stops working', async () => {
  const s = await start(), f = s.form('Prueba1'); await s.call('POST', '/api/signup', null, f); const first = s.code(f.email), again = () => s.call('POST', '/api/resend', null, { email: f.email });
  const soon = await again(); assert.equal(err(soon), '429 wait'); assert.ok(soon.body.wait > 50 && soon.body.wait <= 60);
  s.later(61_000); assert.equal(err(await again()), '200 ok'); if (s.code(f.email) !== first) assert.equal(err(await s.call('POST', '/api/verify', null, { email: f.email, password: f.password, code: first })), '403 badCode');
  for (let i = 0; i < 3; i++) { s.later(61_000); assert.equal(err(await again()), '200 ok'); } s.later(61_000); assert.equal(err(await again()), '429 mails'); assert.equal(s.box.length, 5);
  s.later(DAYS / 2); assert.equal((await s.call('POST', '/api/resend', null, { email: 'nobody@people.example' })).status, 200, 'the same answer for an email that never signed up'); assert.equal(s.box.length, 5);
});
test('nobody can find out which emails have an account', async () => {
  const s = await start(); await s.join('Ana_Test'); const old = mailOf('Ana_Test'); s.box.length = 0; s.later(2 * DAYS);
  const a = await s.call('POST', '/api/signup', null, s.form('Otra_Ana', { email: old })), b = await s.call('POST', '/api/signup', null, s.form('Nueva_1')); assert.deepEqual([a.status, Object.keys(a.body), a.body.wait], [b.status, Object.keys(b.body), b.body.wait]);
  assert.equal(s.box[0].subject, 'Ya tienes una cuenta de LastHit'); assert.equal(s.box[0].to, old); assert.ok(!/\d{6}/.test(s.box[0].subject));
  // Every following step looks the same too.
  const step = async (email: string, code: string) => { const r = await s.call('POST', '/api/verify', null, { email, password: 'a long password', code }); return [err(r), r.body.left]; };
  assert.deepEqual(await step(old, '000000'), ['403 badCode', 4]); assert.deepEqual(await step('nueva_1@people.example', s.code('nueva_1@people.example') === '000000' ? '111111' : '000000'), ['403 badCode', 4]);
  assert.equal(err(await s.call('POST', '/api/signup', null, s.form('Otra_Ana', { email: 'third@people.example' }))), '409 taken', 'the name waits like any other');
  s.later(61_000); assert.equal((await s.call('POST', '/api/resend', null, { email: old })).status, 200); assert.equal(s.box.at(-1)!.to, old); assert.match(s.box.at(-1)!.subject, /Ya tienes/);
  const c = await s.call('POST', '/api/forgot', null, { email: old }), d = await s.call('POST', '/api/forgot', null, { email: 'nobody@people.example' }); assert.deepEqual(c, d); await s.people.settled(); assert.equal(s.box.filter((m) => /Cambia tu contraseña/.test(m.subject)).length, 1);
  assert.equal(err(await s.call('POST', '/api/login', null, { email: 'nobody@people.example', password: 'whatever it is' })), '403 wrong'); assert.equal(await count(s, 'users'), 1);
  assert.equal((await s.call('GET', '/api/users/Ana_Test')).body.email, undefined, 'and it is never on a profile');
});
test('a forgotten password: one link, one hour, one use, and every device is signed out', async () => {
  const s = await start(), a = await s.join('Ana_Test', { lang: 'en' }), email = mailOf('Ana_Test'), ask = async () => { assert.deepEqual((await s.call('POST', '/api/forgot', null, { email: email.toUpperCase() })).body, {}); await s.people.settled(); return s.link(email); }, use = (token: string, password = 'a brand new password') => s.call('POST', '/api/reset', null, { token, password });
  const first = await ask(); assert.equal(s.box.at(-1)!.subject, 'Change your LastHit password'); assert.match(s.box.at(-1)!.text, new RegExp(`${ORIGIN}/reset#token=`));
  const second = await ask(); assert.equal(err(await use(first)), '403 resetOld', 'a new link replaces the one before'); assert.equal(err(await use(second, 'short')), '422 password');
  const b = await use(second); assert.equal(b.body.me.name, 'Ana_Test'); assert.equal((await s.call('GET', '/api/state', a.token)).body.me, null); assert.equal((await s.call('GET', '/api/state', b.body.token)).body.me.name, 'Ana_Test');
  await s.people.settled(); assert.equal(s.box.at(-1)!.subject, 'Your LastHit password was changed'); assert.equal(err(await use(second)), '403 resetOld');
  assert.equal(err(await s.call('POST', '/api/login', null, { email, password: 'a long password' })), '403 wrong'); assert.equal((await s.call('POST', '/api/login', null, { email, password: 'a brand new password' })).status, 200);
  s.later(HOUR); const late = await ask(); s.later(RULES.reset + 1000); assert.equal(err(await use(late)), '403 resetOld');
  s.later(HOUR); s.box.length = 0; for (let i = 0; i < 5; i++) { await s.call('POST', '/api/forgot', null, { email }, `ip${i}`); } await s.people.settled(); assert.equal(s.box.length, 3, 'three emails an hour at most, and the answer never says so');
});
test('changing the password, signing out and deleting the account', async () => {
  const s = await start(), a = await s.join('Ana_Test'), email = mailOf('Ana_Test'), b = (await s.call('POST', '/api/login', null, { email, password: 'a long password' })).body;
  assert.equal(err(await s.call('PATCH', '/api/me', b.token, { current: 'no', password: 'another password' })), '403 wrongPass'); assert.equal(err(await s.call('PATCH', '/api/me', b.token, { current: 'a long password', password: 'another password' })), '200 ok');
  assert.equal((await s.call('GET', '/api/state', a.token)).body.me, null, 'the other device is out'); assert.equal((await s.call('GET', '/api/state', b.token)).body.me.name, 'Ana_Test');
  await s.call('POST', '/api/logout', b.token); assert.equal((await s.call('GET', '/api/state', b.token)).body.me, null);
  const c = (await s.call('POST', '/api/login', null, { email, password: 'another password' })).body; assert.equal(err(await s.call('POST', '/api/me/delete', c.token, { password: 'no' })), '403 wrongPass'); assert.equal(err(await s.call('POST', '/api/me/delete', c.token, { password: 'another password' })), '200 ok'); assert.equal(await count(s, 'users'), 0);
  assert.equal((await s.join('Ana_Test')).me.name, 'Ana_Test', 'the email and the name are free again');
});
test('a device stays signed in while it keeps coming, and sixty days without it', async () => {
  const s = await start(), a = await s.join('Ana_Test'), here = async () => (await s.call('GET', '/api/state', a.token)).body.me?.name;
  for (let i = 0; i < 5; i++) { s.later(50 * DAYS); assert.equal(await here(), 'Ana_Test', `visit ${i}`); } s.later((STAY + 1) * DAYS); assert.equal(await here(), undefined); await s.app.tidyUp(); assert.equal(await count(s, 'sessions'), 0);
});
test('passwords, codes, links and sessions are never stored as they are', async () => {
  const s = await start(), f = s.form('Prueba1'); await s.call('POST', '/api/signup', null, f); const code = s.code(f.email), link = s.link(f.email), all = async () => JSON.stringify([await s.db.q('select * from signups'), await s.db.q('select * from users'), await s.db.q('select * from sessions'), await s.db.q('select * from resets'), await s.db.q('select * from limits')]);
  const one = await all(); for (const x of ['a long password', code, link]) assert.ok(!one.includes(x)); const a = (await s.call('POST', '/api/verify', null, { email: f.email, password: f.password, code })).body;
  await s.call('POST', '/api/forgot', null, { email: f.email }); await s.people.settled(); const two = await all(); for (const x of ['a long password', a.token, s.link(f.email)]) assert.ok(!two.includes(x)); assert.ok(!JSON.stringify(await s.db.q('select * from limits')).includes(f.email), 'not even the email in the counters');
});
test('the owner is the account with the owner\'s email, and opens and closes the sign-ups', async () => {
  const s = await start({ signups: false }); assert.equal(err(await s.call('POST', '/api/signup', null, s.form('Prueba'))), '403 closed');
  const boss = await s.join('Jefa', { boss: true }); assert.deepEqual([boss.me.owner, boss.me.verified], [true, true]); assert.equal(err(await s.call('POST', '/api/signup', null, s.form('Otra', { email: BOSS }))), '403 closed');
  assert.deepEqual((await s.call('POST', '/api/owner/signups', boss.token, { open: true })).body, { signups: true }); assert.equal((await s.call('GET', '/api/state')).body.signups, true); const ana = await s.join('Ana_Test'); assert.equal(ana.me.owner, false);
  assert.equal(err(await s.call('POST', '/api/owner/signups', ana.token, { open: false })), '403 owner'); await s.call('POST', '/api/owner/signups', boss.token, { open: false }); assert.equal(err(await s.call('POST', '/api/signup', null, s.form('Beto'))), '403 closed');
  const mail = (await s.call('GET', '/api/owner/summary', boss.token)).body.mail; assert.deepEqual([mail.on, mail.fail, mail.today], [true, null, 2]);
  // The setting can arrive after the account.
  await s.db.q('update users set owner = false'); await s.people.crown(); assert.deepEqual((await s.db.q('select name from users where owner')).map((x: any) => x.name), ['Jefa']);
});
test('when the email can\'t go out, it says so and nothing stays half done', async () => {
  const s = await start({ mailsADay: 2 }); s.post.down = true; assert.equal(err(await s.call('POST', '/api/signup', null, s.form('Prueba'))), '503 mail'); assert.equal(await count(s, 'signups'), 0);
  s.post.down = false; s.later(61_000); assert.equal((await s.call('POST', '/api/signup', null, s.form('Prueba'))).status, 200); assert.equal(err(await s.call('POST', '/api/signup', null, s.form('Otra'))), '503 mail', 'the free plan is shared, so LastHit stops first'); assert.ok(MAILS_A_DAY <= 60);
  s.later(DAYS); assert.equal((await s.call('POST', '/api/signup', null, s.form('Otra'))).status, 200);
  const none = await start({ send: undefined }); assert.equal(err(await none.call('POST', '/api/signup', null, none.form('Prueba'))), '503 mail'); assert.equal(err(await none.call('POST', '/api/forgot', null, { email: 'a@people.example' })), '503 mail');
});
test('sign-ups are limited per place and per email', async () => {
  const s = await start(); for (let i = 0; i < 5; i++) assert.equal((await s.call('POST', '/api/signup', null, s.form(`Prueba${i}`), 'one place')).status, 200); assert.equal(err(await s.call('POST', '/api/signup', null, s.form('Prueba9'), 'one place')), '429 limit'); assert.equal((await s.call('POST', '/api/signup', null, s.form('Prueba9'), 'another')).status, 200); s.later(HOUR + MIN); assert.equal((await s.call('POST', '/api/signup', null, s.form('Prueba8'), 'one place')).status, 200);
});
test('a forgotten sign-up goes after a day, and its name is free', async () => {
  const s = await start(); await s.call('POST', '/api/signup', null, s.form('Prueba')); assert.equal(err(await s.call('POST', '/api/signup', null, s.form('PRUEBA', { email: 'other@people.example' }))), '409 taken');
  s.later(RULES.link + 1000); assert.equal((await s.call('POST', '/api/signup', null, s.form('PRUEBA', { email: 'other@people.example' }))).status, 200); s.later(RULES.link + 1000); await s.people.tidy(); assert.equal(await count(s, 'signups'), 0);
});
test('Resend gets the sender, the text and the page, and a refusal never shows the address', async () => {
  let got: any; const get = (async (url: string, init: RequestInit) => { got = { url, ...init, body: JSON.parse(String(init.body)) }; return new Response('{"id":"x"}'); }) as unknown as typeof fetch, m = { to: 'a@people.example', subject: 'S', text: 'T', html: '<p>H</p>' };
  await resend('test-key', 'LastHit <no-reply@site.example>', get)(m); assert.equal(got.url, 'https://api.resend.com/emails'); assert.deepEqual(got.body, { from: 'LastHit <no-reply@site.example>', to: ['a@people.example'], subject: 'S', text: 'T', html: '<p>H</p>' }); assert.equal(got.headers.authorization, 'Bearer test-key');
  await assert.rejects(resend('k', 'f', (async () => new Response('{"name":"validation_error","message":"a@people.example is bad"}', { status: 422 })) as unknown as typeof fetch)(m), (e: Error) => /422 validation_error/.test(e.message) && !e.message.includes('people'));
});
test('who is asking: only Cloudflare may say it for somebody else', () => {
  assert.equal(visitor({ 'x-forwarded-for': '203.0.113.7, 172.68.1.1', 'cf-connecting-ip': '203.0.113.7' }, '10.0.0.1'), '203.0.113.7'); assert.equal(visitor({ 'x-forwarded-for': '1.1.1.9, 198.51.100.4', 'cf-connecting-ip': '9.9.9.9' }, '10.0.0.1'), '198.51.100.4', 'a made-up header is ignored');
  assert.equal(visitor({ 'x-forwarded-for': '9.9.9.9, 198.51.100.4, 10.2.3.4' }, '10.0.0.1'), '198.51.100.4'); assert.equal(visitor({}, '::ffff:203.0.113.9'), '203.0.113.9'); assert.equal(visitor({ 'x-forwarded-for': '2606:4700::1', 'cf-connecting-ip': '2001:db8::5' }), '2001:db8::5'); assert.equal(visitor({ 'x-forwarded-for': 'junk' }), '?');
});
test('a sender whose domain is not verified yet uses the other one, and only for that reason', async () => {
  const m = { to: 'a@people.example', subject: 'S', text: 'T', html: 'H' }, from: string[] = [], answer = (first: Response) => (async (_u: string, i: RequestInit) => { from.push(JSON.parse(String(i.body)).from); return from.length === 1 ? first : new Response('{"id":"1"}'); }) as unknown as typeof fetch;
  const no = () => new Response('{"name":"validation_error","message":"The new.example domain is not verified. Please, add and verify your domain"}', { status: 403 });
  await resend('k', 'LastHit <no-reply@new.example>', answer(no()), 'LastHit <no-reply@old.example>')(m); assert.deepEqual(from, ['LastHit <no-reply@new.example>', 'LastHit <no-reply@old.example>']);
  from.length = 0; await resend('k', 'LastHit <no-reply@new.example>', answer(new Response('{"id":"1"}')), 'LastHit <no-reply@old.example>')(m); assert.deepEqual(from, ['LastHit <no-reply@new.example>']);
  from.length = 0; await assert.rejects(resend('k', 'LastHit <no-reply@new.example>', answer(no()))(m), /403/); assert.equal(from.length, 1);
  from.length = 0; await assert.rejects(resend('k', 'LastHit <no-reply@new.example>', answer(new Response('{"name":"daily_quota_exceeded","message":"x"}', { status: 429 })), 'LastHit <no-reply@old.example>')(m), /429/); assert.equal(from.length, 1, 'no second email for any other reason');
});
test('the contact address gets one test email when it is new or changes, and none otherwise', async () => {
  const s = await start(), to = (n: string) => s.people.contact(n); assert.equal(await s.people.contact(null), false); s.box.length = 0;
  s.post.down = true; await assert.rejects(to('hello@lasthit.example')); s.post.down = false; assert.equal(await to('hello@lasthit.example'), true, 'it failed, so it goes again'); assert.equal(await to('hello@lasthit.example'), false); assert.equal(await to('new@lasthit.example'), true);
  assert.deepEqual(s.box.map((m) => m.to), ['hello@lasthit.example', 'new@lasthit.example']); assert.match(s.box[0].text, /Si lo lees, lo que escriban ahí te llega/); assert.equal(await count(s, 'users'), 0);
});
