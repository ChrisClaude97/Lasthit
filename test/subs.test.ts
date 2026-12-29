/** The overlay's subscription: built, closed, and tried from one end to the other against a stand-in for Stripe. No real money, no real Stripe. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { modeOf, paid, plans } from '../server/plan';
import { CENTS, mayOver, planText, PRICE } from '../src/subs';
import { DAYS, HOUR, mailOf, ORIGIN, start } from './server';
import { shop } from './stripe';

const open = async (key: string) => { const s = await start(), st = shop(s.clock); plans({ app: s.app, origin: ORIGIN, key, get: st.get }); const boss = await s.join('Boss', { boss: true }), ana = await s.join('Ana'); return { ...s, st, boss, ana, plan: async (t: string | null) => (await s.call('GET', '/api/state', t)).body.plan }; };

test('closed, which is how it is, nobody pays, nobody is blocked and nobody hears about it, not even Stripe', async () => {
  for (const key of ['', 'sk_test_abc', 'sk_live_abc']) {
    const s = await open(key); for (const t of [null, s.ana.token, s.boss.token]) { const b = (await s.call('GET', '/api/state', t)).body; assert.ok(!('plan' in JSON.parse(JSON.stringify(b)))); assert.ok(mayOver(b.plan, s.clock.t)); }
    const r = await s.call('POST', '/api/plan/pay', s.ana.token, {}); assert.deepEqual([r.status, r.body.error], [403, 'planShut']); assert.equal((await s.call('GET', '/api/plan', s.ana.token)).status, 403); assert.equal((await s.call('POST', '/api/plan/pay', null, {})).status, 401); assert.deepEqual(s.st.calls, []);
    assert.equal((await s.call('GET', '/api/owner/plan', s.ana.token)).status, 403); assert.equal((await s.call('POST', '/api/owner/plan', s.ana.token, { open: true })).status, 403); assert.equal((await s.call('GET', '/api/owner/plan', s.boss.token)).body.open, false);
  }
});
test('with a test key only the owner tries it, whole: page, card, active, cancel, keep, cancel, over. And it cannot be opened', async () => {
  const s = await open('sk_test_abc'), b = s.boss.token; assert.equal((await s.call('POST', '/api/owner/plan', b, { open: true })).body.error, 'planKey');
  const p = await s.call('POST', '/api/plan/pay', b, {}); assert.match(p.body.url, /^https:\/\/checkout\.stripe\.com\//); const f = [...s.st.pages.values()][0].form as URLSearchParams;
  assert.equal(f.get('mode'), 'subscription'); assert.equal(f.get('line_items[0][price_data][unit_amount]'), '799'); assert.equal(f.get('line_items[0][price_data][recurring][interval]'), 'month'); assert.equal(f.get('line_items[0][price_data][currency]'), 'usd');
  assert.deepEqual(await s.plan(b), { open: false, test: true, until: null, ends: false, unpaid: false }); s.st.pay(p.body.url); s.later(6000); const on = (await s.call('GET', '/api/plan', b)).body; assert.equal(on.until, s.st.sec() - 6 + s.st.MONTH); assert.equal(on.ends, false);
  assert.equal((await s.call('POST', '/api/plan/pay', b, {})).body.error, 'planHas'); assert.match((await s.call('POST', '/api/plan/card', b, {})).body.url, /billing\.stripe\.com/);
  assert.equal((await s.call('POST', '/api/plan/end', b, {})).body.ends, true); assert.equal((await s.call('POST', '/api/plan/end', b, { end: false })).body.ends, false); assert.equal((await s.call('GET', '/api/owner/plan', b)).body.active, 1);
  // The others go on as if nothing: no plan, nothing to pay.
  assert.equal(await s.plan(s.ana.token), undefined); assert.equal((await s.call('DELETE', '/api/owner/plan/trial', b)).body.active, 0); assert.equal([...s.st.subs.values()][0].status, 'canceled'); assert.equal(await s.plan(b), undefined);
});
test('open, with a real key: without paying there is no overlay, paid there is, until the end of what was paid', async () => {
  const s = await open('sk_live_abc'), t = s.ana.token; assert.equal((await s.call('POST', '/api/owner/plan', s.boss.token, { open: true })).body.open, true); let p = await s.plan(t); assert.deepEqual(p, { open: true, until: null, ends: false, unpaid: false }); assert.ok(!mayOver(p, s.clock.t)); assert.equal((await s.plan(null)).open, true); assert.ok(mayOver(await s.plan(s.boss.token), s.clock.t));
  // Two payment pages can't be paid both: the first one is closed.
  const one = (await s.call('POST', '/api/plan/pay', t, {})).body.url; s.later(20_000); const two = (await s.call('POST', '/api/plan/pay', t, {})).body.url; assert.notEqual(one, two); assert.equal(s.st.pages.get(one.split('/').pop()).status, 'expired');
  const sub = s.st.pay(two); s.later(6000); p = await s.plan(t); assert.ok(mayOver(p, s.clock.t)); const asked = s.st.calls.length; await s.plan(t); await s.plan(t); assert.equal(s.st.calls.length, asked, 'Stripe is not asked each time');
  // The month ends and Stripe charges the next one.
  s.later(s.st.MONTH * 1000 + HOUR); sub.current_period_start = sub.current_period_end; sub.current_period_end += s.st.MONTH; assert.ok(mayOver(await s.plan(t), s.clock.t)); await s.plan(s.boss.token);
  // The next charge fails: what was paid is over, and it says why.
  s.later(s.st.MONTH * 1000 + HOUR); sub.current_period_start = sub.current_period_end; sub.current_period_end += s.st.MONTH; sub.status = 'past_due'; p = await s.plan(t); assert.ok(p.unpaid && !mayOver(p, s.clock.t)); sub.status = 'active'; s.later(HOUR); assert.ok(mayOver(await s.plan(t), s.clock.t)); await s.plan(s.boss.token);
  // Cancelled, it lasts until the day that was paid and then stops.
  p = (await s.call('POST', '/api/plan/end', t, {})).body; assert.ok(p.ends && mayOver(p, s.clock.t)); s.later(s.st.MONTH * 1000); sub.status = 'canceled'; assert.ok(!mayOver(await s.plan(t), s.clock.t));
  // Closed again, everybody has it back.
  assert.equal((await s.call('POST', '/api/owner/plan', s.boss.token, { open: false })).body.open, false); assert.equal(await s.plan(t), undefined);
});
test('somebody who paid keeps it while Stripe is down, and an account that goes is never charged again', async () => {
  const s = await open('sk_live_abc'), t = s.ana.token; await s.call('POST', '/api/owner/plan', s.boss.token, { open: true }); const sub = s.st.pay((await s.call('POST', '/api/plan/pay', t, {})).body.url); s.later(6000); await s.plan(t);
  s.st.state.down = true; s.later(DAYS); assert.ok(mayOver(await s.plan(t), s.clock.t)); const bye = () => s.call('POST', '/api/me/delete', t, { password: 'a long password' }); assert.deepEqual([(await bye()).body.error, (await s.call('GET', '/api/state', t)).body.me.email], ['planOff', mailOf('Ana')]);
  s.st.state.down = false; assert.equal((await bye()).status, 200); assert.equal(sub.status, 'canceled'); assert.equal((await s.db.q('select * from subs')).length, 0);
  // Somebody else's payment page is not theirs.
  const eva = await s.join('Eva'), e = await s.call('POST', '/api/plan/pay', eva.token, {}); s.st.pay(e.body.url); s.st.pages.get(e.body.url.split('/').pop()).client_reference_id = '999'; s.later(6000); assert.equal((await s.plan(eva.token)).until, null);
});
test('the price is one, the texts say it in both languages, and the app shows none of it while it is closed', () => {
  assert.equal(CENTS, 799); assert.equal(PRICE, '$7.99'); assert.deepEqual(['', 'sk_test_a1', 'rk_live_a1', 'whatever'].map(modeOf), ['none', 'test', 'live', 'none']); assert.equal(paid({ status: 'incomplete', current_period_end: 9 }).until, null); assert.deepEqual(Object.keys(planText.es), Object.keys(planText.en)); for (const x of Object.values(planText)) { assert.match(x.get, /\$7\.99/); assert.ok(!/[—–!]/.test(JSON.stringify(x))); }
  const ui = readFileSync('src/creators/PlanUI.tsx', 'utf8'); assert.match(ui, /plan\?\.open \? <FreePaid \/> : null/); assert.match(ui, /if \(!open \|\| /); for (const f of ['src/frontText.ts', 'src/legal.ts', 'src/overlay/text.ts', 'src/features.ts']) assert.doesNotMatch(readFileSync(f, 'utf8'), /7[.,]99/, f);
});
