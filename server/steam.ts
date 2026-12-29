/**
 * Connecting a Dota account through Steam's own sign-in page (OpenID 2.0). They write their password at Steam, never here, and Steam only
 * tells us their public number. LastHit keeps that number and the counts of their general summaries, until they disconnect.
 */
import { Refused, type App, type User } from './app';
import { hash, token } from './auth';
import { text } from './net';
import type { Robot } from './robot';
import { endOf, savedFrom } from '../src/me/general';

const STEAM = 'https://steamcommunity.com/openid/login', NS = 'http://specs.openid.net/auth/2.0', ANY = `${NS}/identifier_select`, FIRST = 76561197960265728n, MINUTES = 15, /** Dota accounts in one LastHit account. */ MOST = 5, SIGNED = ['claimed_id', 'identity', 'return_to', 'op_endpoint', 'response_nonce'];
export interface SteamOptions { app: App; origin: string; get?: typeof fetch; /** Whether the question comes from our own reader of matches. */ robot?: Robot }
/** How many accounts have general summaries saved, and how many there are. Two numbers, for the log and the owner's page. */
export const countTens = async (db: Pick<App['db'], 'q'>) => { const [x] = await db.q("select count(*)::int a, coalesce(sum(jsonb_array_length(kept->'blocks')), 0)::int b from tens"); return `In all: ${x.b} general in ${x.a} ${x.a === 1 ? 'account' : 'accounts'}.`; };
export function steam({ app, origin, get = fetch, robot }: SteamOptions) {
  const { db, at } = app, may = (u: User) => app.me(u).steam, need = (u: User | null): User => { if (!u) throw new Refused(401, 'login'); if (!may(u)) throw new Refused(403, 'steamClosed'); return u; };
  const back = `${origin}/steam/back`;
  /** The address of Steam's page, with a single-use word that says who is coming back. */
  app.on('POST', '/api/steam/start', async (_r, x) => {
    const u = need(x), word = token(); if (!(await app.use(db.q, `steam:${u.id}`, 20))) throw new Refused(429, 'limit');
    await db.q('insert into steam_tries (user_id, hash, until) values ($1,$2,$3) on conflict (user_id) do update set hash = $2, until = $3', [u.id, hash(word), new Date(app.now() + MINUTES * 60_000)]);
    return { url: `${STEAM}?${new URLSearchParams({ 'openid.ns': NS, 'openid.mode': 'checkid_setup', 'openid.return_to': `${back}?word=${word}`, 'openid.realm': origin, 'openid.identity': ANY, 'openid.claimed_id': ANY })}` };
  });
  /** Which of their Dota accounts a question is about: the one it says, only if it is theirs. Without one, the account in use. */
  const which = async (u: User, x: unknown): Promise<number> => { const id = x === undefined || x === null || x === '' ? Number(u.dota ?? 0) : Number(x); const [y] = Number.isSafeInteger(id) && id > 0 ? await db.q('select 1 from dotas where user_id = $1 and dota = $2', [u.id, id]) : []; if (!y) throw new Refused(409, 'noSteam'); return id; };
  /** Forgets one of them: its number, its permission and its summaries. The others stay as they are, and the last one connected becomes the one in use. */
  app.on('DELETE', '/api/steam', async (r, x) => {
    if (!x) throw new Refused(401, 'login'); const id = await which(x, r.body?.id ?? r.query?.id).catch(() => 0);
    await db.tx(async (q) => {
      await q('delete from steam_tries where user_id = $1', [x.id]); await q('delete from tens where user_id = $1 and dota = $2', [x.id, id]); await q('delete from dotas where user_id = $1 and dota = $2', [x.id, id]);
      const [y] = await q('select dota, gift from dotas where user_id = $1 order by at desc limit 1', [x.id]); await q('update users set dota = $2, dota_gift = $3 where id = $1 and (dota is null or dota = $4)', [x.id, y?.dota ?? null, y?.gift ?? false, id]);
    });
    return app.meOf(x.id);
  });
  /** The one they want to see now. */
  app.on('POST', '/api/steam/use', async (r, x) => { const u = need(x), id = await which(u, r.body?.id ?? 0); await db.q('update users u set dota = d.dota, dota_gift = d.gift from dotas d where u.id = $1 and d.user_id = $1 and d.dota = $2', [u.id, id]); return app.meOf(u.id); });
  /** The general summaries of their games: they follow the account to any device. Only counts, checked one by one. */
  const tens = async (u: User, id: number) => (await db.q('select kept, until, at from tens where user_id = $1 and dota = $2', [u.id, id]))[0];
  /** What the account has right now, read back from the database, and when it was written: the page says it with those numbers, never with its own. */
  const held = async (u: User, id: number) => { const r = await tens(u, id); return { kept: r?.kept ?? null, at: r ? Math.floor(new Date(r.at).getTime() / 1000) : null }; };
  /** For the log: how many, and whether it was the owner. Nothing that says who anybody else is. */
  const note = async (what: string, u: User, kept: unknown) => { const b = savedFrom(kept)?.blocks ?? []; console.log(`Summaries ${what}${u.owner ? ' (owner)' : ''}: ${b.length} general, ${b.reduce((a, y) => a + y.n, 0)} games. ${await countTens(db)}`); };
  app.on('GET', '/api/steam/tens', async (q, x) => { const u = need(x), r = await held(u, await which(u, q.query?.id).catch(() => 0)); if (u.owner) await note('read', u, r.kept); return r; });
  /** `was`: how far the copy goes that this device started from. With another one in the account nothing is written, and that one goes back. */
  app.on('POST', '/api/steam/tens', async (r, x) => {
    const u = need(x), s = savedFrom(r.body), was = Number(r.body?.was), id = await which(u, r.body?.id); if (!s || !Number.isSafeInteger(was) || endOf(s.blocks) <= was || endOf(s.blocks) > app.now() / 1000 + 86_400) throw new Refused(422, 'tens');
    if (!(await app.use(db.q, `tens:${u.id}`, 30))) throw new Refused(429, 'limit');
    await db.q(`insert into tens (user_id, dota, until, kept, at) values ($1,$2,$3,$4,$5) on conflict (user_id, dota) do update set until = excluded.until, kept = excluded.kept, at = excluded.at where tens.until = $6`, [u.id, id, endOf(s.blocks), JSON.stringify(s), at(), was]);
    const now = await held(u, id); await note('saved', u, now.kept); return now;
  });
  /** A separate yes: their games may count in the item numbers, with nothing that says whose they are. */
  app.on('POST', '/api/steam/gift', async (r, x) => { const u = need(x), on = r.body?.on === true; const [y] = await db.q('update users set dota_gift = $2 where id = $1 and dota is not null returning id', [u.id, on]); if (!y) throw new Refused(409, 'noSteam'); await db.q('update dotas set gift = $2 from users u where u.id = $1 and dotas.user_id = $1 and dotas.dota = u.dota', [u.id, on]); return app.meOf(u.id); });
  /** Which matches, and nothing else: the list doesn't say who gave each one. */
  app.on('POST', '/api/steam/games', async (r, x) => {
    const u = need(x), [y] = await db.q('select 1 from users where id = $1 and dota is not null and dota_gift', [u.id]); if (!y) throw new Refused(403, 'noGift');
    const list = [...new Set((Array.isArray(r.body?.matches) ? r.body.matches : []).map(Number).filter((n: number) => Number.isSafeInteger(n) && n > 7_000_000_000 && n < 100_000_000_000))].slice(0, 10); if (!(await app.use(db.q, `gift:${u.id}`, 10))) throw new Refused(429, 'limit');
    if (list.length) await db.q('insert into gifts (match, day) select unnest($1::bigint[]), $2 on conflict do nothing', [list, app.today()]); return { n: list.length };
  });
  /** The matches given these days, for our reader of matches on GitHub and nobody else. */
  app.on('GET', '/api/steam/games', async (r) => { if (!robot || !(await robot(r.token))) throw new Refused(403, 'robot'); return { matches: (await db.q('select match from gifts order by match')).map((g) => Number(g.match)) }; });
  /** Steam sends the person back here. It only counts in the browser they left from, and after asking Steam itself whether the answer is true. */
  async function land(query: URLSearchParams, u: User | null): Promise<'ok' | 'no' | 'late' | 'many'> {
    if (!u || !may(u)) return 'late';
    const word = query.get('word') ?? '', [t] = await db.q('delete from steam_tries where hash = $1 and user_id = $2 returning until', [hash(word), u.id]); if (!t || new Date(t.until).getTime() < app.now()) return 'late';
    const x = (k: string) => query.get(`openid.${k}`) ?? '', keys = [...query.keys()], who = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656\d{13})$/.exec(x('claimed_id'))?.[1], signed = x('signed').split(',');
    if (!who || x('mode') !== 'id_res' || x('ns') !== NS || x('op_endpoint') !== STEAM || x('identity') !== x('claimed_id') || x('return_to') !== `${back}?word=${word}` || !SIGNED.every((k) => signed.includes(k)) || new Set(keys).size !== keys.length) return 'no';
    const form = new URLSearchParams([...query].filter(([k]) => k.startsWith('openid.'))); form.set('openid.mode', 'check_authentication');
    const r = await get(STEAM, { method: 'POST', body: form, redirect: 'error', signal: AbortSignal.timeout(15_000) }); if (!r.ok || !/^is_valid:true$/m.test(await text(r, 4000))) return 'no';
    const dota = BigInt(who) - FIRST; if (dota <= 0n || dota > 0xffffffffn) return 'no';
    return db.tx(async (q) => {
      const have = await q('select dota from dotas where user_id = $1 for update', [u.id]), id = Number(dota); if (have.length >= MOST && !have.some((y) => Number(y.dota) === id)) return 'many';
      await q('insert into dotas (user_id, dota, at) values ($1,$2,$3) on conflict do nothing', [u.id, id, at()]); await q('update users u set dota = d.dota, dota_gift = d.gift from dotas d where u.id = $1 and d.user_id = $1 and d.dota = $2', [u.id, id]); return 'ok';
    });
  }
  return { land };
}
