/** Starts the creators server. Settings come from the environment; none of them is written in the code. */
import { createHash, randomBytes } from 'node:crypto';
import { path, readJson } from '../pipeline/files';
import { DATA_URL } from '../src/config';
import type { Notes, StaticData, Status } from '../src/types';
import { accounts } from './accounts';
import { tidyEmail } from './auth';
import { createApp, Refused } from './app';
import { postgres, type Db } from './db';
import { resend } from './mail';
import { live } from './live';
import { json } from './net';
import { createPush } from './push';
import { reader } from './reader';
import { github } from './robot';
import { files, shares } from './share';
import { steam } from './steam';
import { web } from './web';

const env = process.env; let factsAt = 0;
let facts: StaticData = readJson('src/data/static.json');
let patch: string = readJson('src/data/status.json').live.id, latest: string = readJson('src/data/status.json').live.latest, notes: Notes = readJson('src/data/notes.json'), notesV: string = readJson('src/data/status.json').notes;
const read = async <T>(name: string): Promise<T | null> => { const r = await fetch(`${DATA_URL}${name}.json`, { signal: AbortSignal.timeout(20_000) }); return r.ok ? json<T>(r, 12_000_000) : null; };
/** The update job decides what the newest patch is, and which skills and items exist. The server only reads it. */
const readPatch = async () => {
  try {
    const st = await read<Status>('status'), now = st?.live?.id;
    if (typeof now === 'string' && now !== patch) { console.log(`Newest patch: ${now}`); patch = now; }
    if (st && typeof st.live?.latest === 'string') {
      if (st.notes !== notesV) { const n = await read<Notes>('notes'); if (n?.heroes) { notes = n; notesV = st.notes; } }
      latest = st.live.latest;
    }
    if (st && st.at > 0 && st.at !== factsAt) { const f = await read<StaticData>('static'); if (f?.v && f.v !== facts.v && f.heroes.length > 100) { console.log(`Game facts of ${f.patch}`); facts = f; } if (f) factsAt = st.at; }
  } catch { /* Next time. */ }
};

let twitchKeys: { until: number; keys: Record<string, string> } | null = null;
/** Optional. Without these two settings Twitch videos are read from their public page. */
const twitch = async () => {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET) return null;
  if (!twitchKeys || twitchKeys.until < Date.now()) {
    const r = await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: env.TWITCH_CLIENT_ID.trim(), client_secret: env.TWITCH_CLIENT_SECRET.trim(), grant_type: 'client_credentials' }), signal: AbortSignal.timeout(6000) }).catch(() => null);
    const x: any = r && await json(r).catch(() => null);
    // Twitch's own reason, such as "invalid client secret". The settings themselves are never written down.
    if (!r?.ok || !x?.access_token) { console.log(`Twitch refused the two settings: ${r?.status ?? 'no answer'} ${String(x?.message ?? '').slice(0, 60)}`.trim()); return null; }
    twitchKeys = { until: Date.now() + 1000 * (x.expires_in - 3600), keys: { 'client-id': env.TWITCH_CLIENT_ID.trim(), authorization: `Bearer ${x.access_token}` } };
  }
  return twitchKeys.keys;
};

const url = env.DATABASE_URL, origin = (env.PUBLIC_URL ?? env.RENDER_EXTERNAL_URL ?? 'http://localhost:8080').replace(/\/$/, '');
let ready: Promise<Db> | null = null;
/** The guide itself opens even if the database is asleep, down or not chosen yet. Each question tries again. */
const reach = () => (ready ??= url ? postgres(url).catch((e) => { ready = null; console.error('database:', e.message); throw new Refused(503, 'off'); }) : Promise.reject(new Refused(503, 'off')));
const db: Db = { q: async (sql, args) => (await reach()).q(sql, args), tx: async (fn) => (await reach()).tx(fn), close: async () => { await ready?.then((x) => x.close()).catch(() => {}); } };

const app = createApp({ db, facts: () => facts, patch: () => patch, twitch, contact: tidyEmail(env.CONTACT_EMAIL), steam: env.STEAM === 'open' });
const send = env.RESEND_API_KEY && env.MAIL_FROM ? resend(env.RESEND_API_KEY.trim(), env.MAIL_FROM.trim(), fetch, env.MAIL_FROM_BACKUP?.trim()) : undefined;
const people = accounts({ app, origin, send, signups: env.SIGNUPS === 'open', ownerEmail: env.OWNER_EMAIL, mailsADay: Number(env.MAILS_A_DAY) || undefined });
const push = createPush({ app, origin, heroes: () => facts.heroes, news: () => ({ latest, notes }), key: env.EXPO_ACCESS_TOKEN });
const robot = github(origin), dota = steam({ app, origin, robot }); reader({ app, robot, key: env.OPENDOTA_API_KEY?.trim() });
const trial = live({ app, origin });
const server = web({ app, live: trial, steam: async (query, token) => dota.land(query, await app.who({ method: 'GET', path: '/steam/back', token })), dist: path('dist'), origin, moved: !!env.PUBLIC_URL, share: shares(app, () => facts), file: files(app, () => facts, origin), salt: env.VISIT_SALT ?? (url ? createHash('sha256').update(`visits|${url}`).digest('hex') : randomBytes(16).toString('hex')) });
const port = Number(env.PORT ?? 8080), have = (x: unknown) => (x ? 'yes' : 'NO');
server.listen(port, () => console.log(`LastHit on port ${port}. Patch ${patch}. Database address: ${have(url)}. Email: ${have(send)}. Owner's email: ${have(env.OWNER_EMAIL)}. OpenDota key: ${have(env.OPENDOTA_API_KEY)}.`));

/** The newest patch is read every five minutes, without the database. The rest every half hour, so the free database can sleep in between. */
const HALF = 30 * 60_000; let passAt = 0, told = latest;
const round = async () => {
  await readPatch(); if (!url || env.PUSH === 'off' || (Date.now() - passAt < HALF - 30_000 && told === latest)) return;
  passAt = Date.now(); told = latest; await push.pass();
};
const tidy = async () => { if (url) { await app.tidyUp(); await people.tidy(); await push.tidy(); await trial.tidy(); } };
const quiet = (what: string, fn: () => Promise<unknown>) => () => void fn().catch((e) => console.error(`${what}:`, e.message));
if (url) quiet('start', async () => { await people.crown(); const n = await db.q("select (select count(*) from users)::int users, (select count(*) from guides)::int guides, current_setting('statement_timeout') most"); console.log(`Database ready. Longest question: ${n[0].most}. Accounts: ${n[0].users}. Guides: ${n[0].guides}. Sign-ups: ${(await app.isOpen()) ? 'open' : 'closed'}.`); })();
quiet('round', round)(); setInterval(quiet('round', round), 5 * 60_000);
if (url) quiet('contact', async () => { if (await people.contact(tidyEmail(env.CONTACT_EMAIL))) console.log('Test email sent to the contact address.'); })();
if (url) quiet('live', async () => { await trial.wake(); })();
// For a day: why the owner's summary says there are no games. Only counts, in the server's own log.
if (url) quiet('summary check', async () => {
  const [u] = await db.q<{ dota: string | null }>('select dota from users where owner limit 1'); if (!u?.dota) return console.log('SUMMARY no Dota account connected.');
  const ask = async (p: string) => { const r = await fetch(`https://api.opendota.com/api/players/${u.dota}${p}`, { signal: AbortSignal.timeout(20_000) }); return r.ok ? json<any>(r, 12_000_000) : null; };
  const me = await ask(''), all = (await ask('/matches?limit=20')) ?? [], l = (await ask('/matches?lobby_type=7&limit=40&project=start_time&project=duration&project=game_mode&project=version')) ?? [], since = facts ? Date.UTC(2026, 10, 18, 21) / 1000 : 0, now = l.filter((m: any) => m.start_time > since);
  console.log(`SUMMARY id ends in ${String(u.dota).slice(-3)}, medal ${me?.rank_tier ?? 'none'}, public ${!!me?.profile}, any games ${all.length}, ranked ${l.length}, of this patch ${now.length}, all pick ${now.filter((m: any) => m.game_mode === 22).length}, read ${now.filter((m: any) => m.version != null).length}.`);
})();
setTimeout(quiet('tidy up', tidy), 60_000); setInterval(quiet('tidy up', tidy), 6 * 3_600_000);
process.on('SIGTERM', () => { server.close(() => people.settled().then(() => (url ? trial.quiet().catch(() => {}) : undefined)).then(db.close).then(() => process.exit(0))); setTimeout(() => process.exit(0), 8000).unref(); });
