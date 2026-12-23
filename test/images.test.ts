import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { pictures, named } from '../pipeline/pictures';
import { allPictures, CDN, picture, pictureCount } from '../src/images';
import { Shelf, type Disk } from '../src/shelf';
import { skillInTalent, skillsOf } from '../src/stats';
import type { Notes, StaticData } from '../src/types';

const root = fileURLToPath(new URL('..', import.meta.url).href), json = (f: string) => JSON.parse(readFileSync(join(root, f), 'utf8')), read = (f: string) => json(`src/data/${f}.json`);
const facts: StaticData = read('static'), notes: Notes = read('notes');

test('every hero, skill and item has its own picture, with the path that OpenDota gives', async () => {
  const dc = (f: string) => json(`node_modules/dotaconstants/build/${f}.json`);
  const heroes = dc('heroes'), skills = dc('abilities'), items = dc('items'), url = (p: string) => new URL(CDN + p).pathname, clean = (p: string) => p.replace(/\?.*$/, '');
  for (const h of facts.heroes) { assert.equal(url(picture.hero(h)), clean(heroes[h.id].img), h.name); for (const a of skillsOf(h)) assert.equal(url(picture.skill(a)), clean(skills[a.code].img), a.en); }
  for (const k of Object.keys(facts.items)) assert.equal(url(picture.item(k)), clean(items[k].img), k);
  /** Talents may show one of Invoker's spells: the same picture, counted once. */
  const own = new Set(facts.heroes.flatMap(skillsOf).map((a) => a.code)), all = allPictures(facts, [1]), n = pictureCount(facts); assert.equal(new Set(all).size, all.length); assert.equal(all.length, 2 * n.heroes + n.skills + n.items + 5 + new Set(facts.heroes.flatMap((h) => h.tal.flat()).flatMap((t) => (t.icon && !own.has(t.icon) ? [t.icon] : []))).size);
  assert.deepEqual([...all].sort(), allPictures(facts).sort(), 'favorites change the order, never the list');
  assert.equal(named(facts).get('heroes/axe.png'), 'Axe (retrato)');
});
test('a talent shows the skill it names and never another hero\'s', () => {
  const by = (n: string) => facts.heroes.find((h) => h.name === n)!;
  assert.equal(skillInTalent(by('Axe'), '+10 Battle Hunger Damage')?.en ?? null, by('Axe').ab.some((a) => a.en === 'Battle Hunger') ? 'Battle Hunger' : null);
  assert.equal(skillInTalent(by('Axe'), '+15% Evasion'), null); assert.equal(skillInTalent(by('Invoker'), '+30 Exortation Damage'), null, 'only whole words');
  let n = 0; for (const h of facts.heroes) for (const t of h.tal.flat()) { const a = skillInTalent(h, t.en); if (a) { n++; assert.ok(h.ab.includes(a) && t.en.toLowerCase().includes(a.en.toLowerCase().slice(0, 4))); } }
  assert.ok(n > 700, `${n} talents name a skill`);
  const inv = Object.fromEntries(by('Invoker').tal.flat().map((t) => [t.en, t.icon])); assert.equal(inv['-5s Tornado Cooldown'], 'invoker_tornado', 'also skills outside the four main ones');
  for (const h of facts.heroes) for (const t of h.tal.flat()) if (t.icon) assert.ok(!skillInTalent(h, t.en) && (t.icon === 'innate' || t.icon.startsWith(`${h.key}_`)), `${h.name}: ${t.en}`);
});
test('a missing picture is told by name, and innate skills without a drawing use the innate icon', async () => {
  const n: Notes = { patch: 'x', items: {}, heroes: { 2: [{ v: 'x', on: 'other', en: 'a', es: 'a', name: { en: 'Inn', es: 'Inn' }, icon: 'inn' }, { v: 'x', on: 'other', en: 'b', es: 'b', name: { en: 'Odd', es: 'Raro' }, icon: 'odd' }, { v: 'x', on: 'other', en: 'c', es: 'c', name: { en: 'Fine', es: 'Bien' }, icon: 'fine' }] } };
  const gone = ['abilities/inn.png', 'abilities/odd.png', 'heroes/axe.png', 'items/blink.png'], say = await pictures(facts, n, () => ({ inn: { is_innate: true }, odd: {} }), async (list) => list.filter((p) => gone.includes(p)));
  assert.deepEqual(n.heroes[2].map((x) => x.icon), ['innate', undefined, 'fine']);
  assert.deepEqual(say.map((x) => /: (.+?)\. /.exec(x)![1]).sort(), ['Axe (retrato)', `${facts.items.blink.es} (objeto)`, 'Raro'].sort());
  await assert.rejects(pictures(facts, null, () => ({}), async () => { throw new Error('no answer'); }));
  const icons = Object.values(notes.heroes).flat().filter((x) => x.name); assert.ok(icons.length > 100 && icons.every((x) => x.icon), 'every named skill in the notes has a picture');
});

const phone = (files: string[] = []) => { const on = new Set(files), asked: string[] = []; let net = true; const disk: Disk = { list: () => [...on], save: async (p, n) => { asked.push(p); await null; if (!net) throw new Error('offline'); on.add(n); }, uri: (n) => `file:///${n}`, drop: (n) => { on.delete(n); } }; return { disk, on, asked, net: (x: boolean) => { net = x; } }; };
test('the phone keeps each picture once and shows it without a connection', async () => {
  const p = phone(), s = new Shelf(p.disk), all = allPictures(facts);
  assert.equal(s.uri('heroes/axe.png'), null); assert.deepEqual(await Promise.all([s.want('heroes/axe.png'), s.want('heroes/axe.png')]), [true, true]); assert.equal(p.asked.length, 1);
  assert.equal(await s.fill(all), all.length); assert.equal(p.asked.length, all.length); assert.equal(p.on.size, all.length, 'no two pictures share a file');
  p.net(false); const later = new Shelf(p.disk); assert.equal(later.count(all), all.length); assert.equal(later.uri('heroes/axe.png'), 'file:///heroes__axe.png'); assert.equal(await later.want('items/blink.png'), true); assert.equal(p.asked.length, all.length);
});
test('without a connection it stops asking, and it tries again when the connection is back', async () => {
  const p = phone(); let now = 0; const s = new Shelf(p.disk, () => now), all = allPictures(facts); let told = 0; s.onChange(() => told++);
  p.net(false); assert.equal(await s.fill(all), 0); assert.ok(p.asked.length < 20, `${p.asked.length} tries`);
  const n = p.asked.length; assert.equal(await s.want(all[0]), false); assert.equal(p.asked.length, n, 'not again right away');
  p.net(true); assert.equal(s.retry(), true); assert.equal(s.round, 1); assert.ok(told); assert.equal(await s.want(all[0]), true); assert.equal(s.retry(), false); assert.equal(s.round, 1, 'nothing blinks when nothing failed');
  p.net(false); await s.want('x.png'); p.net(true); now += 6 * 60_000; assert.equal(await s.want('x.png'), true);
  s.broken(all[0]); assert.equal(s.uri(all[0]), null); assert.equal(p.on.has(all[0].replaceAll('/', '__')), false); assert.equal(await s.want(all[0]), true);
  const broken = new Shelf({ ...p.disk, list: () => { throw new Error('no disk'); } }); assert.equal(broken.count(all), 0);
});
test('no screen shows a hero, a skill or an item as a bare picture or a drawn badge', () => {
  const dir = join(root, 'src'), files = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith('.tsx'));
  for (const f of files) { const x = readFileSync(join(dir, f), 'utf8'); assert.ok(!/<Emblem/.test(x), f); if (f !== 'art.tsx') { assert.ok(!/<KeyCap/.test(x), `${f} shows a key without its picture`); assert.ok(!x.includes('steamstatic'), f); } }
});
