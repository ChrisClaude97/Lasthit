/** Organization (owner, Dec 28/31 2026): one Windows download, the PWA named as what it is, the map title once, three panel cards, Comparar inside Selección, Aprende only in its section. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { findParts } from '../src/sections';
import { CARD_KEYS, zoneText } from '../src/zone/text';

const read = (f: string) => readFileSync(`${import.meta.dirname}/../${f}`, 'utf8');
test('1. one Windows download button in the panel, the PWA named Añadir a pantalla de inicio, the map title once', () => {
  for (const f of ['src/zone/Home.tsx', 'src/screens/Panel.tsx', 'src/zone/Cards.tsx', 'src/scan/KeysPage.tsx']) assert.doesNotMatch(read(f), /winGet|Newer/, f);
  assert.equal((read('src/overlay/OverPage.tsx').match(/winGet/g) ?? []).length, 1);
  assert.equal(findParts('instalar', 'es').list.find((x) => x.id === 'install')?.n.es, 'Añadir a pantalla de inicio');
  assert.doesNotMatch(read('src/sections.ts'), /Instalar LastHit|Install LastHit/);
  const map = read('src/screens/MapScreen.tsx'); assert.match(map, /inside && !CONNECTED \? null/); assert.match(map, /inside \? t\.map/);
});
test('5. the panel is three cards: Partida, Overlay y tips, Avisos', () => {
  assert.deepEqual(CARD_KEYS, ['game', 'tips', 'alerts']);
  assert.deepEqual(CARD_KEYS.map((k) => zoneText.es.cards[k][0]), ['Partida', 'Overlay y tips', 'Avisos']);
  const panel = read('src/screens/Panel.tsx'); assert.match(panel, /<TipsPage /); assert.match(panel, /<AlertsPage /); assert.doesNotMatch(panel, /CardPage/);
  const cards = read('src/zone/Cards.tsx'); assert.match(cards, /export function TipsPage/); assert.match(cards, /export function AlertsPage/);
  assert.equal((cards.match(/<KeysCard \/>/g) ?? []).length, 1, 'the keys live in Overlay y tips, once');
});
test('6. Comparar is inside Selección, with no loose screen or nav entry', () => {
  for (const f of ['App.tsx', 'src/routes.ts', 'src/sections.ts', 'src/screens/Heroes.tsx', 'src/hero/Overview.tsx']) assert.doesNotMatch(read(f), /k: 'compare'/, f);
  assert.doesNotMatch(read('src/screens/Compare.tsx'), /export default/);
  assert.match(read('src/screens/Draft.tsx'), /preset=\{compare\}/);
  const to = findParts('comparar', 'es').list.find((x) => x.id === 'compare')?.to; assert.equal(typeof to === 'object' ? to.k : to, 'draft');
});
test('8. Aprende only in its section, at most a discreet link on Home', () => {
  const home = read('src/screens/Home.tsx');
  assert.equal((home.match(/k: 'learn'/g) ?? []).length, 1);
  assert.match(home, /testID="learn-link"/); assert.doesNotMatch(home, /Chip label=\{t\.gr\.learn\}|words\.title/);
  for (const f of ['src/screens/Hero.tsx', 'src/screens/Draft.tsx', 'src/screens/Heroes.tsx']) assert.doesNotMatch(read(f), /k: 'learn'/, f);
});
