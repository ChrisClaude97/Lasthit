/** Starts the creators server. Settings come from the environment; none of them is written in the code. */
import { randomBytes } from 'node:crypto';
import { path, readJson } from '../pipeline/files';
import { DATA_URL } from '../src/config';
import type { Notes, StaticData, Status } from '../src/types';
import { createApp } from './app';
import { postgres } from './db';
import { createPush } from './push';
import { files, shares } from './share';
import { web } from './web';

const env = process.env; let factsAt = 0;
let facts: StaticData = readJson('src/data/static.json');
if (!env.DATABASE_URL) { console.error('DATABASE_URL is missing.'); process.exit(1); }
let patch: string = readJson('src/data/status.json').live.id, latest: string = readJson('src/data/status.json').live.latest, notes: Notes = readJson('src/data/notes.json'), notesV: string = readJson('src/data/status.json').notes;
const read = async <T>(name: string): Promise<T | null> => { const r = await fetch(`${DATA_URL}${name}.json`, { signal: AbortSignal.timeout(20_000) }); return r.ok ? (await r.json()) as T : null; };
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
    const r = await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: env.TWITCH_CLIENT_ID, client_secret: env.TWITCH_CLIENT_SECRET, grant_type: 'client_credentials' }), signal: AbortSignal.timeout(6000) }).catch(() => null);
    const x: any = r?.ok ? await r.json() : null; if (!x?.access_token) return null;
    twitchKeys = { until: Date.now() + 1000 * (x.expires_in - 3600), keys: { 'client-id': env.TWITCH_CLIENT_ID, authorization: `Bearer ${x.access_token}` } };
  }
  return twitchKeys.keys;
};

async function main(url: string) {
  const db = await postgres(url), origin = (env.PUBLIC_URL ?? env.RENDER_EXTERNAL_URL ?? 'http://localhost:8080').replace(/\/$/, '');
  const app = createApp({ db, facts: () => facts, patch: () => patch, signups: env.SIGNUPS === 'open', ownerCode: env.OWNER_CODE, twitch });
  const push = createPush({ app, heroes: () => facts.heroes, news: () => ({ latest, notes }), key: env.EXPO_ACCESS_TOKEN });
  const server = web({ app, dist: path('dist'), origin, ipHeader: env.IP_HEADER, share: shares(app, () => facts), file: files(app, () => facts, origin), salt: env.VISIT_SALT ?? randomBytes(16).toString('hex') });
  const port = Number(env.PORT ?? 8080);
  server.listen(port, () => console.log(`LastHit on port ${port}. Sign-ups: ${env.SIGNUPS === 'open' ? 'open' : 'closed'}. Patch ${patch}.`));
  const round = () => readPatch().then(() => (env.PUSH === 'off' ? undefined : push.pass())); void round(); setInterval(round, 5 * 60_000);
  void app.tidyUp().catch((e) => console.error('tidy up:', e.message));
  setInterval(() => app.tidyUp().then(push.tidy).catch((e) => console.error('tidy up:', e.message)), 6 * 3_600_000);
  process.on('SIGTERM', () => { server.close(() => db.close().then(() => process.exit(0))); setTimeout(() => process.exit(0), 8000).unref(); });
}
main(env.DATABASE_URL).catch((e) => { console.error('could not start:', e.message); process.exit(1); });
