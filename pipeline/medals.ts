/**
 * What is normal at each medal, for the personal summary: each person is compared with players of their own medal and with nobody else. The matches are
 * picked at random among the ones of the last day, as many of each medal as it lacks. Nobody has asked OpenDota to read most of them whole, so that is
 * asked first (it counts as ten requests against the limit a minute, but is billed as one) and they are read some minutes later, here or in the next run.
 * They never touch the guide, which is made of 7,000 MMR or more and of pro matches.
 */
import type { StaticData } from '../src/types';
import { left, page, readWhole, sql } from './opendota';
import { damageTypes, RESERVE, slim, whole, type Parsed, type Raw } from './parsed';

/** Matches of each medal this goes for: about three hundred players in each position. */
export const EACH = 200;
/** Herald to Divine. Immortal is in the guide itself. An average of 75 or more is Immortal too. */
const MEDALS = [1, 2, 3, 4, 5, 6, 7], TOP = 75, /** Match numbers of about thirty hours, and the newest ones, still too fresh. */ SPAN = 2_500_000, FRESH = 100_000, /** After this OpenDota won't read it any more. */ GIVE_UP = 2 * 86_400, AT_ONCE = 24, NAP = 240_000;
/** A match OpenDota was asked to read: its number, its average medal and when, in seconds. */
export type Asked = [number, number, number];
/** How often each hero is picked at each medal. */
export type Rates = Record<string, Record<string, number>>;
export const LIVE = { page, sql, read: readWhole, left: () => left, nap: (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); }), now: Date.now };
type Api = typeof LIVE;
const medal = (rank: number) => Math.min(8, Math.floor(rank / 10)), WHERE = `lobby_type = 7 and game_mode = 22 and duration >= 900 and avg_rank_tier >= 10 and avg_rank_tier < ${TOP}`;

/** How many matches each medal still lacks, counting the ones already asked for. The lowest count goes first, and never more than `most` in all. */
export function lacks(had: Parsed[], asked: Asked[], most: number): Record<number, number> {
  const n = Object.fromEntries(MEDALS.map((k) => [k, 0])), out = Object.fromEntries(MEDALS.map((k) => [k, 0]));
  for (const m of had) if (whole(m) && m[4] < TOP) n[medal(m[4])]++; for (const a of asked) n[medal(a[1])]++;
  for (let i = 0; i < most; i++) { const k = MEDALS.reduce((a, b) => (n[b] < n[a] ? b : a)); if (n[k] >= EACH) break; n[k]++; out[k]++; }
  return out;
}
export async function rates(api: Api = LIVE): Promise<Rates> {
  const [{ m }] = await api.sql<{ m: string }>('select max(match_id) m from public_matches'), out: Rates = {};
  for (const x of await api.sql<{ k: number; h: number; n: string }>(`select k, h, count(*) n from (select floor(avg_rank_tier / 10) k, unnest(radiant_team || dire_team) h from public_matches where match_id > ${Number(m) - SPAN} and ${WHERE}) x group by 1, 2`)) (out[x.k] ??= {})[x.h] = Number(x.n);
  return out;
}
/** `had`: the ones already read. `most`: new ones to ask for now. `until`: when it stops waiting. `save` gets what was read and what is still waited for, after each step. */
export async function medals(o: { had: Parsed[]; asked: Asked[]; facts: StaticData; most: number; until: number; save: (got: Parsed[], asked: Asked[]) => void }, api: Api = LIVE) {
  const types = damageTypes(o.facts), secs = () => Math.floor(api.now() / 1000), room = () => api.left() > RESERVE; let wait = o.asked.filter((a) => secs() - a[2] < GIVE_UP), got = 0, out = 0;
  const take = async () => {
    const now = wait; for (let i = 0; i < now.length && room(); i += AT_ONCE) {
      const part = now.slice(i, i + AT_ONCE), done = new Set<number>(), list: Parsed[] = [];
      await Promise.all(part.map(async ([id, rank]) => {
        const m = await api.page<Raw>(`/matches/${id}`).catch((e) => (/HTTP 404/.test(String(e)) ? 'gone' as const : null)); if (!m || (m !== 'gone' && !m.players?.some((p) => p.purchase_log?.length))) return;
        done.add(id); const x = m === 'gone' ? null : slim(m, rank, types); if (x && whole(x)) list.push(x); else out++;
      }));
      if (done.size) { got += list.length; wait = wait.filter((a) => !done.has(a[0])); o.save(list, wait); }
    }
  };
  await take(); const want = lacks(o.had, wait, o.most), known = new Set([...o.had.map((m) => m[0]), ...wait.map((a) => a[0])]); let sent = 0;
  if (Object.values(want).some((n) => n)) {
    const [{ m }] = await api.sql<{ m: string }>('select max(match_id) m from public_matches'), most = Math.max(...Object.values(want)) + 5;
    const rows = await api.sql<{ k: number; m: string; r: number }>(`select k, m, r from (select floor(avg_rank_tier / 10) k, match_id m, avg_rank_tier r, row_number() over (partition by floor(avg_rank_tier / 10) order by random()) i from public_matches where match_id > ${Number(m) - SPAN} and match_id < ${Number(m) - FRESH} and ${WHERE}) x where i <= ${most} order by i`);
    for (const x of rows) { const id = Number(x.m); if (!room() || api.now() > o.until) break; if (known.has(id) || !want[x.k]) continue; try { await api.read(id); } catch { continue; } want[x.k]--; sent++; wait = [...wait, [id, Math.round(x.r * 100) / 100, secs()]]; if (!(sent % 50)) o.save([], wait); await api.nap(200); }
    o.save([], wait);
  }
  while (wait.length && room() && api.now() + NAP < o.until) { await api.nap(NAP); await take(); }
  return { got, out, sent, wait: wait.length };
}
