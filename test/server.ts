/** A real Postgres inside the test, a clock we can move, and stand-ins for YouTube, Twitch and TikTok. */
import { PGlite } from '@electric-sql/pglite';
import { readJson } from '../pipeline/files';
import { createApp, type Options } from '../server/app';
import { SCHEMA, type Db } from '../server/db';
import type { StaticData } from '../src/types';

export const facts: StaticData = readJson('src/data/static.json');
let shared: Promise<PGlite> | null = null;
/** One engine per test file, emptied for each test. */
export async function memory(): Promise<Db> {
  const pg = await (shared ??= PGlite.create()); await pg.exec(`drop schema public cascade; create schema public; ${SCHEMA}`);
  return { q: async (sql, args) => (await pg.query(sql, args as any[])).rows as any, tx: (fn) => pg.transaction((t) => fn(async (sql, args) => (await t.query(sql, args as any[])).rows as any)) as any, close: async () => {} };
}
export const YT = 'https://youtu.be/dQw4w9WgXcQ';
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
export async function start(more: Partial<Options> = {}) {
  const db = await memory(), clock = { t: Date.UTC(2026, 11, 22, 15) }, world = { patch: '7.42' }, asked: string[] = [];
  const get = (async (u: string | URL | Request) => {
    const url = String(u); asked.push(url);
    if (url.includes('youtube.com/oembed')) return url.includes('AAAAAAAAAAA') ? json({}, 404) : json({ title: 'Test video' });
    if (url.includes('tiktok.com/oembed')) return json({ title: 'Test clip', thumbnail_url: 'https://p16-sign.tiktokcdn-us.com/x.jpg' });
    if (url.includes('vm.tiktok.com')) return new Response(null, { status: 301, headers: { location: 'https://www.tiktok.com/@test/video/7234567890123456789?x=1' } });
    if (url.includes('youtube.com/@')) return new Response('<meta property="og:image" content="https://yt3.googleusercontent.com/pic=s900">');
    if (url.includes('twitch.tv')) return new Response('<meta property="og:title" content="Test VOD"><meta property="og:image" content="https://evil.example/x.jpg">');
    throw new Error('no network');
  }) as typeof fetch;
  const app = createApp({ db, facts: () => facts, patch: () => world.patch, now: () => clock.t, get, signups: true, ownerCode: 'test-owner-code', ...more });
  const call = async (method: string, path: string, token?: string | null, body?: unknown, who = 'here') => {
    const [p, qs] = path.split('?'), r = await app.handle({ method, path: p, query: Object.fromEntries(new URLSearchParams(qs)), token: token ?? undefined, body: body ?? {}, who });
    return { status: r.status, body: r.body as any };
  };
  let n = 0;
  const join = async (name: string, extra = {}) => (await call('POST', '/api/signup', null, { name, password: 'a long password', age: true, rules: true, ...extra }, `ip${++n}`)).body as { token: string; me: any; recovery: string };
  return { app, db, clock, world, asked, call, join, later: (ms: number) => { clock.t += ms; } };
}
export const HOUR = 3_600_000, DAYS = 24 * HOUR;
const invoker = facts.heroes.find((h) => h.key === 'invoker')!.id, pudge = facts.heroes.find((h) => h.key === 'pudge')!.id;
export const ids = { invoker, pudge };
export const guide = (more = {}) => ({ hero: invoker, pos: 2, title: 'Invoker de prueba', body: 'Texto de prueba con más de cuarenta letras para que valga como guía.', lang: 'es', ...more });
