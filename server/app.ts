/** The creators server. Every rule about who may do what lives here, not in the app. */
import type { Plan } from '../src/subs';
import { AGHS, blankSwap, buildProblem, neuProblem, readNeu, type NeuTiers, emptyBuild, hasBuild, LEAST, MAX_WHY, onlyPoints, PHASES, readAghs, readSwaps, swapProblem, withNames, type Build, glued } from '../src/creators';
import { clean } from '../src/scan/keys';
import type { Hero, StaticData } from '../src/types';
import { Busy, fits, hash, tidyEmail, token } from './auth';
import type { Db, Q } from './db';
import { brake } from './net';
import { avatar, channel, describe, runsOut, type Channel, type Video } from './videos';
import { hasLink, judge, plain } from './words';

export interface Request { method: string; path: string; query?: Record<string, string>; token?: string; who?: string; body?: any; /** Their session was made longer: a browser gets its cookie again. */ renewed?: boolean }
export interface Options {
  db: Db; facts: () => StaticData; patch: () => string; /** Today's tiers of neutral items. Without them a guide can't recommend any. */ neutral?: () => NeuTiers; /** With its letter, such as 7.42a: what a guide says it was written for. */ latest?: () => string; now?: () => number; get?: typeof fetch;
  twitch?: () => Promise<Record<string, string> | null>;
  /** Where people can write to LastHit, if there is an address. */ contact?: string | null;
  /** Everybody can connect their Dota account. Until then, only the owner. */ steam?: boolean;
}
export class Refused extends Error { constructor(public status: number, public code: string, public more: Record<string, unknown> = {}) { super(code); } }
const no = (status: number, code: string, more?: Record<string, unknown>): never => { throw new Refused(status, code, more); };

export const DAY = 86_400_000;
/** Days a device stays signed in without opening LastHit. Every visit counts again. */
export const STAY = 60;
/** Accounts younger than this can't post links and publish less. */
export const AGE = 3 * DAY;
export const LIMITS = { guides: 3, guidesNew: 1, /** Guides somebody can publish in one day counting the ones they deleted. Only against abuse. */ posts: 12, /** Saved changes a day, all guides together. Only against abuse. */ edits: 60, comments: 20, commentsNew: 5, likes: 200, follows: 100, reports: 20, feedback: 5, crashes: 10, /** Times a day somebody can have links looked up. */ links: 40 };
/** Questions a minute from one address, all together and searching. */
export const FAST = { all: 600, search: 40 };
export const SIZE = { title: [LEAST.title, 80], body: [LEAST.body, 6000], comment: [2, 800], bio: 300, videos: 4, channels: 3, feedback: [5, 1000] } as const;
/** This many different accounts with some age hide something until the owner looks. */
const HIDE_AT = 5;
const REASONS = ['insult', 'racism', 'spam', 'wrong', 'other'];
export const RESERVED = /^(lasthit|valve|dota2?|steam|admin\w*|moderador\w*|moderator\w*|soporte|support|staff|oficial|official|owner|system|sistema)$/;

export interface User { id: number; name: string; email: string; lang: 'es' | 'en'; verified: boolean; owner: boolean; banned_at: Date | null; created_at: Date; bio: string; channels: Channel[]; photo: string | null; pass: string; prefs: Prefs | null; /** Their public Dota number, if they connected Steam. */ dota: string | null; dota_gift: boolean; /** Every Dota account they connected, oldest first. `dota` is the one in use. */ dotas?: (string | number)[] }
/** What a person chose, the same on all their devices: their heroes and their positions. */
export interface Prefs { fav?: number[]; roles?: number[]; /** The live panel's keys (src/scan/keys.ts). */ keys?: unknown; /** Which notifications they want. */ alerts?: { patch: boolean; creators: boolean; mine: boolean; quiet: [number, number] | null } }
const whole = (v: unknown, max: number, top: number) => [...new Set((Array.isArray(v) ? v : []).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n <= top))].slice(0, max);
export const str = (v: unknown, max = 10_000) => (typeof v === 'string' ? v.slice(0, max + 1) : '');
const tidy = (v: unknown, max?: number) => str(v, max).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
const id = (v: string) => (/^\d{1,9}$/.test(v) ? Number(v) : no(404, 'none'));
const sec = (d: Date | null) => (d ? Math.floor(new Date(d).getTime() / 1000) : null);

export function createApp(o: Options) {
  const { db } = o, letter = () => o.latest?.() ?? o.patch(), now = o.now ?? Date.now, get = o.get ?? fetch, at = () => new Date(now()), today = () => at().toISOString().slice(0, 10), slow = brake(now);

  /** Counts one use and says whether it still fits. */
  async function use(q: Q, key: string, max: number, win = today()) {
    const [r] = await q('insert into limits (key, win, n, at) values ($1,$2,1,$3) on conflict (key, win) do update set n = limits.n + 1 returning n', [key, win, at()]);
    return r.n <= max;
  }
  const young = (u: User) => !u.verified && !u.owner && now() - new Date(u.created_at).getTime() < AGE;
  async function who(r: Request): Promise<User | null> {
    if (!r.token) return null;
    const h = hash(r.token), [u] = await db.q<User & { since: Date }>(`select u.*, (select coalesce(json_agg(d.dota order by d.at, d.dota), '[]'::json) from dotas d where d.user_id = u.id) dotas, s.at since from sessions s join users u on u.id = s.user_id where s.hash = $1 and s.at > $2`, [h, new Date(now() - STAY * DAY)]);
    if (!u || u.banned_at) return null;
    // Who keeps coming stays signed in.
    if (new Date(u.since).getTime() < now() - 15 * DAY) { await db.q('update sessions set at = $2 where hash = $1', [h, at()]); r.renewed = true; }
    await db.q('update users set seen_at = $2 where id = $1 and seen_at < $3', [u.id, at(), new Date(now() - 15 * 60_000)]);
    return u;
  }
  const need = (u: User | null): User => u ?? no(401, 'login');
  const boss = (u: User | null): User => (u?.owner ? u : no(403, 'owner'));
  const open = async (user: number, q: Q = db.q) => { const t = token(); await q('insert into sessions (hash, user_id, at) values ($1,$2,$3)', [hash(t), user, at()]); return t; };
  const me = (u: User) => ({ name: u.name, email: u.email, lang: u.lang, bio: u.bio, channels: u.channels, photo: u.photo, verified: u.verified, owner: u.owner, prefs: u.prefs?.fav ? { fav: u.prefs.fav, roles: u.prefs.roles } : null, alerts: u.prefs?.alerts ?? null, keys: u.prefs?.keys ?? null, dota: u.dota ? Number(u.dota) : null, dotas: (u.dotas ?? []).map(Number), gift: u.dota_gift, steam: !!o.steam || u.owner, linksFrom: young(u) ? sec(new Date(new Date(u.created_at).getTime() + AGE)) : null });

  const meOf = async (user: number) => me((await db.q<User>(`select u.*, (select coalesce(json_agg(d.dota order by d.at, d.dota), '[]'::json) from dotas d where d.user_id = u.id) dotas from users u where u.id = $1`, [user]))[0]);
  /** Refuses bad words. Returns true when a person must look first. */
  function words(fields: Record<string, string>, name = false) {
    let hold = false;
    for (const [field, text] of Object.entries(fields)) {
      const v = judge(text, name); if (v === 'block') no(422, 'words', { field }); if (v === 'hold') hold = true;
      if (hasLink(text)) no(422, 'link', { field });
    }
    return hold;
  }
  const size = (text: string, [min, max]: readonly [number, number], field: string) => { if (text.length < min) no(422, 'short', { field, min }); if (text.length > max) no(422, 'long', { field, max }); };

  /** The picture comes from the channel, and anybody can name somebody else's channel: people see it once a person at LastHit checked whose it is. */
  const by = (r: any) => ({ name: r.by_name, photo: r.by_verified ? r.by_photo : null, verified: r.by_verified });
  /** TikTok's pictures change address every day or two, so they go through this server, which knows the current one. */
  const shown = (gid: number, list: Video[]) => list.map((v, i) => ({ ...v, thumb: v.p === 'tiktok' && v.thumb ? `/t/${gid}/${i}?v=${v.id}` : v.thumb }));
  const card = (r: any) => {
    const all = shown(r.id, r.videos), v = all.find((x) => x.thumb) ?? all[0];
    return { id: r.id, hero: r.hero, pos: r.pos, title: r.title, by: by(r), patch: r.patch, old: r.patch.replace(/[a-z]$/, '') !== o.patch(), lang: r.lang, likes: r.likes, comments: r.n_comments, at: sec(r.created_at), upd: sec(r.updated_at), video: v ? { p: v.p, thumb: v.thumb } : null, state: r.state };
  };
  const CARD = `select g.*, u.name by_name, u.photo by_photo, u.verified by_verified, (select count(*)::int from comments c join users cu on cu.id = c.user_id where c.guide_id = g.id and c.state = 'live' and cu.banned_at is null) n_comments
    from guides g join users u on u.id = g.user_id where u.banned_at is null`;
  const live = (u: User | null, n: number) => ({ sql: ` and g.state = 'live' and not exists (select 1 from blocks b where b.user_id = $${n} and b.other = g.user_id)`, arg: u?.id ?? 0 });

  async function guideRow(gid: number, u: User | null) {
    const [g] = await db.q(`${CARD} and g.id = $1`, [gid]);
    if (!g || (g.state !== 'live' && !(u && (u.id === g.user_id || u.owner)))) no(404, 'none');
    return g;
  }
  /** Tells the followers, once per guide, when people can read it. */
  async function announce(q: Q, gid: number) {
    const [g] = await q("update guides set announced = true where id = $1 and state = 'live' and not announced returning id, user_id, hero, pos, title", [gid]);
    if (!g) return;
    await q(`insert into notices (user_id, kind, data, at) select f.follower, 'guide', jsonb_build_object('guide', $1::int, 'by', u.name, 'hero', $2::int, 'pos', $3::int, 'title', $4::text), $5
      from follows f join users u on u.id = f.creator where f.creator = $6 and not exists (select 1 from blocks b where b.user_id = f.follower and b.other = f.creator)`, [g.id, g.hero, g.pos, g.title, at(), g.user_id]);
  }
  const tell = (q: Q, user: number, kind: string, data: unknown) => q('insert into notices (user_id, kind, data, at) values ($1,$2,$3,$4)', [user, kind, JSON.stringify(data), at()]);

  async function readGuide(b: any, u: User, first: (g: { hero: Hero; title: string; body: string }) => Promise<unknown>) {
    const hero = o.facts().heroes.find((h) => h.id === Number(b?.hero)) ?? no(422, 'hero', { field: 'hero' });
    const pos = [1, 2, 3, 4, 5].includes(Number(b.pos)) ? Number(b.pos) : no(422, 'pos', { field: 'pos' });
    const title = tidy(b.title, SIZE.title[1]).replace(/\s+/g, ' '), body = tidy(b.body, SIZE.body[1]);
    size(title, SIZE.title, 'title'); size(body, SIZE.body, 'body');
    // Some keyboards and programs lose the spaces. Nobody publishes "Guiadeprueba" without being told.
    const stuck = glued(title, body); if (stuck) no(422, 'spaces', { field: stuck });
    const raw = b.build ?? emptyBuild(), swaps = readSwaps(raw.swaps).map((s) => ({ ...s, why: tidy(s.why, MAX_WHY).replace(/\s+/g, ' ') })).filter((s) => !blankSwap(s));
    const aghs = readAghs(raw.aghs); for (const k of AGHS) if (aghs?.[k]) aghs[k].why = tidy(aghs[k].why, MAX_WHY).replace(/\s+/g, ' ');
    const tiers = o.neutral?.() ?? [], neu = readNeu(raw.neu)?.map((x) => ({ ...x, why: tidy(x.why, MAX_WHY).replace(/\s+/g, ' ') })); if (neuProblem(neu, tiers)) no(422, 'neu', { field: 'neu' });
    const said = [...swaps.map((s) => s.why), ...AGHS.map((k) => aghs?.[k]?.why), ...(neu ?? []).map((x) => x.why)].filter(Boolean).join('\n'); if (/\S{40,}/.test(said)) no(422, 'spaces', { field: 'swaps' });
    const hold = words({ title, body, swaps: said });
    const build: Build = { order: onlyPoints(str(raw.order, 40)), tal: Array.isArray(raw.tal) ? raw.tal.slice(0, 5) : [], items: Object.fromEntries(PHASES.map((p) => [p, Array.isArray(raw.items?.[p]) ? raw.items[p].map(String).slice(0, 20) : []])) as Build['items'], ...(swaps.length ? { swaps } : {}), ...(aghs ? { aghs } : {}), ...(neu ? { neu } : {}), ...(raw.base === true ? { base: true as const } : {}) };
    const odd = swapProblem(hero, swaps, o.facts().items, o.facts().heroes); if (odd) no(422, `swap_${odd}`, { field: 'swaps' });
    const problem = buildProblem(hero, build, o.facts().items); if (problem) no(422, 'build', { field: 'build', problem });
    const links = (Array.isArray(b.videos) ? b.videos : []).map((x: unknown) => str(x, 300).trim()).filter(Boolean);
    if (links.length > SIZE.videos) no(422, 'videos', { field: 'videos', max: SIZE.videos });
    if (links.length && young(u)) no(403, 'young', { field: 'videos', from: me(u).linksFrom });
    // Every limit is counted before going out to look at the links.
    await first({ hero, title, body }); if (links.length && !(await use(db.q, `links:${u.id}`, LIMITS.links))) no(429, 'limit');
    const videos: Video[] = await Promise.all(links.map(async (x: string, i: number) => {
      const v = await describe(x, get, o.twitch, now()).catch(() => no(422, 'gone', { field: 'videos', at: i }));
      if (!v) return no(422, 'video', { field: 'videos', at: i });
      // A video title is somebody else's text: it is only shown when it is clean.
      return judge(v.title) === 'ok' ? v : { ...v, title: '' };
    }));
    return { hero, pos, title, body, build: hasBuild(build) || swaps.length || aghs || neu ? withNames(hero, build, o.facts().items, tiers) : null, videos: [...new Map(videos.map((v) => [v.url, v])).values()], hold, lang: b.lang === 'en' ? 'en' : 'es' };
  }

  type Handler = (r: Request, u: User | null, m: string[]) => Promise<unknown>;
  const routes: [string, RegExp, Handler][] = [];
  const on = (method: string, path: string, fn: Handler) => routes.push([method, new RegExp(`^${path.replace(/:\w+/g, '([^/]+)')}$`), fn]);

  // Signing up, in and out is in accounts.ts.
  on('GET', '/api/state', async (_r, u) => ({ signups: await app.isOpen(), /** Whether anybody has published: without a guide, the app keeps Creators out of its main menu. */ guides: (await db.q("select 1 from guides g join users u on u.id = g.user_id where g.state = 'live' and u.banned_at is null limit 1")).length > 0, steam: !!o.steam, patch: o.patch(), contact: o.contact ?? null, me: u ? me(u) : null, unread: u ? (await db.q("select count(*)::int n from notices where user_id = $1 and read_at is null", [u.id]))[0].n : 0, /** Not there at all while the overlay's plan is closed. */ plan: await app.planOf(u) }));
  on('PATCH', '/api/me', async (r, x) => {
    const u = need(x), b = r.body ?? {};
    if (b.lang === 'es' || b.lang === 'en') await db.q('update users set lang = $2 where id = $1', [u.id, b.lang]);
    if (b.prefs && typeof b.prefs === 'object') await db.q("update users set prefs = coalesce(prefs, '{}') || $2 where id = $1", [u.id, JSON.stringify({ fav: whole(b.prefs.fav, 200, 9999), roles: whole(b.prefs.roles, 5, 5) })]);
    // The keys they chose for the live panel: only known actions and keys are kept.
    if (b.keys && typeof b.keys === 'object') await db.q("update users set prefs = coalesce(prefs, '{}') || $2 where id = $1", [u.id, JSON.stringify({ keys: clean(b.keys) })]);
    // Which notifications they want. It's the account's, so it can be chosen anywhere and changes at once on every device of theirs that has them on.
    if (b.alerts && typeof b.alerts === 'object') {
      const a = b.alerts, hour = (h: unknown) => (Number.isInteger(h) && (h as number) >= 0 && (h as number) < 24 ? (h as number) : no(422, 'quiet')), quiet = Array.isArray(a.quiet) ? [hour(a.quiet[0]), hour(a.quiet[1])] : null, k = [a.patch === true, a.creators === true, a.mine === true, a.app === true];
      await db.tx(async (q) => {
        await q("update users set prefs = coalesce(prefs, '{}') || $2 where id = $1", [u.id, JSON.stringify({ alerts: { patch: k[0], creators: k[1], mine: k[2], app: k[3], quiet } })]);
        await q('update devices set patch = $2, creators = $3, mine = $4, app = $5, quiet_from = $6, quiet_to = $7 where user_id = $1', [u.id, ...k, quiet?.[0] ?? null, quiet?.[1] ?? null]);
      });
    }
    if (typeof b.bio === 'string') {
      const bio = tidy(b.bio, SIZE.bio); size(bio, [0, SIZE.bio], 'bio');
      if (words({ bio })) no(422, 'words', { field: 'bio' });
      await db.q('update users set bio = $2 where id = $1', [u.id, bio]);
    }
    if (Array.isArray(b.channels)) {
      const links = b.channels.map((c: unknown) => str(c, 200).trim()).filter(Boolean);
      if (links.length && young(u)) no(403, 'young', { field: 'channels', from: me(u).linksFrom });
      if (links.length > SIZE.channels) no(422, 'videos', { field: 'channels', max: SIZE.channels });
      // A channel that was checked stays checked. A new one starts without its mark, also for a verified account.
      const list: Channel[] = links.map((c: string, i: number) => { const x = channel(c) ?? no(422, 'channel', { field: 'channels', at: i }); return u.owner || (u.channels as Channel[]).some((y) => y.ok && y.url === x.url) ? { ...x, ok: true as const } : x; });
      if (list.some((c) => judge(c.name, true) !== 'ok')) no(422, 'words', { field: 'channels' });
      if (!(await use(db.q, `channels:${u.id}`, 10))) no(429, 'limit');
      await db.q('update users set channels = $2, photo = $3 where id = $1', [u.id, JSON.stringify(list), await avatar(u.verified ? list.filter((c) => c.ok) : list, get, o.twitch)]);
    }
    if (typeof b.password === 'string') await app.onPassword(r, u);
    return meOf(u.id);
  });
  on('POST', '/api/me/delete', async (r, x) => {
    const u = need(x);
    if (!(await use(db.q, `password:${u.id}`, 10))) no(429, 'limit');
    if (!(await fits(str(r.body?.password, 200), u.pass))) no(403, 'wrongPass', { field: 'password' });
    await app.onGone(u);
    await db.tx(async (q) => {
      const liked = await q('delete from likes where user_id = $1 returning guide_id', [u.id]);
      if (liked.length) await q('update guides set likes = (select count(*) from likes l where l.guide_id = guides.id) where id = any($1::int[])', [liked.map((l) => l.guide_id)]);
      await q('update feedback set email = null where user_id = $1', [u.id]);
      await q('delete from users where id = $1', [u.id]);
    });
    return {};
  });

  // Reading.
  on('GET', '/api/guides', async (r, u) => {
    const p = r.query ?? {}, args: unknown[] = [], block = live(u, 1); args.push(block.arg);
    let sql = CARD + block.sql; const add = (text: string, v: unknown) => { args.push(v); sql += ` and ${text.replace('?', `$${args.length}`)}`; };
    if (p.hero) add('g.hero = ?', id(p.hero));
    if (p.heroes) add('g.hero = any(?::int[])', p.heroes.split(',').slice(0, 40).map(id));
    if (p.pos) add('g.pos = ?', id(p.pos));
    // Only from the creators this person follows. Without an account they follow nobody.
    const mine = p.following === '1'; if (mine) add('exists (select 1 from follows f where f.follower = ? and f.creator = g.user_id)', u?.id ?? 0);
    if (p.now === '1') add("regexp_replace(g.patch, '[a-z]$', '') = ?", o.patch());
    const page = Math.max(0, Math.min(50, Math.floor(Number(p.page)) || 0));
    const rows = await db.q(`${sql} order by ${p.sort === 'new' ? 'g.created_at desc' : 'g.likes desc, g.created_at desc'}, g.id desc limit 21 offset ${20 * page}`, args);
    const [f] = mine ? await db.q('select count(*)::int n from follows f join users u on u.id = f.creator where f.follower = $1 and u.banned_at is null', [u?.id ?? 0]) : [];
    return { list: rows.slice(0, 20).map(card), more: rows.length > 20, ...(f ? { follows: f.n } : {}) };
  });
  on('GET', '/api/guides/:id', async (_r, u, [g0]) => {
    const g = await guideRow(id(g0), u), v = u?.id ?? 0;
    const [x] = await db.q(`select exists (select 1 from likes where user_id = $1 and guide_id = $2) liked, exists (select 1 from follows where follower = $1 and creator = $3) following,
      (select count(*)::int from follows where creator = $3) followers, (select channels from users where id = $3) channels`, [v, g.id, g.user_id]);
    const comments = await db.q(`select c.id, c.body, c.at, c.state, c.user_id, u.name by_name, u.photo by_photo, u.verified by_verified from comments c join users u on u.id = c.user_id
      where c.guide_id = $1 and u.banned_at is null and (c.state = 'live' or c.user_id = $2) and not exists (select 1 from blocks b where b.user_id = $2 and b.other = c.user_id) order by c.at desc limit 100`, [g.id, v]);
    // A Twitch video saved without its picture is asked for again, behind the reader's back, once there is a key: its public page has none.
    if ((g.videos as Video[]).some((w) => w.p === 'twitch' && !w.thumb)) o.twitch?.().then((keys) => { if (keys) (g.videos as Video[]).forEach((w, i) => { if (w.p === 'twitch' && !w.thumb) thumb(g.id, i).catch(() => {}); }); }).catch(() => {});
    return { ...card(g), body: g.body, build: g.build, videos: shown(g.id, g.videos), liked: x.liked, following: x.following, followers: x.followers, channels: x.channels, mine: v === g.user_id,
      list: comments.map((c) => ({ id: c.id, body: c.body, at: sec(c.at), by: by(c), state: c.state, mine: c.user_id === v })) };
  });
  on('GET', '/api/search', async (r, u) => {
    if (!slow(`search:${r.who}`, FAST.search)) no(429, 'limit');
    const q = plain(str(r.query?.q, 40).trim()).replace(/[\\%_]/g, '\\$&'); if (q.length < 2) return { list: [] };
    const rows = await db.q(`${PEOPLE} and u.key like $1 and not exists (select 1 from blocks b where b.user_id = $2 and b.other = u.id) order by (u.key like $3) desc, likes desc, u.id limit 20`, [`%${q}%`, u?.id ?? 0, `${q}%`]);
    return { list: rows.map(person) };
  });
  const PEOPLE = `select * from (select u.*, (select coalesce(sum(g.likes),0)::int from guides g where g.user_id = u.id and g.state = 'live') likes, (select count(*)::int from guides g where g.user_id = u.id and g.state = 'live') guides,
    (select count(*)::int from follows f where f.creator = u.id) followers, (select min(g.created_at) from guides g where g.user_id = u.id and g.state = 'live') since from users u) u where u.banned_at is null`;
  const person = (p: any) => ({ name: p.name, photo: p.verified ? p.photo : null, verified: p.verified, likes: p.likes, guides: p.guides, followers: p.followers, since: sec(p.since) });
  on('GET', '/api/users/:name', async (_r, u, [name]) => {
    const [p] = await db.q(`${PEOPLE} and u.key = $1`, [plain(name)]); if (!p) no(404, 'none');
    const mine = u?.id === p.id, v = u?.id ?? 0;
    const rows = await db.q(`${CARD} and g.user_id = $1 ${mine ? '' : "and g.state = 'live'"} order by g.created_at desc limit 100`, [p.id]);
    const [x] = await db.q('select exists (select 1 from follows where follower = $1 and creator = $2) following, exists (select 1 from blocks where user_id = $1 and other = $2) blocked', [v, p.id]);
    return { ...person(p), bio: p.bio, channels: p.channels, mine, ...x, list: x.blocked ? [] : rows.map(card) };
  });
  // Invitations: a link with the person's name. It gives nothing in exchange, it only counts.
  on('GET', '/api/invite', async (_r, x) => ({ friends: (await db.q('select count(*)::int n from users where invited_by = $1', [need(x).id]))[0].n }));
  on('GET', '/api/invite/:name', async (_r, _u, [name]) => {
    const [p] = await db.q('select name, photo, verified, lang from users where key = $1 and banned_at is null', [plain(name)]);
    return p ? { ...p, photo: p.verified ? p.photo : null } : no(404, 'none');
  });
  on('GET', '/api/ranking', async (_r, u) => {
    const b = live(u, 1), week = new Date(now() - 7 * DAY);
    const top = await db.q(`${PEOPLE} and u.likes > 0 order by u.likes desc, u.id limit 20`);
    const hot = await db.q(`select x.*, (select count(*)::int from likes l where l.guide_id = x.id and l.at > $2) wk from (${CARD}${b.sql}) x where exists (select 1 from likes l where l.guide_id = x.id and l.at > $2) order by wk desc, x.likes desc, x.id limit 20`, [b.arg, week]);
    const fresh = await db.q(`${PEOPLE} and u.since > $1 order by u.since desc limit 20`, [new Date(now() - 30 * DAY)]);
    return { top: top.map(person), week: hot.map((g) => ({ ...card(g), week: g.wk })), fresh: fresh.map(person) };
  });
  on('GET', '/api/home', async (_r, u) => {
    const b = live(u, 1), [f] = await db.q("select value from settings where key = 'featured'");
    const pick = f ? await db.q(`${CARD}${b.sql} and g.id = $2`, [b.arg, f.value]) : [];
    return { featured: pick[0] ? card(pick[0]) : null };
  });

  // Counting views and video taps, once per visitor and day. The author's own don't count.
  const count = (what: 'views' | 'clicks'): Handler => async (r, u, [g0]) => {
    const g = await guideRow(id(g0), u); if (u?.id === g.user_id || g.state !== 'live') return {};
    const v = what === 'clicks' ? `clicks${(g.videos as Video[])[Number(r.body?.i)] ? Number(r.body.i) : no(404, 'none')}` : what;
    await db.tx(async (q) => {
      const [first] = await q('insert into visits (guide_id, what, who, day) values ($1,$2,$3,$4) on conflict do nothing returning 1 x', [g.id, v, hash(`${u ? `u${u.id}` : r.who}|${g.id}|${today()}`).slice(0, 24), today()]);
      if (first) await q(`insert into counts (guide_id, day, ${what}) values ($1,$2,1) on conflict (guide_id, day) do update set ${what} = counts.${what} + 1`, [g.id, today()]);
    });
    return {};
  };
  on('POST', '/api/guides/:id/view', count('views'));
  on('POST', '/api/guides/:id/click', count('clicks'));

  // Writing.
  /** What is left of today. Only guides that are really published count: a try that failed, or a guide they deleted, takes nothing. The day ends at 00:00 UTC. */
  async function quota(q: Q, u: User) {
    const max = young(u) ? LIMITS.guidesNew : LIMITS.guides, used = await q('select key, n from limits where key = any($1) and win = $2', [[`posts:${u.id}`, `edits:${u.id}`], today()]), n = used.find((l) => l.key === `posts:${u.id}`), e = used.find((l) => l.key === `edits:${u.id}`);
    const list = await q("select id, hero, title, state from guides where user_id = $1 and created_at >= $2::timestamptz order by id", [u.id, `${today()}T00:00:00Z`]);
    const posts = n?.n ?? 0, why = u.owner ? null : list.length >= max ? 'limitGuides' as const : posts >= LIMITS.posts ? 'limitPosts' as const : null;
    return { max, posts, why, edits: (e?.n ?? 0) >= LIMITS.edits ? 'limitEdits' as const : null, again: Date.parse(`${today()}T00:00:00Z`) / 1000 + 86_400, list: list.filter((g) => g.state !== 'removed').map((g) => ({ id: g.id, hero: g.hero, title: g.title })) };
  }
  /** Asked when the page for a new guide opens, so nobody fills it in for nothing. */
  on('GET', '/api/quota', async (_r, x) => { const { max, why, edits, again, list } = await quota(db.q, need(x)); return { max, why, edits, again, list }; });
  on('POST', '/api/guides', async (r, x) => {
    const u = need(x);
    type New = { hero: Hero; title: string; body: string };
    /** Another guide of theirs with this title or this text. `same`: exactly this one, saved moments ago, when the answer never reached them. */
    const twin = async (q: Q, g: New) => {
      const [t] = await q("select id, state, title = $3 and body = $4 and created_at > $5 same from guides where user_id = $1 and hero = $2 and state <> 'removed' and (lower(title) = lower($3) or body = $4) order by (title = $3 and body = $4) desc, id desc", [u.id, g.hero.id, g.title, g.body, new Date(now() - DAY)]);
      if (t && !t.same) no(409, 'twice', { field: 'title' }); return t ? { id: t.id, state: t.state } : null;
    };
    const full = async (q: Q) => { const a = await quota(q, u); if (a.why) no(429, a.why, { max: a.max, again: a.again }); return a; };
    // Asked before looking at the links, and once more inside the same step that saves it.
    const g = await readGuide(r.body, u, async (g) => { if (!(await twin(db.q, g))) await full(db.q); });
    return db.tx(async (q) => {
      // Two tries at the same moment go one after the other.
      await q('select 1 from users where id = $1 for update', [u.id]);
      const saved = await twin(q, g);
      if (saved) { await q('update guides set pos=$2, build=$3, videos=$4, lang=$5 where id=$1', [saved.id, g.pos, JSON.stringify(g.build), JSON.stringify(g.videos), g.lang]); return saved; }
      const { posts, max } = await full(q); await use(q, `posts:${u.id}`, LIMITS.posts);
      const [n] = await q('insert into guides (user_id, hero, pos, title, body, build, videos, patch, lang, state, created_at, updated_at) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11) returning id, state',
        [u.id, g.hero.id, g.pos, g.title, g.body, JSON.stringify(g.build), JSON.stringify(g.videos), letter(), g.lang, g.hold ? 'review' : 'live', at()]);
      // Publishing and deleting over and over doesn't tell the followers every time.
      if (!u.owner && posts >= max) await q('update guides set announced = true where id = $1', [n.id]); else await announce(q, n.id);
      return { id: n.id, state: n.state };
    });
  });
  on('PUT', '/api/guides/:id', async (r, x, [g0]) => {
    const u = need(x), old = await guideRow(id(g0), u);
    if (old.user_id !== u.id || old.state === 'removed') no(403, 'notYours');
    const same0 = (r.body?.videos ?? []).every?.((l: unknown) => (old.videos as Video[]).some((v) => v.url === l));
    const g = await readGuide(same0 ? { ...r.body, videos: [] } : r.body, u, async () => { if (!(await use(db.q, `edits:${u.id}`, LIMITS.edits))) no(429, 'limitEdits'); });
    if (same0) g.videos = (old.videos as Video[]).filter((v) => r.body.videos.includes(v.url));
    // Only the author can say the guide holds on the new patch. Fixing a typo doesn't.
    const patch = r.body.checked === true ? letter() : old.patch;
    return db.tx(async (q) => {
      const [n] = await q(`update guides set hero=$2, pos=$3, title=$4, body=$5, build=$6, videos=$7, patch=$8, lang=$9, state = case when $10 or state = 'review' then 'review' else 'live' end, cleared = cleared and not $10, updated_at=$11 where id=$1 returning id, state`,
        [old.id, g.hero.id, g.pos, g.title, g.body, JSON.stringify(g.build), JSON.stringify(g.videos), patch, g.lang, g.hold, at()]);
      return { id: n.id, state: n.state };
    });
  });
  on('DELETE', '/api/guides/:id', async (_r, x, [g0]) => { const u = need(x), g = await guideRow(id(g0), u); if (g.user_id !== u.id) no(403, 'notYours'); await db.q('delete from guides where id = $1', [g.id]); return {}; });
  const like = (yes: boolean): Handler => async (_r, x, [g0]) => {
    const u = need(x), g = await guideRow(id(g0), u); if (g.user_id === u.id) no(403, 'ownLike');
    return db.tx(async (q) => {
      if (yes) { if (!(await use(q, `likes:${u.id}`, LIMITS.likes))) no(429, 'limit'); await q('insert into likes (user_id, guide_id, at) values ($1,$2,$3) on conflict do nothing', [u.id, g.id, at()]); }
      else await q('delete from likes where user_id = $1 and guide_id = $2', [u.id, g.id]);
      // The row lock makes two likes at the same moment count one after the other.
      await q('select 1 from guides where id = $1 for update', [g.id]);
      const [n] = await q('update guides set likes = (select count(*) from likes where guide_id = $1) where id = $1 returning likes', [g.id]);
      return { liked: yes, likes: n.likes };
    });
  };
  on('POST', '/api/guides/:id/like', like(true));
  on('DELETE', '/api/guides/:id/like', like(false));
  on('POST', '/api/guides/:id/comments', async (r, x, [g0]) => {
    const u = need(x), g = await guideRow(id(g0), u), body = tidy(r.body?.body, SIZE.comment[1]);
    size(body, SIZE.comment, 'comment'); const hold = words({ comment: body });
    const [blocked] = await db.q('select 1 from blocks where user_id = $1 and other = $2', [g.user_id, u.id]); if (blocked) no(403, 'blocked');
    return db.tx(async (q) => {
      const [twin] = await q('select 1 from comments where user_id = $1 and lower(body) = lower($2) and at > $3', [u.id, body, new Date(now() - DAY)]); if (twin) no(409, 'twice', { field: 'comment' });
      const [fast] = await q('select 1 from comments where user_id = $1 and at > $2', [u.id, new Date(now() - 15_000)]); if (fast) no(429, 'fast');
      const max = young(u) ? LIMITS.commentsNew : LIMITS.comments;
      if (!u.owner && !(await use(q, `comments:${u.id}`, max))) no(429, 'limitComments', { max });
      const [c] = await q('insert into comments (guide_id, user_id, body, state, at) values ($1,$2,$3,$4,$5) returning id', [g.id, u.id, body, hold ? 'review' : 'live', at()]);
      return { id: c.id, body, at: sec(at()), by: { name: u.name, photo: u.verified ? u.photo : null, verified: u.verified }, state: hold ? 'review' : 'live', mine: true };
    });
  });
  on('DELETE', '/api/comments/:id', async (_r, x, [c0]) => { const u = need(x), [c] = await db.q('delete from comments where id = $1 and user_id = $2 returning id', [id(c0), u.id]); if (!c) no(404, 'none'); return {}; });

  const other = async (name: string, u: User) => { const [p] = await db.q<User>('select * from users where key = $1 and banned_at is null', [plain(name)]); if (!p) no(404, 'none'); if (p.id === u.id) no(403, 'self'); return p; };
  on('POST', '/api/users/:name/follow', async (r, x, [name]) => {
    const u = need(x), p = await other(name, u); if (!(await use(db.q, `follows:${u.id}`, LIMITS.follows))) no(429, 'limit');
    const [g] = r.body?.guide ? await db.q('select id from guides where id = $1 and user_id = $2', [id(String(r.body.guide)), p.id]) : [];
    await db.q('insert into follows (follower, creator, guide_id, at) values ($1,$2,$3,$4) on conflict do nothing', [u.id, p.id, g?.id ?? null, at()]);
    return { following: true };
  });
  on('DELETE', '/api/users/:name/follow', async (_r, x, [name]) => { const u = need(x), p = await other(name, u); await db.q('delete from follows where follower = $1 and creator = $2', [u.id, p.id]); return { following: false }; });
  on('POST', '/api/users/:name/block', async (_r, x, [name]) => {
    const u = need(x), p = await other(name, u);
    await db.tx(async (q) => { await q('insert into blocks (user_id, other) values ($1,$2) on conflict do nothing', [u.id, p.id]); await q('delete from follows where (follower = $1 and creator = $2) or (follower = $2 and creator = $1)', [u.id, p.id]); });
    return { blocked: true };
  });
  on('DELETE', '/api/users/:name/block', async (_r, x, [name]) => { const u = need(x), p = await other(name, u); await db.q('delete from blocks where user_id = $1 and other = $2', [u.id, p.id]); return { blocked: false }; });
  on('GET', '/api/following', async (_r, x) => { const u = need(x); return { list: (await db.q(`${PEOPLE} and exists (select 1 from follows f where f.follower = $1 and f.creator = u.id) order by u.name`, [u.id])).map(person) }; });
  on('GET', '/api/blocked', async (_r, x) => ({ list: (await db.q('select u.name from blocks b join users u on u.id = b.other where b.user_id = $1 order by u.name', [need(x).id])).map((p) => p.name) }));

  on('POST', '/api/report', async (r, x) => {
    const u = need(x), kind = r.body?.kind, reason = REASONS.includes(r.body?.reason) ? r.body.reason : no(422, 'reason'), note = tidy(r.body?.note, 300).slice(0, 300);
    const [t] = kind === 'user' ? await db.q('select id, id user_id, verified, true cleared from users where key = $1', [plain(str(r.body.ref, 40))])
      : kind === 'guide' || kind === 'comment' ? await db.q(`select t.id, t.user_id, t.cleared, u.verified from ${kind}s t join users u on u.id = t.user_id where t.id = $1`, [id(String(r.body.ref))]) : [];
    if (!t) no(404, 'none'); if (t.user_id === u.id) no(403, 'self');
    if (!(await use(db.q, `reports:${u.id}`, LIMITS.reports))) no(429, 'limit');
    await db.q('insert into reports (kind, ref, by_id, reason, note, at) values ($1,$2,$3,$4,$5,$6) on conflict (kind, ref, by_id) do update set reason = excluded.reason, note = excluded.note, at = excluded.at, done_at = null', [kind, t.id, u.id, reason, note, at()]);
    if (kind !== 'user' && !t.cleared && !t.verified) {
      const [n] = await db.q('select count(*)::int n from reports r join users u on u.id = r.by_id where r.kind = $1 and r.ref = $2 and r.done_at is null and u.created_at <= $3', [kind, t.id, new Date(now() - AGE)]);
      if (n.n >= HIDE_AT) await db.q(`update ${kind}s set state = 'review' where id = $1 and state = 'live'`, [t.id]);
    }
    return {};
  });
  on('GET', '/api/notices', async (_r, x) => ({ list: (await db.q('select id, kind, data, at, read_at from notices where user_id = $1 order by at desc, id desc limit 50', [need(x).id])).map((n) => ({ id: n.id, kind: n.kind, ...n.data, at: sec(n.at), read: !!n.read_at })) }));
  on('POST', '/api/notices/read', async (_r, x) => { await db.q('update notices set read_at = $2 where user_id = $1 and read_at is null', [need(x).id, at()]); return {}; });
  on('GET', '/api/mine', async (_r, x) => {
    const u = need(x), rows = await db.q(`${CARD} and g.user_id = $1 order by g.created_at desc limit 100`, [u.id]), week = new Date(now() - 7 * DAY);
    const stats = await db.q(`select g.id, coalesce((select sum(views) from counts c where c.guide_id = g.id),0)::int views, coalesce((select sum(clicks) from counts c where c.guide_id = g.id),0)::int clicks,
      coalesce((select sum(views) from counts c where c.guide_id = g.id and c.day > $2::date),0)::int views7, coalesce((select sum(clicks) from counts c where c.guide_id = g.id and c.day > $2::date),0)::int clicks7,
      (select count(*)::int from likes l where l.guide_id = g.id and l.at > $2) likes7, (select count(*)::int from follows f where f.guide_id = g.id) follows, (select count(*)::int from follows f where f.guide_id = g.id and f.at > $2) follows7
      from guides g where g.user_id = $1`, [u.id, week]);
    const of = new Map(stats.map(({ id: k, ...s }) => [k, s]));
    return { list: rows.map((g) => ({ ...card(g), stats: { ...of.get(g.id), likes: g.likes } })) };
  });

  // The owner.
  const note = (q: Q, u: User, action: string, kind: string, ref: number | null, about: string, text = '') => q('insert into actions (by_name, action, kind, ref, about, note, at) values ($1,$2,$3,$4,$5,$6,$7)', [u.name, action, kind, ref, about, text, at()]);
  on('POST', '/api/feedback', async (r, u) => {
    const b = r.body ?? {}, kind = b.kind === 'error' || b.kind === 'idea' ? b.kind : no(422, 'reason'), body = tidy(b.text, SIZE.feedback[1]), a = b.about ?? {};
    size(body, SIZE.feedback, 'text');
    if (!(await use(db.q, `feedback:${u?.id ?? r.who}`, LIMITS.feedback)) || !(await use(db.q, 'feedback:all', 500))) no(429, 'limit');
    const email = str(b.email, 254).trim() ? tidyEmail(b.email) ?? no(422, 'email', { field: 'email' }) : null;
    // Where they were: only values the app itself writes.
    const about = { ...(o.facts().heroes.some((h) => h.id === a.hero) ? { hero: a.hero } : {}), ...(Number.isInteger(a.tab) && a.tab >= 0 && a.tab < 12 ? { tab: a.tab } : {}), ...(/^\d+\.\d+[a-z]?$/.test(a.patch ?? '') ? { patch: a.patch } : {}), ...(Number.isInteger(a.data) && a.data > 0 ? { data: a.data } : {}) };
    await db.q('insert into feedback (kind, body, about, lang, user_id, at, email) values ($1,$2,$3,$4,$5,$6,$7)', [kind, body, JSON.stringify(about), b.lang === 'en' ? 'en' : 'es', u?.id ?? null, at(), email]);
    return {};
  });
  /** A screen failed on somebody's device. The same failure is one row with its count. */
  on('POST', '/api/crash', async (r) => {
    const b = r.body ?? {}, one = (v: unknown, max: number) => str(v, max).slice(0, max).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ''), message = one(b.message, 300), page = one(b.page, 20).replace(/[^\w ]/g, ''), where = one(b.where, 900), on = ['web', 'ios', 'android'].includes(b.on) ? b.on : 'web';
    if (!message || !page) no(422, 'reason');
    if (!(await use(db.q, `crash:${r.who}`, LIMITS.crashes)) || !(await use(db.q, 'crash:all', 300))) no(429, 'limit');
    // A name, a key, a picture or an address inside a message is not ours to keep, whatever the device sent.
    const clean = (x: string) => x.replace(/data:[^\s"']+/g, '[picture]').replace(/[^\s@<>"']+@[^\s@<>"']+/g, '[email]').replace(/([A-Za-z]:\\Users\\)[^\\\s"']+/g, '$1[name]').replace(/(\/(?:Users|home)\/)[^/\s"']+/g, '$1[name]').replace(/\b7656\d{13}\b/g, '[steam]').replace(/\b(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{24,}\b/g, '[key]').replace(/([?#])\S*/g, '$1');
    await db.q('insert into crashes (key, page, message, spot, platform, first_at, at) values ($1,$2,$3,$4,$5,$6,$6) on conflict (key) do update set n = crashes.n + 1, at = excluded.at, spot = excluded.spot', [hash(`${page}|${clean(message)}`).slice(0, 32), page, clean(message), clean(where), on, at()]);
    console.warn(`crash on ${page} (${on}): ${clean(message).slice(0, 160)}`);
    return {};
  });
  on('GET', '/api/owner/crashes', async (_r, x) => { boss(x); return { list: (await db.q('select * from crashes order by at desc limit 20')).map((c) => ({ page: c.page, message: c.message, spot: c.spot, on: c.platform, n: c.n, first: sec(c.first_at), at: sec(c.at) })) }; });
  /** Everything at a glance. Only numbers: who did what stays in its own list. */
  on('GET', '/api/owner/summary', async (_r, x) => {
    boss(x); const week = new Date(now() - 7 * DAY), [n] = await db.q(`select
      (select count(*) from users where not owner and banned_at is null)::int users, (select count(*) from users where not owner and banned_at is null and created_at > $1)::int users_week, (select count(*) from users where not owner and banned_at is null and seen_at > $1)::int seen_week,
      (select count(*) from users where not owner and verified and banned_at is null)::int verified, (select count(*) from users where banned_at is not null)::int banned, (select count(*) from users where invited_by is not null)::int invited,
      (select count(*) from guides g join users u on u.id = g.user_id where g.state = 'live' and u.banned_at is null)::int guides, (select count(*) from guides g join users u on u.id = g.user_id where g.state = 'live' and u.banned_at is null and g.created_at > $1)::int guides_week,
      (select count(distinct g.user_id) from guides g join users u on u.id = g.user_id where g.state = 'live' and u.banned_at is null and g.updated_at > $2)::int creators,
      (select count(*) from comments where state = 'live' and at > $1)::int comments_week, (select count(*) from likes where at > $1)::int likes_week, (select count(*) from feedback where done_at is null)::int feedback,
      (select count(*) from devices)::int devices, (select count(*) from tens)::int tens, (select coalesce(sum(jsonb_array_length(kept->'blocks')), 0) from tens)::int generals, (select count(*) from pushes where state in ('sent', 'taken') and at > $1)::int sent_week, (select count(*) from pushes where state = 'failed' and at > $1)::int failed_week`, [week, new Date(now() - 30 * DAY)]);
    return { ...n, signups: await app.isOpen(), mail: await app.mailState() };
  });
  on('GET', '/api/owner/feedback', async (_r, x) => {
    boss(x); const rows = await db.q('select f.*, u.name from feedback f left join users u on u.id = f.user_id order by (f.done_at is null) desc, f.id desc limit 200');
    return { open: (await db.q('select count(*)::int n from feedback where done_at is null'))[0].n, list: rows.map((f) => ({ id: f.id, kind: f.kind, body: f.body, about: f.about, lang: f.lang, by: f.name ?? null, email: f.email, at: sec(f.at), done: !!f.done_at })) };
  });
  on('POST', '/api/owner/feedback/:id', async (r, x, [f]) => { boss(x); await db.q('update feedback set done_at = $2 where id = $1', [id(f), r.body?.done === false ? null : at()]); return {}; });
  on('GET', '/api/owner/queue', async (_r, x) => {
    boss(x); const out: any[] = [];
    const reports = await db.q('select r.kind, r.ref, r.reason, r.note, r.at, u.name by_name from reports r left join users u on u.id = r.by_id where r.done_at is null order by r.at desc');
    const why = (kind: string, ref: number) => reports.filter((r) => r.kind === kind && r.ref === ref).map((r) => ({ reason: r.reason, note: r.note, by: r.by_name, at: sec(r.at) }));
    for (const kind of ['guide', 'comment', 'user'] as const) {
      const refs = [...new Set(reports.filter((r) => r.kind === kind).map((r) => r.ref))];
      const rows = kind === 'user' ? await db.q('select id, name, name by_name, bio body, created_at at, verified by_verified, photo by_photo, banned_at from users where id = any($1::int[]) and banned_at is null', [refs])
        : await db.q(`select t.id, ${kind === 'guide' ? 't.title, t.id guide, t.hero, t.pos, t.videos, t.created_at' : 't.guide_id guide, t.at'} at, t.body, t.state, u.name by_name, u.verified by_verified, u.photo by_photo from ${kind}s t join users u on u.id = t.user_id where u.banned_at is null and (t.state = 'review' or t.id = any($1::int[]))`, [refs]);
      for (const t of rows) if (t.state !== 'removed') out.push({ kind, id: t.id, guide: t.guide ?? null, title: t.title ?? t.name ?? '', body: t.body, by: by(t), at: sec(t.at), state: t.state ?? 'live', reports: why(kind, t.id) });
    }
    return { list: out.sort((a, b) => b.reports.length - a.reports.length || a.at - b.at) };
  });
  on('POST', '/api/owner/act', async (r, x) => {
    const u = boss(x), { action, kind } = r.body ?? {}, text = tidy(r.body?.note, 300).slice(0, 300);
    return db.tx(async (q) => {
      const done = (k: string, ref: number) => q('update reports set done_at = $3 where kind = $1 and ref = $2 and done_at is null', [k, ref, at()]);
      if (kind === 'guide' || kind === 'comment') {
        const [t] = await q(`select t.*, u.name from ${kind}s t join users u on u.id = t.user_id where t.id = $1`, [id(String(r.body.ref))]); if (!t) no(404, 'none');
        const about = `${t.name}: ${kind === 'guide' ? t.title : t.body.slice(0, 80)}`;
        if (action === 'approve') { await q(`update ${kind}s set state = 'live', cleared = true where id = $1`, [t.id]); if (kind === 'guide') { await announce(q, t.id); if (t.state === 'review') await tell(q, t.user_id, 'approved', { guide: t.id, title: t.title }); } }
        else if (action === 'delete') { await tell(q, t.user_id, 'removed', { what: kind, title: kind === 'guide' ? t.title : t.body.slice(0, 80), note: text }); await q(`delete from ${kind}s where id = $1`, [t.id]); if (kind === 'guide') await q("delete from settings where key = 'featured' and value = to_jsonb($1::int)", [t.id]); }
        else if (kind === 'guide' && action === 'feature') { if (t.state !== 'live') no(422, 'notLive'); await q("insert into settings (key, value) values ('featured', to_jsonb($1::int)) on conflict (key) do update set value = excluded.value", [t.id]); await tell(q, t.user_id, 'featured', { guide: t.id, title: t.title }); }
        else if (kind === 'guide' && action === 'unfeature') await q("delete from settings where key = 'featured'");
        else no(422, 'action');
        if (action === 'approve' || action === 'delete') await done(kind, t.id);
        await note(q, u, action, kind, t.id, about, text); return {};
      }
      if (kind === 'user') {
        const [p] = await q<User>('select * from users where key = $1', [plain(str(r.body.ref, 40))]); if (!p) no(404, 'none'); if (p.owner) no(403, 'self');
        if (action === 'ban') { await q('update users set banned_at = $2, ban_reason = $3 where id = $1', [p.id, at(), text]); await q('delete from sessions where user_id = $1', [p.id]); for (const k of ['guide', 'comment']) await q(`update reports set done_at = $3 where done_at is null and kind = $1 and ref in (select id from ${k}s where user_id = $2)`, [k, p.id, at()]); }
        else if (action === 'unban') await q('update users set banned_at = null, ban_reason = null where id = $1', [p.id]);
        else if (action === 'verify' || action === 'unverify') { // Verifying somebody says the channels they have now are theirs.
          const list = (p.channels as Channel[]).map(({ ok, ...c }) => (action === 'verify' ? { ...c, ok: true } : c)); await q('update users set verified = $2, channels = $3 where id = $1', [p.id, action === 'verify', JSON.stringify(list)]); if (action === 'verify') await tell(q, p.id, 'verified', {}); }
        else if (action !== 'approve') no(422, 'action');
        if (action === 'ban' || action === 'approve') await done('user', p.id);
        await note(q, u, action, kind, p.id, p.name, text); return {};
      }
      return no(422, 'action');
    });
  });
  on('GET', '/api/owner/log', async (_r, x) => { boss(x); return { list: (await db.q('select * from actions order by id desc limit 100')).map((a) => ({ ...a, at: sec(a.at) })), banned: (await db.q('select name, ban_reason, banned_at from users where banned_at is not null order by banned_at desc')).map((p) => ({ name: p.name, note: p.ban_reason, at: sec(p.banned_at) })) }; });

  /** Where a guide's video picture is right now. Asks the platform again when the address is running out, at most every ten minutes. */
  async function thumb(gid: number, i: number): Promise<string | null> {
    const [g] = await db.q("select g.videos from guides g join users u on u.id = g.user_id where g.id = $1 and g.state = 'live' and u.banned_at is null", [gid]), v = (g?.videos as Video[] | undefined)?.[i]; if (!v) return null;
    if (!runsOut(v, now()) || (now() - (v.at ?? 0) < 600_000 && v.thumb)) return v.thumb;
    if (!(await use(db.q, `thumb:${v.p}:${v.id}`, 20))) return v.thumb;
    const fresh = await describe(v.url, get, o.twitch, now()).catch(() => null); if (!fresh?.thumb) return v.thumb;
    await db.q('update guides set videos = jsonb_set(videos, $2::text[], $3::jsonb) where id = $1 and videos->$4::int->>$5 = $6', [gid, [String(i)], JSON.stringify({ ...v, title: v.title || (judge(fresh.title) === 'ok' ? fresh.title : ''), thumb: fresh.thumb, at: fresh.at }), i, 'url', v.url]);
    return fresh.thumb;
  }
  /** Old counters that nothing needs any more. */
  async function tidyUp() {
    await db.q('delete from visits where day < $1', [new Date(now() - 2 * DAY)]); await db.q('delete from limits where at < $1', [new Date(now() - 2 * DAY)]); await db.q('delete from steam_tries where until < $1', [at()]); await db.q('delete from gifts where day < $1', [new Date(now() - 3 * DAY)]);
    await db.q('delete from sessions where at < $1', [new Date(now() - 60 * DAY)]); await db.q('delete from notices where at < $1', [new Date(now() - 90 * DAY)]);
    await db.q('delete from feedback where done_at < $1', [new Date(now() - 90 * DAY)]); await db.q('delete from actions where at < $1', [new Date(now() - 365 * DAY)]); await db.q('delete from crashes where at < $1', [new Date(now() - 30 * DAY)]);
  }
  async function handle(r: Request): Promise<{ status: number; body: unknown }> {
    try {
      if (!slow(`all:${r.who}`, FAST.all)) no(429, 'limit');
      let path = r.path, known = false; try { path = decodeURIComponent(path); } catch { no(404, 'none'); }
      for (const [method, re, fn] of routes) { const m = re.exec(path); if (!m) continue; known = true; if (method === r.method) return { status: 200, body: await fn(r, await who(r), m.slice(1)) }; }
      return no(known ? 405 : 404, 'none');
    } catch (e) {
      if (e instanceof Refused) return { status: e.status, body: { error: e.code, ...e.more } };
      if (e instanceof Busy) return { status: 503, body: { error: 'busy' } };
      console.error(`${r.method} ${r.path}:`, e); return { status: 500, body: { error: 'server' } };
    }
  }
  /** accounts.ts fills these in. */
  const later = {
    isOpen: async () => false, mailState: async (): Promise<{ on: boolean; last: number | null; fail: { at: number; why: string } | null; today: number; most: number }> => ({ on: false, last: null, fail: null, today: 0, most: 0 }),
    /** plan.ts fills these in. */
    planOf: async (_u: User | null): Promise<Plan | undefined> => undefined, onGone: async (_u: User): Promise<void> => {},
    onPassword: async (_r: Request, _u: User): Promise<void> => { no(503, 'mail'); },
  };
  const app = Object.assign(later, { handle, tidyUp, on, who, db, at, now, today, use, tell, boss, need, note, sec, open, me, meOf, thumb });
  return app;
}
export type App = ReturnType<typeof createApp>;
