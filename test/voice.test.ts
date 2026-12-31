import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { lines, print } from '../scripts/voice/lines';
import { en, es } from '../src/growth';
import { byLead, again, joined, LEADS, OF_HERO, open, PLAIN, plain, speaker, used, warned } from '../src/lines';
import { HEROES, PRINT, VERSION } from '../src/recorded';
import { coming, THINGS, warnings, type Next } from '../src/timings';

const voice = fileURLToPath(new URL('../public/voice/', import.meta.url).href), root = `${voice}${VERSION}/`, packs = new Map<string, Map<string, ArrayBuffer>>();
const pack = (l: string, p: string) => { const k = `${l}/${p}`; if (!packs.has(k)) { const b = readFileSync(`${root}${k}.bin`); packs.set(k, open(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)); } return packs.get(k)!; };
/** The recording of a piece, as the app looks for it. */
const sound = (l: string, piece: string) => { const [p, k] = piece.split('/'); return pack(l, p).get(k); };
/** 32 kbit/s. */
const seconds = (b: ArrayBuffer) => b.byteLength / 4000;

test('everything the voice can say has its own recording, in both languages', () => {
  const want = new Set<string>(PLAIN.map(plain)); assert.ok(HEROES.length >= 128);
  for (const id of HEROES) { for (const k of ['ult', 'bkb', 'back'] as const) { want.add(used(id, k)); want.add(again(id, k, true)); want.add(again(id, k, false)); } }
  // A whole match, second by second, with every group of warnings and marks somebody could have.
  for (const lead of LEADS) for (const on of [THINGS, THINGS.filter((x) => x !== 'stack'), ['power', 'bounty'] as typeof THINGS, ['bounty', 'water'] as typeof THINGS]) for (const m of [{ roshan: [], tormentor: [] }, { roshan: [1200, 1800], tormentor: [900] }, { roshan: [1260], tormentor: [1140] }])
    for (let t = -30; t < 5400; t++) for (const [n, l] of byLead(warnings(m, t, t + 1, lead, on), lead)) for (const x of warned(l, n)) want.add(x);
  for (const l of ['es', 'en']) for (const x of want) { const b = sound(l, x); assert.ok(b, `${l} ${x}`); const head = new Uint8Array(b, 0, 2); assert.ok(head[0] === 0xff && (head[1] & 0xe0) === 0xe0, `${l} ${x} is not a recording`); assert.ok(seconds(b) > 0.4 && seconds(b) < 8, `${l} ${x}: ${seconds(b)} s`); }
  assert.ok(want.size > 950, String(want.size));
});
test('what rarely comes at the same second is said one after another', () => {
  const x = (k: Next['k'], kind?: Next['kind']): Next => ({ k, at: 0, kind });
  assert.deepEqual(warned([x('power'), x('bounty')], 15), ['15/power+bounty']); assert.deepEqual(warned([x('roshan', 'may'), x('power')], 30), ['30/may', '30/power']); assert.deepEqual(warned([], 15), []);
  assert.equal(coming({ roshan: [], tormentor: [] }, 899, ['tormentor'])[0].at, 900);
});
test('the recordings are of the words the app has now', () => {
  assert.equal(PRINT, print(), 'the words changed: record them again with scripts/voice');
  assert.deepEqual(readdirSync(voice), [VERSION]); assert.ok(existsSync(`${root}es/base.bin`));
  // The same sentence on the screen and in the voice.
  assert.equal(lines('es')['15']['power+bounty'], `${es.sayIn('Runa de poder y runas de recompensa', 15)}.`); assert.equal(lines('en')['30'].tormentor, `${en.sayIn('Tormentor', 30)}.`);
  assert.equal(joined(['Runa de poder', 'runas de recompensa', 'campamentos'], es.sayAnd), 'Runa de poder, runas de recompensa y campamentos'); assert.equal(joined(['A'], ' y '), 'A');
});
test('no Spanglish: in Spanish only the names of the game are in English', () => {
  for (const x of Object.values(lines('es')).flatMap((p) => Object.values(p))) assert.doesNotMatch(x.replace(/\{[^}]*\}/g, ''), /\b(overlay|bounty|ready|back|buyback|power|runes?|level|lead|camps?|stack|wisdom|water|roshan|ultimate|is|of|the|and)\b/i, x);
  for (const x of Object.values(lines('en')).flatMap((p) => Object.values(p))) assert.doesNotMatch(x.replace(/\{[^}]*\}/g, ''), /[áéíóúñ¡¿]|\b(de|runas?|en|nivel|lista|y)\b/i, x);
  assert.equal(OF_HERO.length, 7);
});
test('a voice of another language never reads our lines', () => {
  const v = (lang: string, localService = true) => ({ lang, localService }), only = [v('en-US'), v('en-GB'), v('pt-BR')];
  assert.equal(speaker(only, 'es'), null); assert.equal(speaker([v('es-ES')], 'en'), null); assert.equal(speaker([], 'es'), null);
  assert.equal(speaker([...only, v('es-ES'), v('es_MX')], 'es')?.lang, 'es_MX'); assert.equal(speaker([...only, v('es-ES')], 'es')?.lang, 'es-ES'); assert.equal(speaker([v('en-GB'), v('en-US', false), v('en-US')], 'en')?.localService, true);
});
test('the context is never suspended between warnings, and a plain audio element is the fallback', () => {
  // Owner Dec 30 2026: countdown voice silent in the Windows program. A suspended context in the hidden page can refuse
  // to resume without a click; the fallback chain then ends in silence. Guard both fixes.
  const src = readFileSync(`${voice}../../src/voice.ts`, 'utf8');
  assert.doesNotMatch(src, /\.suspend\(\)/);
  assert.match(src, /new Audio\(url\)/);
  assert.match(src, /pointerdown/);
});
