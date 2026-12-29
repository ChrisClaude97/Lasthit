/**
 * The overlay's subscription, built and closed (owner, Dec 28 2026). Stripe charges on its own page, so no card ever comes here. What somebody has paid is always read from
 * Stripe itself, when it is needed and at most a few times a day: there is no message to forge and nothing that a sleeping server could miss.
 */
import { CENTS, type Plan } from '../src/subs';
import { Refused, type App, type User } from './app';
import { json } from './net';

const API = 'https://api.stripe.com/v1', VERSION = '2024-06-20', HOUR = 3_600_000, /** A payment page nobody finished. */ WAIT = 24 * HOUR;
export interface PlanOptions { app: App; origin: string; /** LastHit's own key. Never another site's. */ key?: string; get?: typeof fetch }
interface Row { user_id: number; test: boolean; customer: string | null; sub: string | null; page: string | null; status: string | null; until: Date | null; ends: boolean; at: Date; read_at: Date | null }
export const modeOf = (key?: string) => (/^[sr]k_test_\w+$/.test(key ?? '') ? 'test' : /^[sr]k_live_\w+$/.test(key ?? '') ? 'live' : 'none') as 'test' | 'live' | 'none';
/** The end of what is really paid. After a charge that failed, Stripe already shows the next month: the paid one ended where that one starts. */
export function paid(s: any): { status: string; until: Date | null; ends: boolean } {
  const x = s.items?.data?.[0], from = s.current_period_start ?? x?.current_period_start, to = s.current_period_end ?? x?.current_period_end, t = ['active', 'trialing'].includes(s.status) ? to : s.status === 'past_due' ? from : null;
  return { status: String(s.status), until: typeof t === 'number' ? new Date(t * 1000) : null, ends: !!s.cancel_at_period_end || !!s.cancel_at };
}
export function plans({ app, origin, key, get = fetch }: PlanOptions) {
  const { db, at, now } = app, mode = modeOf(key), test = mode === 'test', no = (status: number, code: string): never => { throw new Refused(status, code); }, need = (u: User | null): User => u ?? no(401, 'login');
  const isOpen = async () => mode === 'live' && (await db.q("select value from settings where key = 'plan'"))[0]?.value?.open === true;
  async function stripe(method: 'GET' | 'POST' | 'DELETE', path: string, form?: Record<string, string>, once?: string): Promise<any> {
    if (mode === 'none') no(503, 'planKey');
    const r = await get(`${API}${path}`, { method, headers: { authorization: `Bearer ${key}`, 'stripe-version': VERSION, ...(once ? { 'idempotency-key': once } : {}) }, body: form ? new URLSearchParams(form) : undefined, redirect: 'error', signal: AbortSignal.timeout(20_000) }).catch(() => no(503, 'planOff'));
    const x: any = await json(r).catch(() => null); if (r.ok) return x;
    // Stripe's own reason, never the key or who it was.
    console.warn(`Stripe refused ${method} ${path.split('/')[1]}: ${r.status} ${String(x?.error?.code ?? x?.error?.type ?? '').slice(0, 60)}`); return r.status === 404 ? null : no(503, 'planOff');
  }
  const row = async (id: number) => (await db.q<Row>('select * from subs where user_id = $1 and test = $2', [id, test]))[0] as Row | undefined;
  const keep = (id: number, s: any) => { const p = paid(s); return db.q('update subs set sub = $3, customer = coalesce($4, customer), page = null, status = $5, until = $6, ends = $7, read_at = $8 where user_id = $1 and test = $2', [id, test, s.id, typeof s.customer === 'string' ? s.customer : null, p.status, p.until, p.ends, at()]); };
  /** Asks Stripe again when something may have changed: a payment page still open, a month that is over, or half a day since the last time. */
  async function fresh(u: User, hard = false): Promise<Row | undefined> {
    let r = await row(u.id); if (!r) return; const since = r.read_at ? now() - new Date(r.read_at).getTime() : Infinity, over = !!r.until && new Date(r.until).getTime() < now();
    try {
      if (r.page && (hard || since > 5000)) {
        const p = await stripe('GET', `/checkout/sessions/${r.page}`), sub = p?.client_reference_id === String(u.id) && p.status === 'complete' ? p.subscription : null, s = sub ? await stripe('GET', `/subscriptions/${sub}`) : null;
        if (s) await keep(u.id, s); else await db.q('update subs set read_at = $3, page = $4 where user_id = $1 and test = $2', [u.id, test, at(), !p || p.status === 'expired' || now() - new Date(r.at).getTime() > WAIT ? null : r.page]);
        r = await row(u.id);
      } else if (r.sub && (hard || since > 12 * HOUR || (over && r.status !== 'canceled' && since > HOUR / 6))) { const s = await stripe('GET', `/subscriptions/${r.sub}`); if (s) { await keep(u.id, s); r = await row(u.id); } }
    } catch (e) { if (hard || !(e instanceof Refused)) throw e; /* Stripe doesn't answer: what was known the last time holds. */ }
    return r;
  }
  const say = (r: Row | undefined, open: boolean, u: User): Plan => ({ open, ...(open ? {} : { test: true }), until: r?.until ? app.sec(r.until) : null, ends: !!r?.ends, unpaid: r?.status === 'past_due' || r?.status === 'unpaid', ...(open && u.owner ? { gift: true } : {}) });
  /** Nothing at all while it is closed. The owner alone, with Stripe's test key and once they start trying it, sees their own trial. */
  app.planOf = async (u) => { if (mode === 'none') return undefined; const open = await isOpen(); if (!u) return open ? { open, until: null, ends: false, unpaid: false } : undefined; if (!open && !(test && u.owner && (await row(u.id)))) return undefined; return say(await fresh(u), open, u); };
  const may = async (u: User) => { if (!((await isOpen()) || (test && u.owner))) no(403, 'planShut'); };
  app.on('POST', '/api/plan/pay', async (_r, x) => {
    const u = need(x); await may(u); if (!(await app.use(db.q, `plan:${u.id}`, 20))) no(429, 'limit'); const r = await fresh(u, true);
    if (r?.sub && ['active', 'trialing', 'past_due'].includes(r.status ?? '')) no(409, 'planHas');
    // A page that is still open is closed first: two of them could be paid twice.
    if (r?.page) await stripe('POST', `/checkout/sessions/${r.page}/expire`, {}).catch(() => null);
    const p = await stripe('POST', '/checkout/sessions', {
      mode: 'subscription', client_reference_id: String(u.id), 'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'usd', 'line_items[0][price_data][unit_amount]': String(CENTS), 'line_items[0][price_data][recurring][interval]': 'month', 'line_items[0][price_data][product_data][name]': 'LastHit overlay',
      'subscription_data[metadata][lasthit]': String(u.id), locale: u.lang === 'es' ? 'es' : 'en', success_url: `${origin}/account?plan=paid`, cancel_url: `${origin}/account`, ...(r?.customer ? { customer: r.customer } : { customer_email: u.email }),
    }, `pay-${u.id}-${Math.floor(now() / 10_000)}`); if (!p?.url || !String(p.url).startsWith('https://checkout.stripe.com/')) no(503, 'planOff');
    await db.q('insert into subs (user_id, test, page, at) values ($1,$2,$3,$4) on conflict (user_id, test) do update set page = $3, at = $4, read_at = null', [u.id, test, p.id, at()]); return { url: p.url };
  });
  app.on('GET', '/api/plan', async (_r, x) => { const u = need(x); await may(u); return say(await fresh(u, true), await isOpen(), u); });
  app.on('POST', '/api/plan/end', async (r, x) => { const u = need(x), s = await row(u.id); if (!s?.sub) no(404, 'none'); const y = await stripe('POST', `/subscriptions/${s!.sub}`, { cancel_at_period_end: String(r.body?.end !== false) }); if (!y) no(404, 'none'); await keep(u.id, y); return say(await row(u.id), await isOpen(), u); });
  app.on('POST', '/api/plan/card', async (_r, x) => { const u = need(x), s = await row(u.id); if (!s?.customer) no(404, 'none'); const y = await stripe('POST', '/billing_portal/sessions', { customer: s!.customer!, return_url: `${origin}/account` }); if (!y?.url) no(503, 'planOff'); return { url: y.url }; });
  /** An account that goes is never charged again. If Stripe can't be told, the account stays and they are asked to try again. */
  app.onGone = async (u) => { for (const s of await db.q<Row>('select * from subs where user_id = $1', [u.id])) { if (s.test !== test) { if (!s.test && s.status !== 'canceled' && s.sub) no(503, 'planOff'); continue; } if (s.page) await stripe('POST', `/checkout/sessions/${s.page}/expire`, {}).catch(() => null); if (s.sub && s.status !== 'canceled') await stripe('DELETE', `/subscriptions/${s.sub}`); } };
  const board = async () => ({ open: await isOpen(), mode, active: (await db.q('select count(*)::int n from subs where test = $1 and until > $2', [test, at()]))[0].n });
  app.on('GET', '/api/owner/plan', async (_r, x) => { app.boss(x); return board(); });
  app.on('POST', '/api/owner/plan', async (r, x) => {
    const u = app.boss(x), open = r.body?.open === true; if (open && mode !== 'live') no(409, 'planKey');
    await db.q("insert into settings (key, value) values ('plan', $1) on conflict (key) do update set value = $1", [JSON.stringify({ open })]); await app.note(db.q, u, open ? 'plan_open' : 'plan_close', 'plan', null, open ? 'open' : 'closed'); return board();
  });
  /** Ends the owner's own trial: the test subscription is cancelled at Stripe and forgotten here. */
  app.on('DELETE', '/api/owner/plan/trial', async (_r, x) => { const u = app.boss(x); if (!test) no(409, 'planKey'); await app.onGone(u); await db.q('delete from subs where user_id = $1 and test', [u.id]); return board(); });
  return { mode };
}
