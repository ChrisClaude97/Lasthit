/** The owner's live check of December 28, 2026, 9:13 a.m.: Creators without guides, small samples apart, the age of the data in sight, what the panel reads before sharing and what the server really has. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ageOf, STALE } from '../src/age';
import { THIN } from '../src/config';
import { winners } from '../src/draft/options';
import { fastText } from '../src/fastText';
import { strings } from '../src/i18n';
import { meText } from '../src/me/text';
import { scopeText } from '../src/scopeText';
import type { Snapshot } from '../src/types';
import { guide, start } from './server';

const LANGS = ['es', 'en'] as const, read = (p: string) => readFileSync(p, 'utf8'), snap: Snapshot = JSON.parse(read('src/data/snapshot.json'));
test('1. Creators is in the main menu only while somebody has a guide published, and says "soon" everywhere else', async () => {
  const s = await start(), a = await s.join('Creador1'), has = async () => (await s.call('GET', '/api/state')).body.guides; assert.equal(await has(), false);
  const g = (await s.call('POST', '/api/guides', a.token, guide())).body; assert.ok(g.id); assert.equal(await has(), true); assert.equal((await s.call('DELETE', `/api/guides/${g.id}`, a.token)).status, 200); assert.equal(await has(), false, 'the last one is gone');
  assert.match(read('App.tsx'), /filter\(\(\[, i\]\) => i !== 2 \|\| guides\)/); assert.match(read('src/Menu.tsx'), /k === 'guides' && !guides \? null/); assert.match(read('src/Menu.tsx'), /!guides \? <Item icon="guides" label=\{t\.cr\.soon\}/); assert.match(read('src/screens/Home.tsx'), /some \? null : <Chip label=\{t\.cr\.soon\}/);
  for (const l of LANGS) { assert.match(strings[l].cr.soon, /pronto|soon/); assert.match(strings[l].cr.emptyTitle, /^(Pronto|Soon)/); }
});
test('2. the heroes go in two blocks: no small sample above a large one, in any position', () => {
  for (const pos of [0, 1, 2, 3, 4, 5]) { const l = winners(snap, pos), cut = l.findIndex((x) => x.n < THIN.draft), big = cut < 0 ? l : l.slice(0, cut), few = cut < 0 ? [] : l.slice(cut); assert.ok(big.length > 3, `${pos}`); assert.ok(big.every((x) => x.n >= THIN.draft) && few.every((x) => x.n < THIN.draft)); for (const y of [big, few]) assert.ok(y.every((x, i) => !i || y[i - 1].wr >= x.wr)); }
  const p = read('src/screens/Heroes.tsx'); assert.match(p, /testID=\{`block-\$\{item\.k\}`\}/); assert.match(read('src/heroList.tsx'), /few \? c\.ink : wrColor\(wr\)/, 'a small sample is never green or red');
  for (const l of LANGS) { const g = strings[l].ls.heroes.order.groups; assert.notEqual(g.big, g.few); assert.ok(g.bigWhy('1.000', 'Mid').includes('1.000') && g.fewWhy('1.000', '').includes('1.000')); assert.match(fastText[l].key, /muestra pequeña|small sample/); }
});
test('3. the age of the data is on Home and on Heroes without opening anything, and the warning comes at the same hour everywhere', () => {
  for (const f of ['src/screens/Home.tsx', 'src/screens/Heroes.tsx']) { assert.match(read(f), /<Fresh \/>/, f); assert.match(read(f), /<OldData \/>/, f); } assert.doesNotMatch(read('src/screens/First.tsx'), /testID="top-age"/, 'once on the page'); assert.match(read('src/screens/Hero.tsx'), /<OldData side=\{side\} edge \/>/);
  const p = read('src/screens/Heroes.tsx'); assert.ok(p.indexOf('<Fresh />') > p.indexOf('{how ? '), 'not inside what opens with a tap');
  assert.equal(STALE, 30); assert.equal(ageOf(0, 0, undefined, 29.9 * 3600), null); assert.deepEqual(ageOf(0, 0, undefined, 30 * 3600), { hours: 30, failed: false }); for (const l of LANGS) assert.ok(scopeText[l].ago(strings[l].ct.hours(11)).includes('11'));
});
test('4. before sharing the screen: what is read, what stays, how to do it by hand and that it is still being tested', () => {
  const p = read('src/scan/Auto.tsx'); assert.ok(p.indexOf('{k.note}') > 0 && p.indexOf('{k.note}') < p.indexOf('label={k.start}'), 'before the button'); assert.match(p, /testID="auto-check"/);
  for (const l of LANGS) { const k = strings[l].ky; assert.match(k.note, /héroes y el reloj|heroes and the clock/); assert.match(k.note, /no se guarda ni sale|isn't saved and never leaves/); assert.match(k.note, /a mano|by hand/); assert.match(k.title, /prueba|tested/); assert.match(k.check, /prueba|tested/); assert.match(strings[l].pn.card, /en prueba|being tested/); }
});
test('5. the summary says it is saved only with what the server answered', () => {
  const p = read('src/me/General.tsx'); assert.match(p, /if \(!there\) return null/); assert.match(p, /there\.n >= mine/);
  for (const l of LANGS) { const w = meText[l].all; assert.ok(!/guardado en tu cuenta|saved in your account/i.test(w.stays)); assert.match(w.onServer(2, 20, '28 dic'), /2 .*20 .*28 dic/); assert.match(w.notYet(1, 2), /1 .* 2/); assert.ok(w.noAnswer && w.nothingYet); }
});
