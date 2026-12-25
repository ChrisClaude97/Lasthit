import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Snapshot } from '../src/types';
import { strings } from '../src/i18n';
import { edges } from '../src/stats';

const read = (f: string) => readFileSync(f, 'utf8'), files = ['src/hero', 'src/screens'].flatMap((d) => readdirSync(d).map((f) => `${d}/${f}`)).filter((f) => f.endsWith('.tsx'));
test('house rule: every block of ranked numbers says its patch and its games', () => {
  const need = ['anyVs', 'comboAllies', 'au.lenTitle', 'pl.pick.bestTitle', 'pl.pick.worstTitle', 'me.rose', 'duel', 'general', 'bothBad', 'power'], seen = new Set<string>();
  for (const f of files) {
    for (const [tag] of read(f).matchAll(/<EdgeList [^\n]*/g)) assert.match(tag, / stamp=/, f);
    for (const [line, , k] of read(f).matchAll(/<Section title=\{(?:`\$\{)?(t|m)\.([\w.]+)\}[^\n]*/g)) if (need.includes(k)) { seen.add(k); assert.match(line, / stamp=/, `${f}: ${k}`); }
  }
  assert.deepEqual(need.filter((k) => !seen.has(k)), [], 'a block was renamed: put it back in this list');
  // The first screen of Home, of a hero and of Selection have no room for the whole line: the games go beside each number and the patch right under.
  assert.match(read('src/screens/First.tsx'), /w\.from\(snap\.patch\.latest, day\(from\.from/); assert.match(read('src/screens/First.tsx'), /t\.ro\.games\(num\(r\.n/); assert.match(read('src/hero/Quick.tsx'), /w\.foot\(snap\.patch\.latest\)/);
  assert.match(read('src/screens/Heroes.tsx'), /<Stamp/); assert.match(read('src/heroList.tsx'), /<Stamp/);
});
test('house rule: every block of the situational tab says its patch and its games', () => {
  const f = read('src/hero/Situational.tsx'), tab = f.slice(f.indexOf('export default function Situational'), f.indexOf('function CueLine')), blocks = tab.split('<Section ').slice(1);
  assert.equal(blocks.length, 5); for (const b of blocks) assert.match(b, /<Under n=\{/);
  assert.match(f.slice(f.indexOf('export function SituationalCard')), /testID="stamp"/); assert.match(read('src/creators/Swaps.tsx'), /t\.va\.shownNote/);
});
test('Counters and Combos show the same allies with the same numbers', () => {
  const snap: Snapshot = JSON.parse(read('src/data/snapshot.json')), rows = (f: string) => /edges\(snap, hero\.id, 'al'\)[^;\n]*/.exec(read(f)), best = Object.keys(snap.heroes).map(Number).flatMap((id) => edges(snap, id, 'al').filter((e) => e.solid && e.lift > 0).reverse().slice(0, 6).map((e) => [id, e] as const));
  assert.ok(rows('src/hero/Counters.tsx') && rows('src/hero/Combos.tsx')); assert.ok(best.length);
  for (const f of ['src/hero/Counters.tsx', 'src/hero/Combos.tsx']) assert.match(read(f), /leaning\((?:al|allies), true\)/, f);
  for (const [id, e] of best) { const t = snap.heroes[id].al![e.id] ?? snap.heroes[e.id].al![id]; assert.deepEqual([e.n, e.wr], [t[0], t[1] / t[0]]); }
});
test('house rule: no text is glued to the next one, one is singular, and Settings says one thing about the account', () => {
  assert.doesNotMatch(read('src/Stamp.tsx').split('return <Tx testID="stamp"')[1].split('\n')[0], /<Tx /, 'the patch and its games are one piece of text');
  for (const t of [strings.es, strings.en]) { assert.deepEqual(Object.keys(t.cr.stat1), Object.keys(t.cr.stats)); assert.match(t.cr.followersN('1'), /^1 (seguidor|follower)$/); }
  const f = read('src/screens/Settings.tsx'); assert.match(f, /me \? t\.say\.syncOn\(me\.name\) : state === 'ok' \? t\.say\.syncOff :/);
});
