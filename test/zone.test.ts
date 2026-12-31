/** The live panel the way the owner asked for it (Dec 31 2026): three cards, Partida, Overlay y tips and Avisos, each switch once. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { frontText } from '../src/frontText';
import { BOX as ROW, SHOWS, spoken, usual, type Show } from '../src/overlay/cells';
import { KEYS } from '../src/panel/live';
import { THINGS } from '../src/timings';
import { boxOf, KEEP, spotOf } from '../src/tips/card';
import { BIGS, CARDS, GROUPS, groupOf, moveTip, SWITCHES, tidyTips, TIPS, turnTip } from '../src/tips/set';
import { CARD_KEYS, zoneText } from '../src/zone/text';

const read = (f: string) => readFileSync(`${import.meta.dirname}/../${f}`, 'utf8');
test('three cards and four ways out on top, with short texts, the same in both languages', () => {
  assert.deepEqual(CARD_KEYS, ['game', 'tips', 'alerts']); assert.deepEqual(zoneText.es.cards.game[0], 'Partida'); assert.deepEqual(zoneText.es.cards.tips[0], 'Overlay y tips'); assert.deepEqual(zoneText.es.cards.alerts[0], 'Avisos'); assert.deepEqual(Object.keys(zoneText.es.cards), CARD_KEYS); assert.deepEqual(Object.keys(zoneText.es.links), ['tiers', 'notes', 'guides', 'app']);
  const shape = (x: unknown): unknown => (x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, shape(v)])) : typeof x); assert.deepEqual(shape(zoneText.es), shape(zoneText.en));
  for (const l of ['es', 'en'] as const) { const all = JSON.stringify(zoneText[l], (_, v) => (typeof v === 'function' ? String(v) : v)); assert.doesNotMatch(all, /[—–!]/); assert.doesNotMatch(all, /party|coach|1-100|\bMMR\b/i); for (const x of Object.values(zoneText[l].cards)) assert.ok(x[0].length <= 26 && x[1].length <= 48, x.join()); for (const x of Object.values(zoneText[l].sw)) assert.ok(x[1].length <= 90, x.join()); }
});
test('every switch is in one of the three cards only, and the page draws each of them once', () => {
  assert.equal(new Set(SWITCHES).size, SWITCHES.length); for (const g of GROUPS) for (const k of CARDS[g]) assert.equal(groupOf(k), g);
  const p = read('src/zone/Cards.tsx'); for (const s of ['CARDS.picks', 'CARDS[of]', 'CARDS.live']) assert.equal(p.split(`list={${s}}`).length, 2, s); assert.equal(p.match(/SHOWS\.map\(/g)?.length, 1); assert.equal(p.match(/put\(\{ on \}\)/g)?.length, 1); assert.equal(p.match(/change\(\{ voice \}\)/g)?.length, 1);
  for (const f of ['src/zone/Home.tsx', 'src/overlay/OverPage.tsx', 'src/tips/TipsCard.tsx', 'src/screens/Panel.tsx']) assert.doesNotMatch(read(f), /Toggle|turnTip/, f);
  const a = turnTip(TIPS, 'neutral', false); assert.deepEqual(a.off, ['neutral', 'map']); assert.deepEqual(turnTip(a, 'neutral', true), TIPS);
});
test('the voice only says what is on the list of the screen, and the camps to stack are only said', () => {
  const o = usual(1), all = { on: THINGS, foes: true, kinds: undefined }; assert.deepEqual(spoken(all, null).on, THINGS); const few: Show[] = ['roshan', 'bkb'], x = spoken(all, { show: few, till: undefined }); assert.deepEqual(x.on.slice().sort(), ['roshan', 'stack']); assert.deepEqual(x.kinds, ['bkb']); assert.equal(x.foes, true);
  assert.equal(spoken(all, { show: ['roshan'], till: undefined }).foes, false); /* What they had silenced stays silent. */ assert.deepEqual(spoken({ on: ['stack'], foes: false }, { show: SHOWS, till: undefined }), { on: ['stack'], foes: false, kinds: [] }); for (const k of KEYS) assert.ok(SHOWS.includes(k)); assert.ok(o.show.length > 3);
  const t = read('src/timer.tsx'); assert.match(t, /setup: chosen \}\)/, 'what is kept is what they chose, not what the list leaves'); assert.match(read('src/overlay/Over.tsx'), /follow\(\{ show: o\.show, till: o\.till \}\)/);
});
test('wherever a card is dragged, it never covers the clock, the minimap or the items', () => {
  assert.ok(ROW.tall > 0); for (const W of [1350, 1920, 2560]) for (const g of GROUPS) for (const big of ['s', undefined, 'l'] as const) for (const at of [undefined, { x: -5000, y: -5000 }, { x: 5000, y: 5000 }, { x: 0, y: 500 }]) for (const right of [undefined, true as const]) {
    const b = boxOf(g, { ...(at ? { at } : {}), ...(big ? { big } : {}) }, right, W); assert.ok(b.y >= KEEP.top && b.y + b.h <= KEEP.low + 1, `${g} ${b.y} ${b.h}`); assert.ok(W / 2 + b.x - b.w / 2 >= 0 && W / 2 + b.x + b.w / 2 <= W, g); assert.equal(Math.round(b.w), Math.round(BOX(g) * BIGS[big ?? 'm']));
  }
  // The list of heroes hangs from where its box starts, however short it is; the rest stand right above the minimap.
  assert.equal(spotOf(1920, 1080, 130, 'picks', TIPS).y, 240); assert.equal(spotOf(1920, 1080, 480, 'picks', TIPS).y, 240); for (const h of [60, 96, 140]) assert.equal(spotOf(1920, 1080, h, 'build', TIPS).y + h, 782);
  const m = moveTip(TIPS, 'foes', { at: { x: 100, y: 300 } }); assert.deepEqual(m.look, { foes: { at: { x: 100, y: 300 } } }); assert.deepEqual(moveTip(m, 'foes', { at: undefined }), TIPS);
});
const BOX = (g: (typeof GROUPS)[number]) => ({ picks: 348, build: 316, foes: 316, neutral: 316, live: 316 })[g];

test('one thing is said once: the side of the minimap, that Valve has not approved it, and what went wrong when signing in (owner, Dec 29 2026)', () => {
  const cards = read('src/zone/Cards.tsx');
  assert.equal(cards.split('map-right').length - 1, 1); const you = cards.slice(cards.indexOf('function You(')); assert.doesNotMatch(you.slice(0, you.indexOf('\n}')), /map-right|\.right/);
  // Whatever else they touch, the side they chose stays.
  const right = { ...TIPS, right: true as const }; assert.equal(turnTip(right, 'farm', false).right, true); assert.equal(moveTip(right, 'live', { big: 'l' }).right, true); assert.equal(tidyTips(JSON.parse(JSON.stringify(right))).right, true);
  assert.doesNotMatch(JSON.stringify(zoneText), /Valve/); assert.doesNotMatch(read('src/creators/Front.tsx'), /t\.legal/); for (const l of ['es', 'en'] as const) assert.equal(frontText[l].legal.split('Valve ').filter((x) => /^(no |has )/.test(x)).length, 1);
  assert.doesNotMatch(read('src/creators/Account.tsx'), /useSend\(\)/); assert.match(read('src/creators/parts.tsx'), /if \(!quiet && !x\.field/);
});
