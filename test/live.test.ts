import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { ASKED, EVERY, live, liveFile, LIVE_MAX } from '../server/live';
import { web } from '../server/web';
import { came } from '../src/creators/liveRead';
import { DAYS, facts, ORIGIN, start } from './server';

const open: { close: () => void }[] = []; after(() => open.forEach((s) => s.close()));
async function site() {
  const s = await start(), said: string[] = [], trial = live({ app: s.app, origin: ORIGIN, log: (x) => said.push(x) }), server = web({ app: s.app, live: trial, dist: 'none', origin: ORIGIN, share: async () => null, file: async () => null, salt: 'x' });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok)); open.push(server); void facts;
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`, boss = (await s.join('Jefa', { boss: true })).token, send = (body: unknown) => fetch(`${url}/api/gsi`, { method: 'POST', headers: { 'user-agent': 'Valve/Steam HTTP Client 1.0 (570)' }, body: typeof body === 'string' ? body : JSON.stringify(body) }).then((r) => r.status);
  const key = async () => { const r = await s.call('POST', '/api/owner/live', boss, {}); assert.equal(r.status, 200, JSON.stringify(r.body)); return /"token"\t"([\w-]{43})"/.exec(r.body.file.text)![1]; };
  return { ...s, url, boss, send, key, said, trial };
}
const RIVALS = ['axe', 'lina', 'lion', 'sniper', 'zuus'], MATES = ['antimage', 'pudge', 'jakiro', 'earthshaker', 'mars'];
/** One message with the shape measured in real matches: a rival at places that must never be kept. */
const word = (token: string, clock: number, more: { state?: string; match?: string; minimap?: Record<string, unknown>; events?: unknown[]; hero?: object; items?: object; player?: object } = {}) => ({
  provider: { name: 'Dota 2', appid: 570, version: 47, timestamp: 1 }, auth: { token },
  map: { name: 'start', matchid: more.match ?? '8123456789', game_time: clock + 90, clock_time: clock, daytime: true, game_state: `DOTA_GAMERULES_STATE_${more.state ?? 'GAME_IN_PROGRESS'}`, paused: false },
  player: { steamid: '76561198000000001', accountid: '39734273', name: 'NombreSecreto', activity: 'playing', gold: 625, last_hits: 12, team_name: 'dire', player_slot: 7, ...more.player },
  hero: { id: 1, name: 'npc_dota_hero_antimage', xpos: 100, ypos: 200, buyback_cost: 300, buyback_cooldown: 0, ...more.hero }, items: { slot0: { name: 'item_tango', charges: 3 }, slot1: { name: 'empty' }, ...more.items }, draft: {}, roshan: {},
  minimap: { ...Object.fromEntries(RIVALS.map((h, i) => [`o${i}`, { image: 'minimap_enemyicon', name: '', team: 2, unitname: `npc_dota_hero_${h}`, xpos: 77001 + i, ypos: 88001 + i, yaw: 99001, visionrange: 1800 }])), ...Object.fromEntries(MATES.map((h, i) => [`o${i + 10}`, { image: 'minimap_plaincircle', team: 3, unitname: `npc_dota_hero_${h}`, xpos: 55001 + i, ypos: 66001 + i }])),
    o30: { image: 'minimap_ward_obs', team: 2, unitname: 'npc_dota_observer_wards', xpos: 77777, ypos: 88888 }, ...more.minimap },
  events: more.events ?? [],
});
const WARD = { o40: { image: 'minimap_ward_obs', team: 3, unitname: 'npc_dota_observer_wards', xpos: 1200, ypos: -2400 } }, back = (time: number, playerid1: number) => ({ game_time: time + 90, event_type: 'generic_event', data: JSON.stringify({ type: 'CHAT_MESSAGE_BUYBACK', playerid1, time }) });

test('the test address is shut until the owner opens it, wants the key of the file, and shuts by itself', async () => {
  const { send, key, call, boss, join, later } = await site(); assert.equal(await send(word('x', 0)), 404);
  const other = (await join('Curioso')).token; for (const m of ['GET', 'POST', 'DELETE']) assert.equal((await call(m, '/api/owner/live', other, {})).status, 403, m);
  const k = await key(); assert.equal(await send(word('x', 0)), 403); assert.equal(await send('{"a"'), 400); assert.equal(await send(word(k, 0)), 200);
  const k2 = await key(); assert.equal(await send(word(k, 1)), 403, 'the old file stops working'); assert.equal(await send(word(k2, 1)), 200);
  assert.equal(await send({ ...word(k2, 2), pad: 'x'.repeat(200_000) }), 200, 'a real message can pass 64 KB'); assert.equal(await send('x'.repeat(LIVE_MAX + 10)).catch(() => 413), 413);
  later(3 * DAYS + 1000); assert.equal(await send(word(k2, 3)), 404); const k3 = await key(); assert.equal(await send(word(k3, 4)), 200);
  assert.equal((await call('DELETE', '/api/owner/live', boss)).body.on, false); assert.equal(await send(word(k3, 5)), 404);
});
test('it measures wards, buybacks, the draft and the rivals, and keeps no place, name or account', async () => {
  const { send, key, call, boss, db, said, later, trial } = await site(), k = await key(), go = async (x: unknown) => { later(1000); assert.equal(await send(x), 200); };
  await go({ provider: { name: 'Dota 2' }, player: {}, auth: { token: k } });
  await go(word(k, -80, { state: 'HERO_SELECTION' })); for (let i = 0; i < 5; i++) await go(word(k, i));
  await go(word(k, 60, { items: { slot2: { name: 'item_ward_observer', charges: 2 } } })); await go(word(k, 61, { items: { slot2: { name: 'item_ward_observer', charges: 1 } }, minimap: WARD }));
  await go(word(k, 420, { minimap: WARD })); const twice = [back(500, 7), back(505, 2), { game_time: 600, event_type: 'roshan_killed', killed_by_team: 'dire', killer_player_id: 6 }, { event_type: 'chat_message', player_id: 3, message: 'SecretoDeChat' }];
  await go(word(k, 510, { events: twice, hero: { buyback_cooldown: 480 } })); await go(word(k, 511, { events: twice, hero: { buyback_cooldown: 479 } })); await go(word(k, 512, { match: '8123456790' }));
  const r = (await call('GET', '/api/owner/live', boss)).body, m = r.list[0]; assert.equal(r.list.length, 2); assert.equal(r.menu, 1); assert.equal(r.on, true);
  assert.deepEqual(m.wards.map((w: any[]) => w.slice(1)), [[61, 61, 1200, -2400], [420, 420, 1200, -2400]], 'the same place later is another ward when nobody saw it in between');
  assert.deepEqual(m.back, [[500, 'own'], [505, 'rival']]); assert.deepEqual(m.mine, [510]); assert.equal(m.events.CHAT_MESSAGE_BUYBACK[0], 2, 'an event that keeps coming counts once'); assert.equal(m.events.roshan_killed[3], 1);
  assert.deepEqual(m.bag, [[60, 'item_ward_observer', 2], [61, 'item_ward_observer', 1], [420, 'none', 0]]); assert.deepEqual([m.heroes.rival.sort(), m.heroes.own.length, m.heroes.five, m.heroes.picking], [RIVALS, 5, 0, 10]);
  assert.deepEqual([came(m, /^draft/), came(m, /^player\.gold$/), came(m, /^player\.team#/)], ['empty', 'yes', 'no']); assert.ok(m.things['rival|npc_dota_observer_wards|minimap_ward_obs']); assert.equal(m.told, undefined);
  await trial.quiet(); const kept = JSON.stringify([(await db.q("select value from settings where key = 'live'"))[0].value, r, said]);
  assert.doesNotMatch(kept, /7700\d|8800\d|99001|77777|88888|5500\d|6600\d/, 'a place of a rival, or of a hero'); assert.doesNotMatch(kept, /NombreSecreto|76561198|39734273|SecretoDeChat|8123456789/); assert.ok(!kept.includes(k), 'the key itself');
  assert.equal(said[0], 'LIVE first word from the game.');
});
test('the file asks for little and seldom: no minimap, and ten seconds between messages', () => {
  const f = liveFile('https://x.test', 'k'); assert.ok(EVERY >= 10); assert.match(f, /"throttle"\t"10\.0"/); assert.match(f, /"heartbeat"\t"60\.0"/); assert.deepEqual([...f.matchAll(/^\t\t"(\w+)"\t"1"/gm)].map((x) => x[1]), ASKED);
  for (const heavy of ['minimap', 'buildings', 'abilities', 'draft', 'couriers', 'roshan', 'neutralitems']) assert.ok(!f.includes(`"${heavy}"`), heavy);
});
test('with the light file it still counts deaths, wards from the bag and whose buyback it was', async () => {
  const { send, key, call, boss, later } = await site(), k = await key(), go = async (x: any) => { delete x.minimap; delete x.draft; delete x.roshan; later(10_000); assert.equal(await send(x), 200); };
  // The bots match of the test: the owner was player 0 on the Dire side, so player numbers said nothing about teams.
  const me = { player_slot: 0, deaths: 0 }, w = (n: number) => (n ? { slot2: { name: 'item_ward_observer', charges: n } } : {});
  await go(word(k, 0, { player: me, items: w(2) })); await go(word(k, 10, { player: me, items: w(1) })); await go(word(k, 20, { player: me, items: w(0) }));
  await go(word(k, 30, { player: { ...me, deaths: 1 }, hero: { alive: false, respawn_seconds: 9 } })); await go(word(k, 40, { player: { ...me, deaths: 1 }, events: [back(35, 0), back(36, 3), { game_time: 126, event_type: 'bounty_rune_pickup', player_id: 3, team: 'radiant' }] })); await go(word(k, 200, { player: { ...me, deaths: 3 } }));
  const m = (await call('GET', '/api/owner/live', boss)).body.list[0]; assert.deepEqual(m.bag, [[0, 'item_ward_observer', 2], [10, 'item_ward_observer', 1], [20, 'none', 0]]); assert.deepEqual(m.dead, [[30, 1, 9], [200, 3, 0]]);
  assert.deepEqual(m.back, [[35, 'own'], [36, 'none']], 'theirs for sure, and the other one without guessing'); assert.equal(m.events.bounty_rune_pickup[4], 1); assert.equal(m.gaps, 0, 'ten seconds of silence is what the file asks for'); assert.deepEqual(m.heroes.rival, []);
});
test('a message without a team keeps no place at all, and strange names do no harm', async () => {
  const { send, key, call, boss } = await site(), k = await key(), x: any = word(k, 5, { minimap: WARD }); delete x.player; x.minimap['__proto__x'] = { team: 3, unitname: '__proto__', image: '<b>' }; x.events = { a: { event_type: '__proto__' }, b: null, c: 3 };
  assert.equal(await send(x), 200); assert.equal(await send(JSON.stringify(x).replace('"provider"', '"__proto__":{"a":1},"provider"')), 200);
  const m = (await call('GET', '/api/owner/live', boss)).body.list[0]; assert.deepEqual([m.wards, m.heroes.rival, m.heroes.own], [[], [], []]); assert.equal(({} as any).a, undefined);
});
test('what was measured survives a restart of the server, and the frames a second are kept', async () => {
  const s = await site(), k = await s.key(); assert.equal(await s.send(word(k, 5)), 200); await s.trial.quiet();
  const again = live({ app: s.app, origin: ORIGIN, log: () => {} }); assert.equal(await again.isOpen(), true); assert.equal(await again.take(word(k, 6), 100), true);
  const r = (await s.call('PATCH', '/api/owner/live', s.boss, { fps: [144, '9'] })).body; assert.deepEqual(r.fps, [144, null]);
});
