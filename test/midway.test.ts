import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { MIDWAY_HEROES, MIDWAY_UPGRADES } from '../src/midway';
import { addressOf, lostOf, pageOf } from '../src/routes';
import { findParts } from '../src/sections';

const read = (p: string) => readFileSync(p, 'utf8');

test('Midway guide: 31 heroes, each with skills, souvenirs, build and tip in both languages', () => {
  assert.equal(MIDWAY_HEROES.length, 31);
  assert.equal(new Set(MIDWAY_HEROES.map((x) => x.name)).size, 31);
  assert.equal(MIDWAY_HEROES.filter((x) => x.free).length, 9, 'nine free heroes');
  for (const x of MIDWAY_HEROES) {
    assert.ok(x.skills.length > 3, x.name);
    assert.equal(x.souvenirs.length, 2, x.name);
    assert.equal(x.build.length, 6, x.name);
    assert.ok(x.role.es && x.role.en && x.tip.es && x.tip.en, x.name);
    assert.notEqual(x.tip.es, x.tip.en, x.name);
  }
  assert.ok(MIDWAY_UPGRADES.length >= 6);
  for (const u of MIDWAY_UPGRADES) for (const s of u.steps) assert.ok(s.es && s.en && s.es !== s.en);
});

test('Midway guide: its own address, found from Home search, labelled temporary', () => {
  assert.deepEqual(pageOf('/midway'), { k: 'midway' });
  assert.equal(addressOf({ k: 'midway' }, []), '/midway');
  assert.equal(lostOf('/midway', []), null);
  assert.equal(findParts('midway', 'es').list[0]?.id, 'midway');
  assert.equal(findParts('cogliacci', 'es').list[0]?.id, 'midway');
  assert.match(read('src/screens/Midway.tsx'), /SIN DATO|NO DATA/);
  assert.match(read('src/midway.ts'), /Remove this file/);
  assert.match(read('App.tsx'), /case 'midway'/);
  // Owner, Jan 1 2027: the entry is a big event card on Home and Heroes, not a hidden chip.
  assert.match(read('src/screens/Home.tsx'), /<MidwayCard \/>/);
  assert.match(read('src/screens/Heroes.tsx'), /<MidwayCard \/>/);
  assert.doesNotMatch(read('src/screens/Home.tsx'), /label="Midway of Madness"/);
  assert.match(read('src/MidwayCard.tsx'), /Puppet King \(nivel 5\)/);
});

test('Midway guide: based on Puppet King (level 5) and up, first four difficulties do not count', () => {
  // Order is the Puppet King order: Legion first, Spirit Breaker last, Oracle and Keeper of the Light near the top.
  assert.equal(MIDWAY_HEROES[0].name, 'Legion Commander');
  assert.equal(MIDWAY_HEROES[1].name, 'Oracle');
  assert.equal(MIDWAY_HEROES.at(-1)?.name, 'Spirit Breaker');
  for (let i = 1; i < MIDWAY_HEROES.length; i++) assert.ok(MIDWAY_HEROES[i - 1].pk >= MIDWAY_HEROES[i].pk, MIDWAY_HEROES[i].name);
  const tierOf = (n: string) => MIDWAY_HEROES.find((x) => x.name === n)?.tier;
  assert.equal(tierOf('Oracle'), 'S+'); assert.equal(tierOf('Keeper of the Light'), 'S');
  assert.equal(tierOf('Sniper'), 'C'); assert.equal(tierOf('Lina'), 'C'); assert.equal(tierOf('Gyrocopter'), 'C');
  assert.match(read('src/screens/Midway.tsx'), /PUPPET KING \(NIVEL 5\)/);
  assert.match(read('src/midway.ts'), /first four difficulties do not count/);
});

test('Midway expiry flag: one switch gates card, menu, search and route', async () => {
  const { MIDWAY_UNTIL, midwayOn } = await import('../src/midway');
  assert.equal(MIDWAY_UNTIL, null, 'Valve announced no end date yet');
  assert.equal(midwayOn(), true);
  for (const f of ['src/MidwayCard.tsx', 'src/Menu.tsx', 'src/sections.ts', 'App.tsx']) assert.match(read(f), /midwayOn\(\)/, f);
});

test('Deep scan: guides page cannot go negative, daily reader only marks a finished run', () => {
  assert.match(read('server/app.ts'), /Math\.max\(0, Math\.min\(50, Math\.floor\(Number\(p\.page\)\) \|\| 0\)\)/);
  const g = read('pipeline/gather.ts');
  assert.ok(g.indexOf('reach.ranAt = now') > g.indexOf('reach.looked = NORMAL'), 'ranAt written only at the end');
  assert.doesNotMatch(g, /ranAt: kept\?\.ranAt/, 'a new patch resets the daily gate');
});
