import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { OVER_OPEN, WINDOWS, WINDOWS_V } from '../src/config';
import { readJson } from '../pipeline/files';
import { png } from '../pipeline/png';
import { ACTS, clean, EMPTY, PAD, PAD_OVER, PAD_TIPS, sameKey, TIP_HANDS, usedByDota, withOver } from '../src/scan/keys';
import { bytes, type Pic } from '../src/scan/see';
import { bag, Colour, colourOf, goodsOf, headsIn, headsOf, ICON, itemsIn, LOW, MAP, pack, placeOf, seenOn, SOLD, watch, type HeadMarks, type Slot, type TipMarks } from '../src/tips/read';
import { KINDS, mayTip, TIPS, tidyTips } from '../src/tips/set';
import { tipText } from '../src/tips/text';
import { sameGame } from '../src/tips/tips';

const HERE = import.meta.dirname, marks: TipMarks = readJson('src/data/tipmarks.json'), faces: HeadMarks = readJson('src/data/tipheads.json'), goods = goodsOf(marks), heads = headsOf(faces), read = (f: string) => readFileSync(`${HERE}/../${f}`, 'utf8');
const blank = (w: number, h: number): Pic => { const data = new Uint8Array(w * h * 4); for (let i = 3; i < data.length; i += 4) data[i] = 255; return { w, h, data }; };
/** The six places of a real capture of 7.42, in the piece the program copies. `by`: with the bar further to the right. */
function low(name: string, by = 0): Pic {
  const p = png(readFileSync(`${HERE}/bags/${name}.png`)), o = blank(LOW.w, LOW.h); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const a = (y * p.w + x) * 4, X = x + 386 + by; if (X < o.w) o.data.set(p.data.subarray(a, a + 4), ((y + 4) * o.w + X) * 4); } return o;
}
const REAL: Record<string, Slot[]> = { start: ['branches', null, '', 'tango', 'branches', 'quelling_blade'], mid: ['blink', 'arcane_boots', 'magic_wand', 'headdress', 'tpscroll', ''], charges: ['mask_of_madness', 'power_treads', 'flask', 'ward_observer', '', 'tpscroll'], empty: ['', '', '', '', '', ''] };

test('the items of real pictures of the patch: the right one or "not sure", never another', () => {
  assert.ok(marks.items.length >= 190); assert.equal(new Set(marks.items).size, marks.items.length);
  for (const [k, l] of Object.entries(REAL)) assert.deepEqual(itemsIn(new Colour(low(k)), goods), l, k);
});
test('a hero with more skills has the six places further to the right: they are found, and an empty bar finds nothing', async () => {
  for (const by of [0, 40, 80]) { const p = new Colour(low('mid', by)), at = await placeOf(p, goods); assert.ok(at !== null && Math.abs(at - by) <= 2, `${by}: ${at}`); assert.deepEqual(itemsIn(p, goods, at), REAL.mid); }
  assert.equal(await placeOf(new Colour(low('empty')), goods), null); assert.equal(await placeOf(new Colour(blank(LOW.w, LOW.h)), goods), null);
});
test('one look proves nothing: an item counts from the second, and leaves only after several clear looks without it', () => {
  let b = pack(bag(), ['blink', '', '', '', '', '']); assert.equal(b.own, null); b = pack(b, ['blink', 'manta', '', '', '', '']); assert.deepEqual(b.own, ['blink']); b = pack(b, ['blink', 'manta', '', '', '', '']); assert.deepEqual(b.own, ['blink', 'manta']);
  // Recharging it looks different: a place that can't be told keeps everything.
  for (let i = 0; i < 10; i++) b = pack(b, ['blink', null, '', '', '', '']); assert.deepEqual(b.own, ['blink', 'manta']);
  for (let i = 1; i < SOLD; i++) b = pack(b, ['blink', '', '', '', '', '']); assert.deepEqual(b.own, ['blink', 'manta']); b = pack(b, ['blink', '', '', '', '', '']); assert.deepEqual(b.own, ['blink']);
});

/** A minimap with those heads on it, over a ground with its own noise. */
function ground(put: [number, number, number][]): Pic {
  const o = blank(MAP.w, MAP.h), raw = bytes(faces.icons); let s = 7; for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = (s >> 16) % 30, i = (y * o.w + x) * 4; o.data[i] = 40 + n; o.data[i + 1] = 62 + n + (x >> 3); o.data[i + 2] = 34 + n; }
  for (const [id, X, Y] of put) { const at = faces.heroes.indexOf(id) * ICON * ICON * 4; for (let y = 0; y < ICON; y++) for (let x = 0; x < ICON; x++) { const a = at + (y * ICON + x) * 4, k = raw[a + 3] / 255, i = ((Y + y) * o.w + X + x) * 4; for (let c = 0; c < 3; c++) o.data[i + c] = o.data[i + c] * (1 - k) + raw[a + c] * k; } } return o;
}
test('who is on the minimap is recognised, and nobody who is not there', () => {
  const ten = [1, 5, 14, 22, 35, 97, 7, 126, 86, 53], on = ten.slice(0, 6), p = ground(on.map((id, i) => [id, 20 + i * 40, 30 + ((i * 53) % 200)])); assert.deepEqual(headsIn(p, heads, ten).sort((a, b) => a - b), [...on].sort((a, b) => a - b)); assert.deepEqual(headsIn(ground([]), heads, ten), []);
});
test("missing: only a rival who is alive, after three looks at a map that was really read, and never from a map that wasn't", () => {
  const mine = [1, 2, 3, 4], foes = [10, 11]; let w = watch(), r = seenOn(w, 100, [1, 2, 3, 10, 11], mine, foes); assert.ok(r.read); assert.deepEqual(r.gone, []); w = r.w;
  // The map covered, or the shop open: it doesn't count as not seeing them.
  for (let t = 102; t < 140; t += 2) { r = seenOn(w, t, [1], mine, foes); assert.equal(r.read, false); assert.deepEqual(r.gone, []); w = r.w; }
  for (const t of [140, 142]) { r = seenOn(w, t, [1, 2, 3, 11], mine, foes); assert.deepEqual(r.gone, []); w = r.w; } r = seenOn(w, 144, [1, 2, 3, 11], mine, foes); assert.deepEqual(r.gone.map((x) => x.id), [10]); w = r.w;
  // Dead: they aren't missing. And when they come back their count starts again.
  r = seenOn(w, 146, [1, 2, 3, 11], mine, [11]); assert.deepEqual(r.gone, []); w = r.w; r = seenOn(w, 148, [1, 2, 3, 11], mine, foes); assert.deepEqual(r.gone, []);
  // A portrait in grey is a dead hero.
  const grey = blank(46, 18), red = blank(46, 18); for (let i = 0; i < grey.data.length; i += 4) { grey.data.set([90, 92, 91], i); red.data.set([150, 60, 40], i); } assert.ok(colourOf(grey, 0, 0, 46, 18) < 0.1); assert.ok(colourOf(red, 0, 0, 46, 18) > 0.5);
});

test('every account has the tips (owner, Dec 27 2026); whoever has no account sees nothing of them', () => {
  assert.equal(OVER_OPEN, false); assert.equal(mayTip(null), false); assert.equal(mayTip(undefined), false); assert.equal(mayTip({}), true); assert.equal(mayTip({ owner: false }), true); assert.equal(mayTip({ owner: true }), true);
  const d = read('src/tips/door.tsx'); assert.match(d, /mayTip\(me\) && parts && x \?/); assert.match(d, /\{open && parts \? <parts\.Engine/); const t = read('src/tips/Live.tsx'); assert.match(t, /ready = open && !!host\?\.tips && !!host\.peek, on = ready && set\.on, map = on && !set\.off\.includes\('map'\)/); assert.match(t, /if \(!open\) return; tipHand\.current = act/);
  // The keys of the tips are only on their own card.
  assert.doesNotMatch(read('src/scan/KeysPage.tsx'), /KeyCells list=\{(ACTS|TIP_HANDS)\}/);
});
test("without an account nobody even downloads them: they are a file of their own, and neither the page nor the service worker brings it or the pictures it compares with", () => {
  // Only the door and what is kept in the account are in the program everybody opens.
  for (const f of readdirSync(`${HERE}/../src`, { recursive: true, encoding: 'utf8' }).filter((x) => /\.tsx?$/.test(x) && !x.startsWith('tips'))) assert.doesNotMatch(read(`src/${f}`), /from '[./]*tips\/(?!door'|set')/, f);
  const all = [...read('App.tsx').matchAll(/from '\.\/src\/tips\/(\w+)'/g)].map((x) => x[1]); assert.deepEqual(all, ['door']); assert.match(read('src/tips/door.tsx'), /import\('\.\/all'\)/); for (const f of ['door.tsx', 'set.ts']) for (const l of read(`src/tips/${f}`).split('\n').filter((x) => /^import /.test(x))) assert.doesNotMatch(l, /^import (?!type).*'\.\/(all|Live|base|tips|TipsCard|text|draw|read)'/, l);
  const sw = read('public/sw.js'), parts = new Function(`${/const parts = .*;/.exec(sw)![0]} return parts;`)() as (p: string) => string[];
  assert.deepEqual(parts('<meta name="lasthit-marks" content="/data/marks-1.json"><meta name="lasthit-tipmarks" content="/data/tipmarks-1.json"><meta name="lasthit-tipheads" content="/data/tipheads-1.json"><meta name="lasthit-form" content="/data/form-1.json"><meta name="lasthit-data" content="/data/core-1.json /data/pairs-1.json"><script src="/_expo/static/js/web/index-1.js" defer></script>'), ['/data/core-1.json', '/data/pairs-1.json', '/_expo/static/js/web/index-1.js']);
});
test('the notice about who is missing is off until each person turns it on, and what they choose is kept in their account', () => {
  // The seven kinds come out by themselves, 3 to 5 every ten minutes (owner, Dec 28 2026). The kinds were others before: whoever had the tips off keeps them off, and the notice of the map stays the way they had chosen it.
  assert.deepEqual(TIPS, { v: 3, on: true, off: ['map'] }); assert.deepEqual(tidyTips({}), TIPS); assert.deepEqual(tidyTips({ on: false, off: ['map'] }), { ...TIPS, on: false }); assert.deepEqual(tidyTips({ v: 2, on: false, off: ['map', 'coach', 'fight'] }), { ...TIPS, on: false }); assert.deepEqual(tidyTips({ v: 2, on: true, off: ['coach'] }), { ...TIPS, off: [] }); assert.deepEqual(tidyTips({ v: 3, on: true, off: ['farm', 'hack'] }), { v: 3, on: true, off: ['farm'] });
  const k = clean({ b: { shut: { code: 'Insert' } }, tips: { v: 3, on: true, off: ['farm'] } }); assert.deepEqual(k.tips, { v: 3, on: true, off: ['farm'] }); assert.deepEqual(k.b.shut, { code: 'Insert' }); assert.deepEqual(clean(JSON.parse(JSON.stringify(k))), k); assert.equal(clean({ b: {} }).tips, undefined);
});
test('the two keys of the tips are free: neither Dota nor the rest of LastHit uses them', () => {
  const rest = [...Object.values(PAD), ...Object.values(PAD_OVER)]; for (const a of TIP_HANDS) { assert.ok(ACTS.includes(a)); const b = PAD_TIPS[a]!; assert.ok(!usedByDota(b), b.code); assert.ok(!rest.some((x) => sameKey(x!, b)), b.code); }
  const mine = withOver({ ...EMPTY, b: { '1ult': { code: 'Insert' } } }, PAD_TIPS); assert.equal(mine.b.shut, undefined); assert.deepEqual(mine.b.quiet, { code: 'Delete' });
});
test('the texts are the same in both languages, name every kind and say what is not promised', () => {
  const { es, en } = tipText; assert.deepEqual(Object.keys(es), Object.keys(en)); for (const x of [es, en]) for (const k of KINDS) { assert.ok(x.kinds[k]); assert.ok(x.notes[k]); } assert.match(es.notes.map, /Valve no lo ha aprobado/); assert.match(en.notes.map, /Valve has not approved it/); assert.match(es.seen, /No lee la memoria del juego/); assert.match(en.seen, /doesn't read the game's memory/);
  // The owner's own words of Dec 28 2026: it isn't connected to the game. And what nobody can promise is said too.
  assert.match(es.seen, /no está conectado a Dota 2/); assert.match(en.seen, /isn't connected to Dota 2/); assert.match(es.only, /Valve no lo ha revisado ni aprobado/); assert.match(en.only, /Valve has not reviewed or approved it/); assert.doesNotMatch(`${es.only}${en.only}`, /En prueba|Being tried/);
});
test("there is one program for everybody, and its number is the one that brings the purchases over the game", () => {
  assert.match(WINDOWS, /\/download\/windows\/LastHit\.exe$/); assert.equal(WINDOWS_V, '1.3.0'); assert.match(read('windows/LastHit.csproj'), new RegExp(`<Version>${WINDOWS_V.replaceAll('.', '\\.')}</Version>`));
  for (const f of ['src/tips/TipsCard.tsx', 'src/overlay/OverPage.tsx', 'src/scan/Auto.tsx', 'src/config.ts']) assert.doesNotMatch(read(f), /WINDOWS_TRY|windows-prueba/, f);
});
test('the same match goes on when a portrait is corrected; another match starts from nothing', () => {
  const a = { t: 600, foes: [1, 2, 3, 4, 5], me: 9 }; assert.ok(sameGame(a, { ...a, t: 610 })); assert.ok(sameGame(a, { t: 610, foes: [1, 2, 3, 4, 6], me: 9 })); assert.ok(!sameGame(a, { t: 610, foes: [1, 2, 3, 7, 6], me: 9 })); assert.ok(!sameGame(a, { ...a, t: 20 })); assert.ok(!sameGame(a, { ...a, me: 8 }));
});
