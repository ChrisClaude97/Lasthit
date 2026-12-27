import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { MIN } from '../src/config';
import { emptyBuild, MAX_ITEMS } from '../src/creators';
import { coreOf, dataBuild, often } from '../src/creators/fromData';
import { strings } from '../src/i18n';
import { brief, lateText } from '../src/lateText';
import { gamesAt, rolesIn, variantsOf, viewOf, type Side } from '../src/pick';
import { BIG, coreShare, itemPlan, LATE } from '../src/stats';
import type { Notes, Snapshot, StaticData } from '../src/types';

const live: Snapshot = readJson('src/data/snapshot.json'), facts: StaticData = readJson('src/data/static.json'), notes: Notes = readJson('src/data/notes.json'), LANGS = ['es', 'en'] as const, read = (f: string) => readFileSync(f, 'utf8');
const SIDES: Side[] = ['ranked', 'pro'];
test('every hero has its late game in every position it is played in, or says that there is no data', () => {
  assert.equal(facts.heroes.length, 128); const seen = new Set<number>();
  for (const h of facts.heroes) for (const side of SIDES) for (const pos of [1, 2, 3, 4, 5]) {
    const where = `${h.name} ${side} ${pos}`, v = viewOf(live, h.id, side, pos), p = itemPlan(v, facts.items);
    // Without a plan the page says SIN DATO with the count, and that is only right with too few games.
    if (!p) { assert.ok((v?.items?.n ?? 0) < MIN.proGames, where); assert.ok(gamesAt(live, h.id, side, pos) < MIN.proGames || !rolesIn(live, h.id, side).some((r) => r.pos === pos) || !!v?.items, where); continue; }
    seen.add(h.id); const raw = new Map(v!.items!.list.map((e: any) => [e[0], e]));
    for (const e of p.tail) {
      const [, n, w, at] = raw.get(e.k)! as any; assert.deepEqual([e.n, e.at, e.share], [n, at, n / p.n], `${where} ${e.k}`); assert.equal(e.wr, w / n, `${where} ${e.k}`);
      assert.ok(e.at > LATE && e.n >= MIN.item && facts.items[e.k].c >= BIG, `${where} ${e.k}`); assert.ok(e.n <= p.n, where);
    }
    for (const e of p.thin) assert.ok(e.at > LATE && e.n < MIN.item && e.wr === null, `${where} ${e.k}`);
    // The middle of the game and the late game split the list: nothing is lost and nothing is twice.
    const all = [...p.mid, ...p.tail, ...p.thin].map((e) => e.k); assert.equal(new Set(all).size, all.length, where);
    for (const e of p.main) assert.ok(all.includes(e.k), `${where} lost ${e.k}`); for (const e of p.mid) assert.ok(e.at <= LATE, `${where} ${e.k}`);
    for (const e of p.flex) assert.ok(!p.tail.some((x) => x.k === e.k), `${where} ${e.k}`);
    assert.deepEqual(p.tail.map((e) => e.at), p.tail.map((e) => e.at).sort((a, b) => a - b), where);
  }
  assert.equal(seen.size, 128);
});
test('the block comes right after the middle of the game, also without a plan and in a position nobody plays', () => {
  const f = read('src/hero/Items.tsx'), at = (x: string) => { const i = f.indexOf(x); assert.ok(i > 0, x); return i; };
  assert.ok(at('<Start hero={hero}') < at('title={t.itemsEarly}') && at('title={t.itemsEarly}') < at('title={t.itemsCore}') && at('title={t.itemsCore}') < at('<View ref={late}><LateGame hero={hero} />') && at('<View ref={late}>') < at('<View ref={lift}>'));
  assert.match(f, /if \(!plan\) return <>.*<LateGame hero=\{hero\} \/>/); assert.match(f, /rows=\{plan\.mid\}/); assert.doesNotMatch(f, /plan\.late|plan\.main/);
  assert.match(read('src/hero/Teach.tsx'), /tab === 2 \? <><LateGame hero=\{hero\} \/>/);
  const b = read('src/hero/Bought.tsx'); assert.equal(b.match(/testID="late-none"/g)?.length, 2); assert.match(b, /few\(MIN\.proGames\) : t\.ro\.noneWhy\(/); assert.match(b, /w\.noLate\(/);
});
test('it has the name the owner gave it, and the words say the minute, the minimum and SIN DATO', () => {
  for (const l of LANGS) { assert.equal(strings[l].itemsLate, 'Late game'); assert.equal(strings[l].cr.phase.late, 'Late game'); const w = strings[l].ls.items; assert.match(w.late('27', '1.000', 20, '5 %'), /1\.000.*27.*20.*5 %/s); assert.match(w.noLate('27', 20), /27.*20/); assert.match(w.main('X', '30 %', false, '20 %', '1.000', '27'), /27.*Late game/s); }
  assert.match(strings.es.ls.items.thin('27', 20, 'X (12)'), /^SIN DATO.*27.*20.*X \(12\)/); assert.match(strings.es.cr.lateNone('Axe', '27', 20), /^SIN DATO/);
});
test('a guide started from the data brings the late items of its hero and position, and no item is in two boxes', () => {
  let some = 0; for (const h of facts.heroes) for (const r of rolesIn(live, h.id, 'ranked')) {
    const d = dataBuild(live, h, facts.items, r.pos), p = itemPlan(viewOf(live, h.id, 'ranked', r.pos), facts.items); if (!d || !p || d.side !== 'ranked') continue; const where = `${h.name} ${r.pos}`, late = d.build.items.late;
    assert.equal(late.length, Math.min(6, p.tail.length), where); assert.deepEqual([...late].sort(), often(p.tail).slice(0, 6).map((e) => e.k).sort(), where); if (late.length) some++;
    for (const k of d.build.items.core) assert.ok(!late.includes(k), `${where} ${k} twice`); assert.deepEqual(d.build.items.core, coreOf(p).map((e) => e.k).slice(0, MAX_ITEMS), where);
  }
  assert.ok(some > 0); assert.deepEqual(emptyBuild().items.late, []);
});

test('the late game tells the plan from what is only for some games, each one with its when, and warns about its wins on top', () => {
  const f = read('src/hero/Bought.tsx'), at = (x: string) => { const i = f.indexOf(x); assert.ok(i > 0, x); return i; }; assert.ok(at('testID="late-bias"') < at('testID="late-plan"') && at('testID="late-plan"') < at('testID="late-some"')); assert.equal(f.split('tell={tell}').length, 3);
  let plan = 0, some = 0, up = 0; for (const h of facts.heroes) for (const side of ['ranked', 'pro'] as const) for (const r of rolesIn(live, h.id, side)) {
    const p = itemPlan(viewOf(live, h.id, side, r.pos), facts.items); if (!p) continue;
    for (const e of p.tail) { const where = `${h.name} ${side} ${r.pos} ${e.k}`; assert.equal(e.plan, Math.round(100 * e.share) >= Math.round(100 * coreShare(r.pos)), where); if (e.plan) plan++; else some++; if (e.up) { up++; assert.ok(facts.items[e.k].of.includes(e.up) && [...p.early, ...p.core].some((x) => x.k === e.up && x.at <= LATE), where); }
      // Whatever happens there is something to say: what it makes better, what it answers or what it does.
      assert.ok(e.up || Object.values(facts.purposes).some((l) => l.includes(e.k)) || notes.about?.[e.k] || variantsOf(live, h.id, side, r.pos)?.items.l.some((x) => x.id === e.k), where); }
  }
  assert.ok(plan > 100 && some > 300 && up > 50);
  assert.equal(brief('Activa: Furia Impura. Aumenta el porcentaje de Robo de Vida un 175 % durante 6,0 s. Pasiva: Robo de Vida. Cura al atacante un porcentaje del daño físico infligido, y mucho más que eso para que ya no quepa.'), 'Activa: Furia Impura. Aumenta el porcentaje de Robo de Vida un 175 % durante 6,0 s.', 'the name of a skill never stays alone at the end');
  assert.equal(brief('+30 de agilidad, +30% de evasión'), '+30 de agilidad, +30% de evasión.');
  for (const l of LANGS) { const x = lateText[l].biasText('Sven', '53 %', 'X', '75 %'); assert.ok(['Sven', '53 %', 'X', '75 %'].every((y) => x.includes(y)), x); }
});
