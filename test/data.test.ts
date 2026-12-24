import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONTROL } from '../pipeline/control';
import { readJson } from '../pipeline/files';
import { check, LEAST, minimums } from '../pipeline/validate';
import { main } from '../pipeline/notes';
import { buildProblem, emptyBuild, lettersOf } from '../src/creators';
import { coherent } from '../src/download';
import { ENOUGH_RANKED, FLOOR, WINDOW } from '../src/config';
import { controls, itemPlan, positions, total } from '../src/stats';
import { roleBlocks } from './roles';
import type { Notes, Snapshot, StaticData, Status } from '../src/types';

const facts: StaticData = readJson('src/data/static.json');
const live: Snapshot = readJson('src/data/snapshot.json');
const notes: Notes = readJson('src/data/notes.json'), status: Status = readJson('src/data/status.json');
const proof: Snapshot = readJson('data/2026-12-22-proof.json');
const PROOF = [16, 21, 30, 114, 126];

test('the Dec 22 proof data is kept exactly: 300,000 matches, 3,000,000 picks, 1,500,000 wins', () => {
  const [n, w] = Object.values(proof.heroes).map((h) => total(h.br)).reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
  assert.deepEqual([proof.sources.ranked.matches, n, w], [300000, 3000000, 1500000]);
  assert.equal(proof.sources.pro.matches, 702);
  assert.deepEqual(proof.patch, { id: '7.42', latest: '7.42a', since: 1795037287 });
  for (const id of PROOF) for (const k of ['items', 'skills', 'tal', 'vs', 'al'] as const) assert.ok((proof.heroes[id] as any)[k], `${id} ${k}`);
});
test('the bundled snapshot passes every check the daily refresh uses', () => assert.deepEqual([...check(live, facts), ...minimums(live, live)], []));
test('the guide is made of matches of 7,000 MMR or more and pro ones, of this patch and at most a month old', () => {
  assert.deepEqual([FLOOR, WINDOW, LEAST, live.base], [7000, 30, ENOUGH_RANKED, FLOOR]); assert.ok(live.sources.ranked.matches >= LEAST);
  for (const k of ['ranked', 'pro', 'parsed'] as const) { const s = live.sources[k]!; assert.ok(s.matches && s.from >= live.patch.since && s.from >= live.generatedAt - (WINDOW + 1) * 86400, k); }
  assert.equal(live.patch.id, main(facts.patch)); assert.ok(live.history.every((d) => d.patch === live.patch.id));
});
test('each proof pair agrees from both sides', () => {
  for (const a of PROOF) for (const b of PROOF) if (a < b) {
    const x = proof.heroes[a].vs![b], y = proof.heroes[b].vs![a];
    assert.deepEqual(x, [y[0], y[0] - y[1]]);
  }
});
test('the published files were made together, and the status file tells the truth about them', () => {
  assert.ok(coherent({ snapshot: live, static: facts, notes }));
  assert.deepEqual([status.at, status.patch, status.notes], [live.generatedAt, live.patch.id, notes.v]);
  assert.equal(main(status.live.latest), status.live.id);
  if (status.ok && !status.wait) assert.equal(status.live.id, live.patch.id, 'a finished update shows the newest patch');
  assert.ok(status.log.every((e, i) => !i || e.at <= status.log[i - 1].at), 'the log is newest first');
});
test("Valve's notes: known heroes and items, both languages, one patch only", () => {
  for (const [id, list] of Object.entries(notes.heroes)) { assert.ok(facts.heroes.some((h) => h.id === Number(id)), id); for (const n of list) assert.ok(n.en && n.es && main(n.v) === notes.patch, `${id} ${n.en}`); }
  assert.ok(Object.values(notes.heroes).flat().every((n) => !/<[a-z]/i.test(n.en + n.es)));
});
test('every hero has four abilities, four talent levels and names in both languages', () => {
  assert.ok(facts.heroes.length >= 128 && new Set(facts.heroes.map((h) => h.id)).size === facts.heroes.length);
  for (const h of facts.heroes) {
    assert.deepEqual(h.ab.map((a) => a.key), ['Q', 'W', 'E', 'R'], h.key);
    assert.deepEqual(h.tal.map((t) => t.length), [2, 2, 2, 2], h.key);
    for (const x of [...h.ab, ...h.tal.flat()]) assert.ok(x.es && x.en, `${h.key} ${x.id}`);
  }
  for (const [k, i] of Object.entries(facts.items)) assert.ok(i.es && i.en, k);
});
test("control durations are Valve's: each one is read again from the game files", (t) => {
  // While a new patch waits, the installed game files are already the next ones.
  if (Object.keys(readJson('node_modules/dotaconstants/build/patchnotes.json')).at(-1)!.replace('_', '.') !== facts.patch) return t.skip('the game files are from another patch');
  const ab = readJson('node_modules/dotaconstants/build/abilities.json'); let n = 0;
  for (const a of facts.heroes.flatMap((h) => h.ab)) if (a.ctl) {
    const [, field, , from] = CONTROL[a.code]; if (!field) { assert.deepEqual(a.ctl.s, [], a.code); continue; }
    if (from) { assert.equal(ab[from].attrib.find((x: any) => x.key === field).value[0], String(a.ctl.s[0]), a.code); continue; }
    const raw = [ab[a.code].attrib.find((x: any) => x.key === field).value].flat().map((x: string) => Number(String(x).replace(/[%+]/g, '')));
    assert.deepEqual(a.ctl.s, raw.every((x) => x === raw[0]) ? [raw[0]] : raw, a.code); n++;
  }
  assert.ok(n > 120, String(n));
});
test('a hero whose text in the game stuns, roots, silences or hexes has control, unless it is written here why not', () => {
  const by = (key: string) => controls(facts.heroes.find((h) => h.key === key)!).map((x) => [x.a.ctl!.e, x.secs]);
  assert.deepEqual(by('crystal_maiden'), [['root', 3]]); assert.ok(by('enigma').some(([e, s]) => e === 'hold' && s === 4)); assert.ok(by('naga_siren').length === 2); assert.deepEqual(by('pudge').find(([e]) => e === 'pull'), ['pull', 0]);
  /** Skills whose text names one of these and that don't do it to an enemy. */
  const NOT = new Set(['legion_commander_press_the_attack', 'oracle_false_promise' /* they take them off an ally */, 'lion_finger_of_death' /* "disabled" is its own melee attack */, 'luna_eclipse' /* "do not stun" */, 'lycan_howl' /* less armor and damage */,
    'monkey_king_tree_dance', 'ringmaster_the_box' /* to themselves */, 'silencer_curse_of_the_silent' /* the silence is another skill's */, 'viper_viper_strike' /* only passives */]);
  const ab = readJson('node_modules/dotaconstants/build/abilities.json'), odd: string[] = [];
  for (const a of facts.heroes.flatMap((h) => [...h.ab, ...(h.more ?? [])])) if (!a.ctl && a.t !== 'passive' && !NOT.has(a.code) && /\b(stun|stuns|stunned|stunning|root|roots|rooted|rooting|silence|silences|silenced|silencing|hex|hexes|hexed|taunt|taunts|fear|fears|sleep|cyclone|disarm|disarms|disarming|leash|leashes|immobiliz\w+|disabl\w+)\b/i.test(ab[a.code]?.desc ?? '')) odd.push(`${a.code}: ${ab[a.code].desc}`);
  assert.deepEqual(odd, []);
});
test('only heroes that no patch notes name yet are new', (t) => {
  const notes = readJson('node_modules/dotaconstants/build/patchnotes.json'); if (Object.keys(notes).at(-1)!.replace('_', '.') !== facts.patch) return t.skip('the game files are from another patch');
  const named = new Set(Object.values<any>(notes).flatMap((n) => Object.keys(n.heroes ?? {}))); for (const h of facts.heroes) assert.equal(!!h.fresh, !named.has(h.key), h.key);
});
test('no build spends more points than a skill has', () => {
  // Winter Wyvern's innate item (Eldwurm's Edda) raises one basic skill to level 5; Valve lets Invoker's orbs reach 8.
  const most: Record<string, number> = { invoker: 8, winter_wyvern: 5 };
  for (const h of facts.heroes) for (const b of roleBlocks(live, h.id).flatMap((x) => x.d.skills ?? [])) h.ab.forEach((a) => {
    const n = b.order.filter((o) => o[1] === a.id).length;
    assert.ok(n <= (most[h.key] ?? 4), `${h.name} ${a.en} ${n}`);
  });
});
test('every skill order played follows the rules of the game', () => {
  const bad: string[] = []; let n = 0;
  for (const id of Object.keys(live.heroes)) {
    const h = facts.heroes.find((y) => y.id === Number(id))!;
    for (const b of roleBlocks(live, Number(id)).flatMap((x) => x.d.skills ?? [])) { const order = b.order.map((o: number[]) => lettersOf(h)(o[1])).join(''); n++; if (buildProblem(h, { ...emptyBuild(), order }, facts.items)) bad.push(`${h.name} ${order}`); }
  }
  assert.ok(n > 100, String(n)); assert.deepEqual(bad, []);
});
test('proof heroes keep a legal build: no skipped levels, ultimate not before 6', (t) => {
  if (live.patch.id !== proof.patch.id) return t.skip('the proof is from another patch');
  for (const id of PROOF) {
    const h = facts.heroes.find((x) => x.id === id)!, order = (proof.heroes[id] as any).skills[0].order as [number, number][];
    assert.ok(order.find((o) => o[1] === h.ab[3].id)![0] >= 6, h.name);
    assert.deepEqual(order.slice(0, 10).map((o) => o[0]), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], h.name);
    assert.ok(itemPlan(proof.heroes[id] as any, facts.items)!.start.length > 2);
    assert.ok(positions(proof.heroes[id]));
  }
});
