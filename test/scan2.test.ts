/** What the second scan from three points of view found, so that it doesn't come back. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { options, strong } from '../src/draft/options';
import { WORDS } from '../src/glossary';
import { strings } from '../src/i18n';
import { thin } from '../src/stats';
import type { Snapshot } from '../src/types';
import { facts } from './server';

const snap: Snapshot = readJson('src/data/snapshot.json'), id = (k: string) => facts.heroes.find((h) => h.key === k)!.id, read = (f: string) => readFileSync(f, 'utf8');
test('the draft and the live panel take the heroes to pick from the same place, so the same draft gives the same ones', () => {
  for (const f of ['src/screens/Draft.tsx', 'src/panel/Pick.tsx']) { assert.match(read(f), /options\(/, f); assert.doesNotMatch(read(f), /suggest\(/, f); }
  for (const pos of [0, 1, 2, 3, 4, 5]) for (const foes of [[id('axe')], [id('axe'), id('crystal_maiden')]]) {
    const x = options(snap, foes, [], pos); assert.ok(x.list.length <= 8); const first = x.list.findIndex(thin); if (first >= 0 && x.list.filter((r) => r.score > 0).length >= 3) assert.ok(x.list.slice(first).every(thin), 'enough games go first');
    assert.ok(x.list.every((r) => !foes.includes(r.id))); assert.equal(x.small, x.list.length > 0 && x.list.every(thin));
  }
});
test('next to small samples there is always a list with many games, and it never offers a hero already taken', () => {
  for (const pos of [0, 1, 2, 3, 4, 5]) { const x = strong(snap, pos, []); assert.equal(x.length, 5, String(pos)); assert.ok(x.every((r) => r.n >= 1000 && r.wr > 0.5)); assert.ok(strong(snap, pos, [x[0].id]).every((r) => r.id !== x[0].id)); }
});
test('the glossary has the same words in both languages, and the words of the scan are in it', () => {
  assert.equal(WORDS.es.length, WORDS.en.length); for (const l of ['es', 'en'] as const) for (const w of WORDS[l]) assert.ok(w.said && w.ours && w.what, `${l} ${w.said}`);
  for (const w of ['Ward', 'Carry', 'Creep', 'Mid', 'Offlane', 'Support']) assert.ok(WORDS.es.some((x) => x.said === w), w);
});
test('Spanish screens write one word for each thing: no loose wards, carry, creeps or likes', () => {
  const texts = (v: unknown): string[] => (typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(texts) : v && typeof v === 'object' ? Object.values(v).flatMap(texts) : []);
  for (const x of texts(strings.es)) assert.doesNotMatch(x, /\b(wards?|carry|carries|creeps?|likes?)\b/i, x);
});
test('the games a tab leaves out are said with their number, and they add up', () => {
  const x = snap.heroes[id('axe')] as any; assert.ok(x); const s = read('src/hero/Source.tsx'); assert.match(s, /testID="how-counted"/); assert.match(s, /testID="why-fewer"/);
  const nine = strings.es.va.noNine('7'); assert.match(nine, /7 no llegó a 9 puntos/); const { left, leftPos, leftLane } = strings.es.cl; assert.equal(left('58', [['29', leftPos(false, 20)], ['29', leftLane(false)]]), 'De las otras 58, 29 son de posiciones con menos de 20 partidas y 29 no tienen un rival claro en su línea al minuto 10.'); assert.equal(left('29', [['29', leftPos(false, 20)]]), 'Las otras 29 son de posiciones con menos de 20 partidas.'); assert.equal(left('1', [['1', leftLane(true)]]), 'La otra no tiene un rival claro en su línea al minuto 10.'); assert.equal(strings.es.cl.srcTitle('1.100', 'partidas de 7k+', '7.42a', '1.107'), 'Muestra: 1.100 de 1.107 partidas de 7k+, Parche 7.42a'); assert.equal(strings.es.cl.srcTitle('1.107', 'partidas de 7k+', '7.42a'), 'Muestra: 1.107 partidas de 7k+, Parche 7.42a');
  assert.doesNotMatch(read('src/hero/Situational.tsx'), /t\.va\.intro/);
});
test('the example of a guide has its three buttons, and none of them asks the server for anything', () => {
  const f = read('src/creators/Welcome.tsx'), box = f.slice(f.indexOf('function Try()'), f.indexOf('/** What a published guide')); for (const k of ['t.cr.like', 't.cr.follow', 't.cr.share']) assert.ok(box.includes(k), k); assert.doesNotMatch(box, /call\(|fetch\(/);
  assert.match(strings.es.cl.ex.liked, /no se guarda/); assert.match(strings.es.cl.ex.followed, /no se guarda/); assert.match(strings.es.cl.kept.title, /Solo en este dispositivo/);
});
