import assert from 'node:assert/strict';
import test from 'node:test';
import { about, does } from '../pipeline/about';
import { words, type ItemWords } from '../pipeline/valve';
import { readJson } from '../pipeline/files';

const T = 'dota_tooltip_ability_item_';
const say = (rows: [string, string][]): ItemWords => ({ text: new Map(rows.map(([k, v]) => [`${T}${k}_description`, v])), names: new Map([['dota_ability_variable_armor', 'de armadura'], ['dota_ability_variable_str', 'de fuerza']]) });

test('what an item does: Valve\'s text with today\'s numbers, never half a sentence', () => {
  const ring = { hc: 170, attrib: [{ key: 'mana_gain', value: '170' }, { key: 'duration', value: '10.5' }] };
  assert.equal(does('<h1>Activa: Sacrificio</h1> Consume %AbilityHealthCost% de vida para obtener %mana_gain% de maná. Dura %duration% s.<br><br>Otra cosa.', ring, 'es'), 'Activa: Sacrificio. Consume 170 de vida para obtener 170 de maná. Dura 10,5 s.');
  assert.equal(does('<h1>Active: Sacrifice</h1> Gain %mana_gain% mana. Lasts %other% seconds.', ring, 'en'), null, 'a number the files do not have');
  assert.equal(does('<h1>Active: Blast</h1> Slows enemies by %slow%%%.\\n\\nRadius: %r%', { attrib: [{ key: 'slow', value: '-30' }] }, 'en'), 'Active: Blast. Slows enemies by 30%.', 'no double negative');
  assert.equal(does(`<h1>Active: A</h1> ${'One two three. '.repeat(20)}<h1>Passive: B</h1> ${'x'.repeat(200)}`, {}, 'en')!.includes('Passive: B'), false, 'only what fits whole');
});
test('items without a skill say what they give, and both languages say the same thing', () => {
  const dc = { ring_of_protection: { attrib: [{ key: 'bonus_armor', value: '2', display: '+ {value} Armor' }] }, odd: { attrib: [{ key: 'bonus_armor', value: '3', display: '+ {value} Armor' }] }, none: { attrib: [] } };
  const tips = new Map([[`${T}ring_of_protection_bonus_armor`, '+$armor'], [`${T}odd_bonus_armor`, '+$armor']]), items: any = { ring_of_protection: {}, odd: {}, none: {}, missing: {} };
  const out = about(items, dc, { ab: { en: tips, es: tips }, items: { en: say([['odd', '<h1>Active: X</h1> Whole.']]), es: say([['odd', '<h1>Activa: X</h1> Falta %y%.']]) } });
  assert.deepEqual(out.ring_of_protection.es, '+2 de armadura'); assert.deepEqual(out.odd, { en: '+3 de armadura', es: '+3 de armadura' }, 'the Spanish text is broken: neither uses it'); assert.deepEqual(Object.keys(out).sort(), ['odd', 'ring_of_protection']);
  assert.deepEqual(about(items, dc, { ab: { en: tips, es: tips } }), {});
});
test('the published texts are whole', () => {
  const n = readJson('src/data/notes.json'), items = readJson('src/data/static.json').items; assert.ok(Object.keys(n.about).length >= Object.keys(items).length * 0.95);
  for (const [k, x] of Object.entries<any>(n.about)) for (const l of ['en', 'es']) { assert.ok(items[k], k); assert.ok(x[l].length > 5 && x[l].length <= 330, `${k} ${l}`); assert.doesNotMatch(x[l], /%\w+%|undefined|<|\$|\\n/, `${k} ${l}`); }
});
test('the word files can be read with their markup kept', () => { assert.equal(words('"A_x" "<h1>Hi</h1> \\"you\\""', 'a_', (s) => s).get('a_x'), '<h1>Hi</h1> \\"you\\"'); });
