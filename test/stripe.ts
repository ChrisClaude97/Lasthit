import assert from 'node:assert/strict';

/** Stripe's shapes, as its documentation gives them, for the few addresses the server uses. */
export function shop(clock: { t: number }) {
  const pages = new Map<string, any>(), subs = new Map<string, any>(), calls: string[] = [], state = { down: false }; let n = 0; const sec = () => Math.floor(clock.t / 1000), MONTH = 30 * 86_400;
  const get = (async (u: string, o: RequestInit) => {
    const path = String(u).replace('https://api.stripe.com/v1', ''), f = new URLSearchParams(String(o.body ?? '')), out = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json' } }); calls.push(`${o.method} ${path}`); if (state.down) throw new Error('down');
    if (!/^Bearer [sr]k_/.test((o.headers as any).authorization)) return out({ error: { type: 'invalid_request_error' } }, 401);
    if (path === '/checkout/sessions') { const id = `cs_${++n}`; pages.set(id, { id, status: 'open', form: f, client_reference_id: f.get('client_reference_id'), subscription: null, url: `https://checkout.stripe.com/c/${id}` }); return out(pages.get(id)); }
    const page = /^\/checkout\/sessions\/(\w+)(\/expire)?$/.exec(path); if (page) { const p = pages.get(page[1]); if (!p) return out({ error: { code: 'resource_missing' } }, 404); if (page[2]) { if (p.status !== 'open') return out({ error: { code: 'invalid' } }, 400); p.status = 'expired'; } return out(p); }
    const sub = /^\/subscriptions\/(\w+)$/.exec(path); if (sub) { const s = subs.get(sub[1]); if (!s) return out({ error: { code: 'resource_missing' } }, 404); if (o.method === 'DELETE') s.status = 'canceled'; else if (o.method === 'POST') s.cancel_at_period_end = f.get('cancel_at_period_end') === 'true'; return out(s); }
    if (path === '/billing_portal/sessions') return out({ url: `https://billing.stripe.com/p/${f.get('customer')}` }); return out({}, 404);
  }) as unknown as typeof fetch;
  /** They write the card on Stripe's page. */
  const pay = (url: string) => { const p = pages.get(url.split('/').pop()!), id = `sub_${++n}`; assert.equal(p.status, 'open'); subs.set(id, { id, customer: `cus_${n}`, status: 'active', cancel_at_period_end: false, current_period_start: sec(), current_period_end: sec() + MONTH }); p.status = 'complete'; p.subscription = id; return subs.get(id); };
  return { get, pay, pages, subs, calls, state, MONTH, sec };
}
