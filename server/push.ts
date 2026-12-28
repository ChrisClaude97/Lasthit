/**
 * Notifications. Browsers get them straight from here (webpush.ts); phones with the installed app, through Expo's free service. Four kinds, each one can be turned off by itself:
 *  patch     a new patch. The only one without a daily limit. It still waits for the end of the person's quiet hours.
 *  creators  new guides by people they follow, at most one a day with all of them together.
 *  mine      what their own guides received, at most one a day, in the evening.
 *  app       a big change in LastHit, marked by hand in src/features.ts. Each one is told once.
 * There is no way to send anything else: no advertising, no "come back", no reminders.
 */
import { FEATURES } from '../src/features';
import { appText, creatorsText, isQuiet, local, mineText, patchText, type Choice, type Kind, type Text } from '../src/notify';
import type { Lang, Notes } from '../src/types';
import type { App, Request, User } from './app';
import { Refused, str } from './app';
import { hash, token as key } from './auth';
import { json } from './net';
import { newKeys, subscription, toBrowser, type Keys, type Vapid } from './webpush';

const EXPO = 'https://exp.host/--/api/v2/push', MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** Guides published close together go in one message. */
export const GROUP = 30 * MIN;
/** Hour of the creators' summary, in their own time. */
export const EVENING = 19;
/** How long a new patch waits for Valve's list of changes before it is told without it. */
export const PATIENCE = 3 * HOUR;
export interface News { latest: string; notes: Notes | null }
interface Device { id: number; token: string; keys: Keys | null; user_id: number | null; lang: Lang; tz: string; fav: number[]; patch: boolean; creators: boolean; mine: boolean; app: boolean; quiet_from: number | null; quiet_to: number | null; created_at: Date }
const quietOf = (d: Pick<Device, 'quiet_from' | 'quiet_to'>): Choice['quiet'] => (d.quiet_from === null || d.quiet_to === null ? null : [d.quiet_from, d.quiet_to]);
/** 7.42 < 7.42a < 7.42b < 7.43 */
export const newer = (a: string, b: string) => { const p = (x: string) => { const m = /^(\d+)\.(\d+)([a-z]?)$/.exec(x); return m ? [Number(m[1]), Number(m[2]), m[3] ? m[3].charCodeAt(0) : 0] : [0, 0, 0]; }, x = p(a), y = p(b), i = x.findIndex((v, k) => v !== y[k]); return i >= 0 && x[i] > y[i]; };

export function createPush(o: { app: App; heroes: () => { id: number; name: string }[]; news: () => News; origin: string; get?: typeof fetch; key?: string }) {
  const { app } = o, { db, now, at } = app, get = o.get ?? fetch, name = (id: number) => o.heroes().find((h) => h.id === id)?.name ?? '';
  const no = (status: number, code: string): never => { throw new Refused(status, code); };
  /** A phone's address from Expo, or what a browser gives: its service's address and its keys. */
  const device = (t: unknown): { token: string; keys: Keys | null } => (typeof t === 'string' && /^Expo(nent)?PushToken\[[\w-]{8,100}\]$/.test(t) ? { token: t, keys: null } : typeof t === 'string' && t.startsWith('{') ? subscription(t) : null) ?? no(422, 'token');
  let own: Promise<Vapid> | null = null;
  /** This server's key pair, made once and kept in the database. Two servers at once end up with the same one. */
  const vapid = () => (own ??= (async () => { await db.q("insert into settings (key, value) values ('vapid', $1) on conflict (key) do nothing", [JSON.stringify(newKeys())]); return (await db.q("select value from settings where key = 'vapid'"))[0].value as Vapid; })().catch((e) => { own = null; throw e; }));
  app.on('GET', '/api/push/key', async () => ({ key: (await vapid()).pub }));

  /**
   * Knowing a device's address is not enough to change it or turn it off. The first time, the server gives the device a key that only it keeps, and asks for it from then on.
   * A browser can also prove itself with its own encryption keys, which travel to nobody else, and anybody with the account that device belongs to.
   * Devices from before this rule get their key on their next visit.
   */
  async function theirs(q: typeof db.q, r: Request, u: User | null, d: { token: string; keys: Keys | null }): Promise<{ secret: string | null } | null> {
    const [x] = await q('select secret, user_id, keys from devices where token = $1 for update', [d.token]); if (!x) return null;
    const known = !!x.secret && x.secret === hash(str(r.body?.secret, 100)), browser = !!x.keys && x.keys.auth === d.keys?.auth && x.keys.p256dh === d.keys?.p256dh;
    if (!known && !browser && !(u && x.user_id === u.id) && (x.secret || x.keys)) no(403, 'device');
    // It proved itself another way and lost its key: it gets a new one.
    if (!known && x.secret) { await q('update devices set secret = null where token = $1', [d.token]); return { secret: null }; }
    return x;
  }
  app.on('PUT', '/api/push', async (r, u) => {
    const b = r.body ?? {}, d = device(b.token);
    if (!(await app.use(db.q, `push:${r.who}`, 200))) no(429, 'limit');
    let tz = 'UTC'; try { if (typeof b.tz === 'string' && b.tz.length < 64) { local(now(), b.tz); tz = b.tz; } } catch { /* An unknown place: UTC. */ }
    const hour = (x: unknown) => (Number.isInteger(x) && (x as number) >= 0 && (x as number) < 24 ? (x as number) : no(422, 'quiet')), q0 = Array.isArray(b.quiet) ? [hour(b.quiet[0]), hour(b.quiet[1])] : [null, null];
    const real = new Set(o.heroes().map((h) => h.id)), fav = [...new Set((Array.isArray(b.fav) ? b.fav : []).map(Number))].filter((x) => real.has(x as number)).slice(0, 200);
    return db.tx(async (q) => {
      const old = await theirs(q, r, u, d), fresh = old?.secret ? null : key();
      await q(`insert into devices (token, user_id, lang, tz, fav, patch, creators, mine, quiet_from, quiet_to, created_at, seen_at, keys, secret, app) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11,$12,$13,$14)
        on conflict (token) do update set user_id = excluded.user_id, lang = excluded.lang, tz = excluded.tz, fav = excluded.fav, patch = excluded.patch, creators = excluded.creators, mine = excluded.mine, app = excluded.app, quiet_from = excluded.quiet_from, quiet_to = excluded.quiet_to, seen_at = excluded.seen_at, keys = excluded.keys, secret = coalesce(devices.secret, excluded.secret)`,
        [d.token, u?.id ?? null, b.lang === 'en' ? 'en' : 'es', tz, JSON.stringify(fav), b.patch === true, b.creators === true, b.mine === true, q0[0], q0[1], at(), d.keys ? JSON.stringify(d.keys) : null, fresh && hash(fresh), b.app === true]);
      return fresh ? { secret: fresh } : {};
    });
  });
  app.on('DELETE', '/api/push', async (r, u) => {
    const d = device(r.body?.token); if (!(await app.use(db.q, `push:${r.who}`, 200))) no(429, 'limit');
    return db.tx(async (q) => { if (await theirs(q, r, u, d)) await q('delete from devices where token = $1', [d.token]); return {}; });
  });
  /** Only for the owner, to their own devices, when they press the button: whether notifications really arrive. */
  app.on('POST', '/api/owner/push-test', async (_r, x) => {
    const u = app.boss(x); if (!(await app.use(db.q, `pushtest:${u.id}`, 20))) no(429, 'limit');
    const list = await db.q<Device>('select * from devices where user_id = $1 order by seen_at desc limit 10', [u.id]), out: { via: string; status: string }[] = [];
    for (const d of list) {
      const title = d.lang === 'en' ? 'LastHit: test' : 'LastHit: prueba', body = d.lang === 'en' ? 'Notifications work on this device.' : 'Las notificaciones funcionan en este dispositivo.';
      const status = await (d.keys ? web(d as Device & { keys: Keys }, { title, body, url: '/settings', tag: 'test' }, 3600, true).then(String) : post('send', [{ to: d.token, title, body, data: { url: '/settings' }, channelId: 'patch' }]).then(async (r) => String((await json(r).catch(() => ({}))).data?.[0]?.status ?? r.status))).catch((e) => (e as Error).name);
      if (d.keys && (status === '404' || status === '410')) await db.q('delete from devices where id = $1', [d.id]);
      out.push({ via: d.keys ? new URL(d.token).hostname : 'Expo', status });
    }
    console.log(`Test notification: ${out.map((x) => `${x.via} ${x.status}`).join(', ') || 'no devices'}.`); return { list: out };
  });
  const web = async (d: { token: string; keys: Keys }, note: { title: string; body: string; url: string; tag: string }, ttl: number, urgent: boolean) => toBrowser({ v: await vapid(), subject: o.origin, token: d.token, keys: d.keys, note, ttl, urgent, now: now(), get });

  const put = async (q: typeof db.q, d: number, kind: Kind, key: string, x: Text, url: string, ref: number | null = null) =>
    (await q('insert into pushes (device_id, kind, key, title, body, url, at, ref) values ($1,$2,$3,$4,$5,$6,$7,$8) on conflict (device_id, key) do nothing returning id', [d, kind, `${kind}:${key}`, x.title, x.body, url, at(), ref])).length;

  /** A new patch: once per phone, naming how many of its heroes changed. A small letter patch that touches none of them says nothing. */
  async function patches() {
    const { latest, notes } = o.news(), get1 = async (k: string) => (await db.q('select value from settings where key = $1', [k]))[0]?.value, set = (q: typeof db.q, k: string, v: unknown) => q('insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value', [k, JSON.stringify(v)]);
    const was = await get1('push_patch'); if (typeof was !== 'string') { await set(db.q, 'push_patch', latest); return; }
    if (!newer(latest, was)) return;
    const base = latest.replace(/[a-z]$/, ''), here = notes?.patch === base ? Object.entries(notes.heroes).filter(([, l]) => l.some((x) => newer(x.v, was))).map(([id]) => Number(id)) : [], known = here.length > 0;
    if (!known) { const seen = await get1('push_seen'); if (seen?.latest !== latest) { await set(db.q, 'push_seen', { latest, at: now() }); return; } if (now() - seen.at < PATIENCE) return; }
    await db.tx(async (q) => {
      // Two servers at once: the one that changes the setting is the one that tells.
      if (!(await q("update settings set value = $1 where key = 'push_patch' and value = $2 returning key", [JSON.stringify(latest), JSON.stringify(was)])).length) return;
      const small = newer(was, base) || was === base;
      for (const d of await q<Device>('select * from devices where patch')) {
        const mine = d.fav.filter((x) => here.includes(x)); if (small && !mine.length) continue;
        await put(q, d.id, 'patch', latest, patchText(d.lang, latest, known ? mine.map(name) : null, d.fav.length > 0), mine.length ? `/patch/${mine[0]}` : '/patch');
      }
    });
  }
  /** The newest big change of the app, once per device. The first server that sees it tells it, and one that is already days old is not news. */
  async function apps() {
    const x = FEATURES.find((y) => y.big), f = x?.big; if (!f || now() - Date.parse(`${x.day}T00:00:00Z`) > 4 * DAY) return;
    const id = hash(f.es).slice(0, 16), was = (await db.q("select value from settings where key = 'push_app'"))[0]?.value; if (was === id) return;
    await db.tx(async (q) => {
      const won = await q("insert into settings (key, value) values ('push_app', $1) on conflict (key) do update set value = excluded.value where settings.value <> excluded.value returning key", [JSON.stringify(id)]);
      // The first time there is nothing to compare with: what is already out is not told.
      if (!won.length || typeof was !== 'string') return;
      for (const d of await q<Device>('select * from devices where app')) await put(q, d.id, 'app', id, appText(d.lang, f), '/news');
    });
  }
  async function creators() {
    const t = now(), rows = await db.q(`select d.id did, d.lang, d.tz, d.quiet_from, d.quiet_to, n.id nid, n.at, g.id gid, g.hero, g.pos, c.name by_name from devices d
      join notices n on n.user_id = d.user_id and n.kind = 'guide' and n.read_at is null join guides g on g.id = (n.data->>'guide')::int and g.state = 'live' join users c on c.id = g.user_id and c.banned_at is null
      join follows f on f.follower = d.user_id and f.creator = c.id
      where d.creators and n.at > $1 and n.at >= d.created_at and n.id > coalesce((select max(p.ref) from pushes p where p.device_id = d.id and p.kind = 'creators'), 0) order by d.id, n.id`, [new Date(t - 3 * DAY)]);
    for (const id of new Set(rows.map((r) => r.did))) {
      const list = rows.filter((r) => r.did === id), d = list[0], l = local(t, d.tz);
      if (isQuiet(l.hour, quietOf(d)) || t - new Date(d.at).getTime() < GROUP) continue;
      await put(db.q, id, 'creators', l.day, creatorsText(d.lang, list.map((g) => ({ by: g.by_name, hero: name(g.hero), pos: g.pos }))), list.length === 1 ? `/g/${d.gid}` : '/notices', list[list.length - 1].nid);
    }
  }
  async function mine() {
    const t = now();
    for (const d of await db.q<Device>('select d.* from devices d where d.mine and exists (select 1 from guides g where g.user_id = d.user_id)')) {
      const l = local(t, d.tz), quiet = quietOf(d), hour = isQuiet(EVENING, quiet) ? (quiet![0] + 23) % 24 : EVENING; if (l.hour < hour || isQuiet(l.hour, quiet)) continue;
      const [last] = await db.q("select max(at) at from pushes where device_id = $1 and kind = 'mine'", [d.id]), since = new Date(Math.max(t - DAY, new Date(d.created_at).getTime(), last?.at ? new Date(last.at).getTime() : 0));
      const got = await db.q(`select g.id, g.hero, x.kind, count(*)::int n, min(x.at) first from guides g join (
          select guide_id, user_id, at, 'like' kind from likes union all select guide_id, user_id, at, 'comment' from comments where state = 'live') x on x.guide_id = g.id
        join users w on w.id = x.user_id and w.banned_at is null where g.user_id = $1 and g.state = 'live' and x.user_id <> $1 and x.at >= $2 group by 1, 2, 3`, [d.user_id, since]);
      if (!got.length) continue;
      const list = [...new Set(got.map((g) => g.id))].map((id) => { const n = (k: string) => got.find((g) => g.id === id && g.kind === k)?.n ?? 0; return { id, hero: name(got.find((g) => g.id === id)!.hero), likes: n('like'), comments: n('comment') }; }).sort((a, b) => b.likes + b.comments - a.likes - a.comments);
      await put(db.q, d.id, 'mine', l.day, mineText(d.lang, list, got.every((g) => local(new Date(g.first).getTime(), d.tz).day === l.day)), list.length === 1 ? `/g/${list[0].id}` : '/mine');
    }
  }
  const post = (path: string, body: unknown) => get(`${EXPO}/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json', ...(o.key ? { authorization: `Bearer ${o.key}` } : {}) }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  /** Phones where the app was deleted are forgotten. */
  const bad = async (id: number, why: string) => (why === 'DeviceNotRegistered' ? db.q('delete from devices where id = (select device_id from pushes where id = $1)', [id]) : db.q("update pushes set state = 'failed', error = $2 where id = $1", [id, why.slice(0, 200)]));

  async function send() {
    const t = now(); await db.q("update pushes set state = 'failed', error = 'interrupted' where state = 'sending' and sent_at < $1", [new Date(t - 10 * MIN)]);
    const rows = await db.q('select p.*, d.token, d.keys, d.tz, d.quiet_from, d.quiet_to, d.patch, d.creators, d.mine, d.app from pushes p join devices d on d.id = p.device_id where p.state = $1 order by p.id limit 1000', ['wait']);
    const old = rows.filter((r) => !r[r.kind] || t - new Date(r.at).getTime() > 2 * DAY).map((r) => r.id); if (old.length) await db.q("update pushes set state = 'dropped' where id = any($1::int[])", [old]);
    const ready = rows.filter((r) => !old.includes(r.id) && !isQuiet(local(t, r.tz).hour, quietOf(r)));
    /** A device that was off doesn't ring in the middle of the night: the message expires when the quiet hours start. */
    const life = (r: any) => { const l = local(t, r.tz), q = quietOf(r); return Math.max(60, q && q[0] !== q[1] ? ((q[0] - l.hour + 24) % 24) * 3600 - l.minute * 60 : 2 * 86_400); };
    // Browsers, a few at a time. Each one has its own service and its own answer.
    const browsers = ready.filter((r) => r.keys);
    for (let i = 0; i < browsers.length; i += 20) await Promise.all(browsers.slice(i, i + 20).map(async (r) => {
      if (!(await db.q("update pushes set state = 'sending', sent_at = $2 where id = $1 and state = 'wait' returning id", [r.id, at()])).length) return;
      const code = await web(r, { title: r.title, body: r.body, url: r.url, tag: r.key }, life(r), r.kind === 'patch').catch((e) => ((e as Error).name === 'TimeoutError' ? -1 : 0));
      if (code >= 200 && code < 300) await db.q("update pushes set state = 'taken' where id = $1", [r.id]);
      else if (code === 404 || code === 410) await db.q('delete from devices where id = $1', [r.device_id]);
      else if (code === 0 || code === 429 || code >= 500) await db.q("update pushes set state = 'wait', sent_at = null where id = $1", [r.id]);
      else await bad(r.id, `${new URL(r.token).hostname} ${code < 0 ? 'timeout' : code}`);
    }));
    ready.splice(0, ready.length, ...ready.filter((r) => !r.keys));
    for (let i = 0; i < ready.length; i += 100) {
      const mineNow = new Set((await db.q("update pushes set state = 'sending', sent_at = $2 where id = any($1::int[]) and state = 'wait' returning id", [ready.slice(i, i + 100).map((r) => r.id), at()])).map((r) => r.id)), part = ready.slice(i, i + 100).filter((r) => mineNow.has(r.id)); if (!part.length) continue;
      const back = () => db.q("update pushes set state = 'wait', sent_at = null where id = any($1::int[])", [part.map((r) => r.id)]);
      const messages = part.map((r) => {
        return { to: r.token, title: r.title, body: r.body, data: { url: r.url }, channelId: r.kind, priority: r.kind === 'patch' ? 'high' : 'normal', ...(r.kind === 'mine' ? {} : { sound: 'default' }), ttl: life(r) };
      });
      let res: Response; try { res = await post('send', messages); } catch (e) { if ((e as Error).name === 'TimeoutError') throw e; await back(); throw e; }
      if (!res.ok) { await back(); throw new Error(`Expo answered ${res.status}`); }
      const got: any[] = (await json(res).catch(() => ({}))).data ?? [];
      for (const [k, r] of part.entries()) { const x = got[k]; if (x?.status === 'ok') await db.q("update pushes set state = 'sent', ticket = $2 where id = $1", [r.id, x.id ?? null]); else await bad(r.id, x?.details?.error ?? x?.message ?? 'no answer'); }
    }
  }
  /** A quarter of an hour later Expo knows whether Apple and Google took them. */
  async function receipts() {
    const rows = await db.q("select id, ticket from pushes where state = 'sent' and ticket is not null and sent_at < $1 and sent_at > $2 order by id limit 300", [new Date(now() - 15 * MIN), new Date(now() - DAY)]); if (!rows.length) return;
    const res = await post('getReceipts', { ids: rows.map((r) => r.ticket) }); if (!res.ok) throw new Error(`Expo answered ${res.status}`);
    const got = (await json(res)).data ?? {};
    for (const r of rows) { const x = got[r.ticket]; if (x?.status === 'ok') await db.q("update pushes set state = 'taken' where id = $1", [r.id]); else if (x?.status === 'error') await bad(r.id, x.details?.error ?? x.message ?? 'error'); }
  }
  let busy = false;
  /** One round. Each part on its own, so one that fails doesn't stop the others. */
  async function pass() {
    if (busy) return; busy = true;
    try { for (const [what, part] of [['patches', patches], ['apps', apps], ['creators', creators], ['mine', mine], ['send', send], ['receipts', receipts]] as const) await part().catch((e) => console.error(`notifications, ${what}:`, (e as Error).message)); }
    finally { busy = false; }
  }
  /** Who hasn't opened the app in half a year stops getting them. */
  const tidy = async () => { await db.q('delete from devices where seen_at < $1', [new Date(now() - 180 * DAY)]); await db.q('delete from pushes where at < $1', [new Date(now() - 30 * DAY)]); };
  return { pass, tidy };
}
