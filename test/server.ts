/** A real Postgres inside the test, a clock we can move, and stand-ins for YouTube, Twitch and TikTok. */
import { PGlite } from '@electric-sql/pglite';
import { readJson } from '../pipeline/files';
import { accounts, type AccountOptions } from '../server/accounts';
import { createApp, type Options } from '../server/app';
import { SCHEMA, type Db } from '../server/db';
import type { Mail } from '../server/mail';
import type { StaticData } from '../src/types';

export const facts: StaticData = readJson('src/data/static.json');
let shared: Promise<PGlite> | null = null;
/** One engine per test file, emptied for each test. */
export async function memory(): Promise<Db> {
  const pg = await (shared ??= PGlite.create()); await pg.exec(`drop schema public cascade; create schema public; ${SCHEMA}`);
  return { q: async (sql, args) => (await pg.query(sql, args as any[])).rows as any, tx: (fn) => pg.transaction((t) => fn(async (sql, args) => (await t.query(sql, args as any[])).rows as any)) as any, close: async () => {} };
}
/** What the server does each time it starts: the whole list of tables again, over what is there. */
export const again = async () => { await (await shared!).exec(SCHEMA); };
export const YT = 'https://youtu.be/dQw4w9WgXcQ';
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
/** TikTok's public page, cut down to the part that says who can see the video. */
export const tiktokPage = (code: number) => `<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.app-context': { statusCode: 0 }, 'webapp.video-detail': code ? { statusCode: code, statusMsg: 'x' } : { itemInfo: { itemStruct: { desc: '"webapp.video-detail":{"statusCode":10204}' } }, statusCode: 0 } } })}</script></html>`;
/** Videos nobody else can see: one that doesn't exist, a private one, one of a private account. */
const SEEN: Record<string, number> = { '7000000000000000004': 10204, '7000000000000000005': 10216, '7000000000000000006': 10222, '7000000000000000007': 10101 };
export const ORIGIN = 'https://lasthit.example', BOSS = 'boss@people.example';
/** The email the test account with this name uses. */
export const mailOf = (name: string) => `${name.toLowerCase().normalize('NFD').replace(/[^\w.-]/g, '')}@people.example`;
export async function start(more: Partial<Options & Omit<AccountOptions, 'app'>> = {}) {
  const db = await memory(), clock = { t: Date.UTC(2026, 11, 22, 15) }, world = { patch: '7.42' }, asked: string[] = [], box: Mail[] = [], post = { down: false };
  const get = (async (u: string | URL | Request) => {
    const url = String(u); asked.push(url);
    if (url.includes('youtube.com/oembed')) return url.includes('AAAAAAAAAAA') ? json({}, 404) : json({ title: 'Test video' });
    if (url.includes('tiktok.com/oembed') && url.includes('7000000000000000001')) return json({ version: '1.0', type: 'video', html: '<blockquote>' });
    if (url.includes('tiktok.com/oembed')) return json({ title: 'Test clip', thumbnail_url: 'https://p16-sign.tiktokcdn-us.com/x.jpg' });
    const clip = /tiktok\.com\/@[\w.]+\/video\/(\d+)/.exec(url)?.[1];
    if (clip) return new Response(clip === '7000000000000000009' ? '<html>Please wait</html>' : tiktokPage(SEEN[clip] ?? 0));
    if (url.includes('vm.tiktok.com')) return new Response(null, { status: 301, headers: { location: 'https://www.tiktok.com/@test/video/7234567890123456789?x=1' } });
    if (url.includes('youtube.com/@')) return new Response('<meta property="og:image" content="https://yt3.googleusercontent.com/pic=s900">');
    if (url.includes('twitch.tv')) return new Response('<meta property="og:title" content="Test VOD"><meta property="og:image" content="https://evil.example/x.jpg">');
    throw new Error('no network');
  }) as typeof fetch;
  const app = createApp({ db, facts: () => facts, patch: () => world.patch, now: () => clock.t, get, ...more });
  const people = accounts({ app, origin: ORIGIN, signups: true, ownerEmail: BOSS, mailsADay: 1000, send: async (m) => { if (post.down) throw new Error('down'); box.push(m); }, ...more });
  const call = async (method: string, path: string, token?: string | null, body?: unknown, who = 'here') => {
    const [p, qs] = path.split('?'), r = await app.handle({ method, path: p, query: Object.fromEntries(new URLSearchParams(qs)), token: token ?? undefined, body: body ?? {}, who });
    return { status: r.status, body: r.body as any };
  };
  let n = 0;
  const form = (name: string, extra = {}) => ({ name, email: mailOf(name), password: 'a long password', age: true, rules: true, ...extra });
  const code = (to: string) => /^\d{6}$/m.exec(box.filter((m) => m.to === to).at(-1)?.text ?? '')?.[0] ?? 'none', link = (to: string) => /#token=([\w-]+)/.exec(box.filter((m) => m.to === to).at(-1)?.text ?? '')?.[1] ?? 'none';
  /** The whole way: the form, the email and its code. `boss`: with the owner's email. */
  const join = async (name: string, { boss, ...extra }: { boss?: boolean; email?: string; from?: string; lang?: string; password?: string } = {}) => {
    const f = form(name, { ...extra, ...(boss ? { email: BOSS } : {}) }), who = `ip${++n}`, a = await call('POST', '/api/signup', null, f, who); if (a.status !== 200) throw new Error(`sign-up ${a.body.error}`);
    return (await call('POST', '/api/verify', null, { email: f.email, password: f.password, code: code(f.email) }, who)).body as { token: string; me: any };
  };
  return { app, people, db, clock, world, asked, box, post, form, code, link, call, join, later: (ms: number) => { clock.t += ms; } };
}
export const HOUR = 3_600_000, DAYS = 24 * HOUR;
const invoker = facts.heroes.find((h) => h.key === 'invoker')!.id, pudge = facts.heroes.find((h) => h.key === 'pudge')!.id;
export const ids = { invoker, pudge };
export const guide = (more = {}) => ({ hero: invoker, pos: 2, title: 'Invoker de prueba', body: 'Texto de prueba con más de cuarenta letras para que valga como guía.', lang: 'es', ...more });
