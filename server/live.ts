/**
 * The owner's test of what Dota 2 itself tells a player during a match (Valve's Game State Integration): the game sends it here, nothing reads the game.
 * It measures WHICH things arrive, not the match. Names, accounts and chat are never looked at, and where the rivals are is thrown away before anything else happens.
 */
import { Refused, type App } from './app';
import { hash, token } from './auth';
import { brake } from './net';

export const LIVE_FILE = 'gamestate_integration_lasthit.cfg', LIVE_DAYS = 3, LIVE_MAX = 512 * 1024;
/**
 * What the file asks the game for, and how often. The first test asked for everything once a second: 36 KB every 1.9 s, nearly all of it the minimap, and the
 * owner went from 153 to 124 frames a second with constant stutter. So: only what the panel needs, and at least ten seconds between two messages.
 */
export const ASKED = ['provider', 'map', 'player', 'hero', 'items', 'events'], EVERY = 10;
/** Everything the game may send, for reading it if it comes. */
const PARTS = ['provider', 'map', 'player', 'hero', 'abilities', 'items', 'buildings', 'draft', 'events', 'minimap', 'roshan', 'neutralitems', 'couriers'];
export const liveFile = (origin: string, key: string) => ['"LastHit"', '{', `\t"uri"\t\t"${origin}/api/gsi"`, '\t"timeout"\t"5.0"', '\t"buffer"\t"0.0"', `\t"throttle"\t"${EVERY}.0"`, '\t"heartbeat"\t"60.0"', '\t"data"', '\t{', ...ASKED.map((p) => `\t\t"${p}"\t"1"`), '\t}', '\t"auth"', '\t{', `\t\t"token"\t"${key}"`, '\t}', '}', ''].join('\r\n');

type Side = 'own' | 'rival' | 'none';
/** What one match (or one visit to the practice map) sent. No names, no accounts, no place of a rival. */
export interface LiveMatch {
  key: string; map: string; from: number; to: number; sends: number; bytes: number; most: number; /** Longest silence in seconds, and silences much longer than what the file asks for. */ gap: number; gaps: number; end: number;
  /** Sends in each state of the match. */ states: Record<string, number>; /** Field: [sends it was in, sends it had something]. */ fields: Record<string, [number, number]>;
  heroes: { own: string[]; rival: string[]; /** Clock when the five rivals were known. */ five: number | null; /** Most heroes on the minimap while picking. */ picking: number };
  /** Wards of the player's own team: kind, first and last clock seen, place. */ wards: [kind: string, from: number, to: number, x: number, y: number][];
  /** Ward charges in the player's own bag each time they change. */ bag: [clock: number, item: string, charges: number][];
  /** Other things on the minimap: sends, first and last clock. Never where. */ things: Record<string, [number, number, number]>;
  /** Events: how many, first and last clock, and how many by each side. */ events: Record<string, [n: number, first: number, last: number, own: number, rival: number]>;
  /** Clock and side of each buyback told as an event, and clock of the player's own from their hero. */ back: [clock: number, side: Side][]; mine: number[];
  /** The player's own deaths: clock when it was known, how many so far, and seconds left to come back. */ dead?: [clock: number, deaths: number, left: number][]; told: number;
}
interface Trial { hash: string | null; until: number; /** Last word from the game. */ last: number | null; /** Sends outside a match. */ menu: number; /** Not readable, or with another key. */ bad: number; fps: [number | null, number | null]; list: LiveMatch[] }
const NEW = (): Trial => ({ hash: null, until: 0, last: null, menu: 0, bad: 0, fps: [null, null], list: [] });
const obj = (v: unknown): Record<string, any> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : null), num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const word = (v: unknown, max = 60) => (typeof v === 'string' ? v.replace(/[^\w.:|-]/g, '').slice(0, max) : ''), HERO = /^npc_dota_hero_([a-z_]+)$/, full = (v: unknown): boolean => (v && typeof v === 'object' ? Object.values(v).some(full) : v !== null && v !== undefined && v !== '' && v !== 0 && v !== false && v !== 'none' && v !== 'empty');
/** 1 in `once`, and only while there is room, so nobody can fill the memory. */
const count = <T,>(o: Record<string, T>, k: string, most: number, first: () => T, more: (x: T) => void) => { if (!k || k === '__proto__' || k === 'constructor') return; if (!Object.hasOwn(o, k)) { if (Object.keys(o).length >= most) return; o[k] = first(); } more(o[k]); };

/** The names of the fields that came, and whether they had something. The values stay out. */
export function fieldsOf(x: Record<string, any>): Map<string, boolean> {
  const out = new Map<string, boolean>();
  const walk = (v: unknown, path: string, deep: number) => {
    if (v && typeof v === 'object' && deep < 6) { if (!Object.keys(v).length) out.set(path, out.get(path) ?? false); for (const [k, y] of Object.entries(v)) walk(y, `${path}.${Array.isArray(v) || (path.startsWith('buildings.') && deep === 2) ? '#' : word(k, 40).replace(/\d+/g, '#')}`, deep + 1); }
    else if (out.size < 500 || out.has(path)) out.set(path, out.get(path) || full(v));
  };
  for (const p of PARTS) if (p in x) walk(x[p], p, 1);
  return out;
}
const sideOf = (team: unknown, own: 2 | 3 | null): Side => (own && (team === 2 || team === 3) ? (team === own ? 'own' : 'rival') : 'none');
/** Takes the place away from everything on the minimap that isn't the player's own team. Nothing later in this file can see it. */
export function blind(x: Record<string, any>): 2 | 3 | null {
  const own = x.player?.team_name === 'radiant' ? 2 : x.player?.team_name === 'dire' ? 3 : null;
  for (const e of Object.values(obj(x.minimap) ?? {})) if (obj(e) && sideOf(e.team, own) !== 'own') for (const k of Object.keys(e)) if (!['team', 'unitname', 'image', 'name'].includes(k)) delete e[k];
  return own;
}

export interface LiveOptions { app: App; origin: string; log?: (line: string) => void }
export type Live = ReturnType<typeof live>;
export function live({ app, origin, log = console.log }: LiveOptions) {
  const { db, now } = app, slow = brake(now); let t: Trial | null = null, readAt = -1e15, savedAt = 0, timer: ReturnType<typeof setTimeout> | undefined; const seen = new Set<string>(); let prev: { gt: number; back: number; bag: string; dead: number } = { gt: 0, back: 0, bag: '[]', dead: 0 };
  const load = async (): Promise<Trial> => { if (!t || (!t.hash && now() - readAt > 60_000)) { const [r] = await db.q("select value from settings where key = 'live'"); readAt = now(); return (t = { ...NEW(), ...(r?.value ?? {}) }); } return t; };
  const save = async () => { if (!t) return; savedAt = now(); await db.q("insert into settings (key, value) values ('live', $1) on conflict (key) do update set value = excluded.value", [JSON.stringify(t)]); };
  const isOpen = async () => { const x = await load(); return !!x.hash && x.until > now(); };
  /** The whole result, in the server's own log, in pieces that fit in a line. */
  const tell = () => { for (const m of t?.list ?? []) { if (m.sends - m.told < 20) continue; m.told = m.sends; const s = JSON.stringify({ ...m, key: undefined, fps: t!.fps, menu: t!.menu, bad: t!.bad }), n = Math.ceil(s.length / 3000); for (let i = 0; i < n; i++) log(`LIVE ${m.map} ${i + 1}/${n} ${s.slice(i * 3000, (i + 1) * 3000)}`); } };
  const quiet = async () => { tell(); await save(); };

  function match(x: Record<string, any>, size: number, own: 2 | 3 | null, fields: Map<string, boolean>) {
    const map = x.map as Record<string, any>, at = now(), gt = num(map.game_time) ?? 0, clock = Math.round(num(map.clock_time) ?? 0), state = word(map.game_state).replace('DOTA_GAMERULES_STATE_', ''), key = hash(`${word(map.matchid)}|${word(map.name)}`).slice(0, 8);
    let m = t!.list.at(-1);
    if (!m || m.key !== key || gt < prev.gt - 60) {
      if (m) tell(); seen.clear(); prev = { gt, back: 0, bag: '[]', dead: 0 };
      t!.list.push(m = { key, map: word(map.name) || '?', from: at, to: at, sends: 0, bytes: 0, most: 0, gap: 0, gaps: 0, end: clock, states: {}, fields: {}, heroes: { own: [], rival: [], five: null, picking: 0 }, wards: [], bag: [], things: {}, events: {}, back: [], mine: [], dead: [], told: 0 }); t!.list.splice(0, t!.list.length - 4);
    }
    const wait = m.sends ? (at - m.to) / 1000 : 0; if (wait > m.gap) m.gap = Math.round(wait * 10) / 10; if (wait > EVERY + 5) m.gaps++;
    prev.gt = gt; m.to = at; m.sends++; m.bytes += size; m.most = Math.max(m.most, size); m.end = clock;
    count(m.states, state, 20, () => 0 as number, () => { m!.states[state]++; });
    for (const [f, has] of fields) count(m.fields, f, 500, () => [0, 0] as [number, number], (y) => { y[0]++; if (has) y[1]++; });
    const playing = /PRE_GAME|IN_PROGRESS/.test(state), names = new Set<string>(), kinds = new Set<string>();
    for (const e of Object.values(obj(x.minimap) ?? {})) {
      if (!obj(e)) continue; const side = sideOf(e.team, own), unit = word(e.unitname), image = word(e.image), hero = HERO.exec(unit)?.[1];
      if (hero) { names.add(hero); if (playing && side !== 'none' && !m.heroes[side].includes(hero) && m.heroes[side].length < 12) m.heroes[side].push(hero); }
      else if (side === 'own' && /ward/.test(`${unit}${image}`)) { const px = num(e.xpos) ?? 0, py = num(e.ypos) ?? 0, w = m.wards.find((y) => y[0] === (unit || image) && y[3] === px && y[4] === py && clock - y[2] < 90); if (w) w[2] = clock; else if (m.wards.length < 60) m.wards.push([unit || image, clock, clock, px, py]); }
      kinds.add(`${side}|${hero ? 'hero' : unit}|${image}`);
    }
    for (const k of kinds) count(m.things, k, 150, () => [0, clock, clock] as [number, number, number], (y) => { y[0]++; y[2] = clock; });
    if (playing && m.heroes.five === null && m.heroes.rival.length === 5) m.heroes.five = clock;
    if (/HERO_SELECTION/.test(state)) m.heroes.picking = Math.max(m.heroes.picking, names.size);
    const cool = num(x.hero?.buyback_cooldown) ?? 0; if (cool > 0 && prev.back === 0 && m.mine.length < 20) m.mine.push(clock); prev.back = cool;
    const dead = num(x.player?.deaths) ?? prev.dead; if (dead > prev.dead && (m.dead ??= []).length < 60) m.dead.push([clock, dead, num(x.hero?.respawn_seconds) ?? 0]); prev.dead = dead;
    const bag = Object.values(obj(x.items) ?? {}).filter((i) => /ward/.test(String(i?.name))).map((i) => [word(i.name), num(i.charges) ?? num(i.count) ?? -1] as const), sum = JSON.stringify(bag);
    if (sum !== prev.bag) { prev.bag = sum; for (const [n, k] of bag.length ? bag : [['none', 0] as const]) if (m.bag.length < 80) m.bag.push([clock, n, k]); }
    // Player numbers say the team only where the player's own number agrees with their team: in the bots match of the test it didn't.
    const self = num(x.player?.player_slot), fits = own !== null && self !== null && (self < 5 ? 2 : 3) === own, teamOf = (v: unknown) => (v === 'radiant' ? 2 : v === 'dire' ? 3 : null);
    for (const raw of Array.isArray(x.events) ? x.events : Object.values(obj(x.events) ?? {})) {
      if (!obj(raw)) continue; const id = hash(JSON.stringify(raw)).slice(0, 16); if (seen.has(id)) continue; if (seen.size > 5000) seen.clear(); seen.add(id);
      let inner: Record<string, any> | null = null; if (raw.event_type === 'generic_event') try { inner = obj(JSON.parse(raw.data)); } catch { /* Not one we can read. */ }
      const kind = word(inner?.type ?? raw.event_type), who = num(inner?.playerid1) ?? num(raw.player_id) ?? num(raw.killer_player_id), side: Side = who !== null && who === self && own ? 'own' : teamOf(raw.team) ? sideOf(teamOf(raw.team), own) : fits && who !== null && who >= 0 && who < 10 ? sideOf(who < 5 ? 2 : 3, own) : 'none', when = Math.round(num(inner?.time) ?? clock);
      count(m.events, kind, 80, () => [0, when, when, 0, 0] as [number, number, number, number, number], (y) => { y[0]++; y[2] = when; if (side === 'own') y[3]++; if (side === 'rival') y[4]++; });
      if (/BUYBACK/i.test(kind) && m.back.length < 40) m.back.push([when, side]);
    }
    if (/POST_GAME/.test(state) && !m.told) tell();
  }
  /** One message from the game. */
  async function take(body: any, size: number): Promise<boolean> {
    const x = await load(), key = body?.auth?.token; if (!x.hash || x.until <= now()) return false;
    if (typeof key !== 'string' || hash(key) !== x.hash) { x.bad++; return false; }
    if (x.last === null) log('LIVE first word from the game.'); x.last = now();
    const fields = fieldsOf(body), own = blind(body), state = obj(body.map)?.game_state;
    if (typeof state === 'string' && state && !/_INIT$|DISCONNECT/.test(state)) match(body, size, own, fields); else x.menu++;
    clearTimeout(timer); timer = setTimeout(() => void quiet().catch((e) => console.error('live:', e.message)), 120_000); timer.unref();
    if (now() - savedAt > 60_000) await save(); return true;
  }

  const shown = async () => { const x = await load(); return { on: !!x.hash && x.until > now(), until: app.sec(new Date(x.until)), last: x.last && Math.floor(x.last / 1000), menu: x.menu, bad: x.bad, fps: x.fps, list: x.list.map(({ key: _k, told: _t, ...m }) => m) }; };
  app.on('GET', '/api/owner/live', async (_r, u) => { app.boss(u); return shown(); });
  /** A new key each time: the file of before stops working. What was measured stays. */
  app.on('POST', '/api/owner/live', async (_r, u) => {
    app.boss(u); const x = await load(), key = token(); Object.assign(x, { hash: hash(key), until: now() + LIVE_DAYS * 86_400_000, last: null, bad: 0 }); await save();
    return { ...(await shown()), file: { name: LIVE_FILE, text: liveFile(origin, key) } };
  });
  app.on('PATCH', '/api/owner/live', async (r, u) => { app.boss(u); const x = await load(), f = (v: unknown) => (num(v) !== null && (v as number) > 0 && (v as number) < 1000 ? Math.round(v as number) : null); x.fps = [f(r.body?.fps?.[0]), f(r.body?.fps?.[1])]; await save(); log(`LIVE frames a second before and after: ${x.fps.map((v) => v ?? '?').join(' and ')}`); return shown(); });
  app.on('DELETE', '/api/owner/live', async (_r, u) => { app.boss(u); const x = await load(); x.hash = null; x.until = 0; clearTimeout(timer); await quiet(); return shown(); });
  /** The result goes a month after the test. */
  const tidy = async () => { const x = await load(); if (x.list.length && !(await isOpen()) && now() - Math.max(...x.list.map((m) => m.to)) > 30 * 86_400_000) { x.list = []; await save(); } };
  /** After a restart: what the last server measured and had no time to say. */
  const wake = async () => { await load(); await quiet(); };
  return { isOpen, take, wake, bad: () => { if (t) t.bad++; }, may: (who: string) => slow(who, 300), tidy, quiet };
}
