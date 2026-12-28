import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readJson } from '../pipeline/files';
import { FOES, ITEMS, LEFT_OUT, LINES, MINE, OWN, type Say, type Threat, type Way } from '../src/tips/base';
import { KINDS, TIPS } from '../src/tips/set';
import { APART, closed, COST, FIRST, fresh, GAMES, HEAVY, MISSING, QUICK, step, toBuy, type Run, type Scene, type Tip } from '../src/tips/tips';
import { variantsOf } from '../src/pick';
import type { Ability, Hero, Snapshot, StaticData } from '../src/types';

const stat: StaticData = readJson('src/data/static.json'), notes = readJson('src/data/notes.json');
const hero = (k: string) => stat.heroes.find((h) => h.key === k)!, skill = (h: Hero, c: string) => h.ab.find((a) => a.code === c);
interface Taught { d: { es: string; en: string }; x?: [string, string, string][] }
const taught = (h: Hero, code: string) => notes.teach.h[h.id].s[code] as Taught;
/** Every number of Valve's own text of a skill, in both languages, with its list of values. */
const facts = (h: Hero, a: Ability): Set<string> => { const x = taught(h, a.code), all = [x.d.es, x.d.en, ...(x.x ?? []).flatMap((y) => y.slice(1)), ...[a.cd].flat().map(String), ...(a.rng ?? []).map(String), ...(a.ctl?.s ?? []).map(String)].join(' '); return new Set([...all.replace(/(\d),(\d)/g, '$1.$2').matchAll(/\d+(?:\.\d+)?/g)].map((m) => String(Number(m[0])))); };
const numbers = (x: string) => [...x.replace(/\{\w+\}/g, '').replace(/4\.º|4th/g, '4').matchAll(/\d+(?:\.\d+)?/g)].map((m) => String(Number(m[0]))), says = (t: Threat): Say[] => [t.play, t.why, ...(t.left ? [t.left] : []), ...(t.through ? [t.through] : []), ...(Array.isArray(t.cut) ? [t.cut] : []), ...Object.values(t.by ?? {}).filter((x): x is Say => Array.isArray(x))];
const all = FOES.flatMap((f) => f.list.map((t) => ({ f, t, h: hero(f.k), a: skill(hero(f.k), t.s)! })));

test('the 20 rivals are the 18 with control that 7k+ and pro matches show most, Doom and Naga Siren', () => {
  assert.deepEqual(FOES.map((f) => f.k).sort(), ['bex', 'batrider', 'beastmaster', 'dazzle', 'doom_bringer', 'earthshaker', 'grimstroke', 'magnataur', 'monkey_king', 'naga_siren', 'nyx_assassin', 'primal_beast', 'pudge', 'ringmaster', 'rubick', 'sand_king', 'sven', 'tiny', 'void_spirit', 'windrunner'].sort());
  for (const { f, t, h, a } of all) { assert.ok(h, f.k); assert.ok(a, `${t.s} is one of the four skills of ${f.k}`); assert.ok(t.w >= 1 && t.w <= 10); }
  assert.equal(new Set(all.map((x) => x.t.s)).size, all.length, 'each skill once');
});
test('every number of every tip is in Valve\'s text of that skill', () => {
  for (const { t, h, a } of all) { const f = facts(h, a); for (const s of says(t)) for (const x of s) for (const n of numbers(x)) assert.ok(f.has(n), `${t.s}: ${n} isn't in Valve's text ("${x}")`); }
  // The warnings of the map speak of several skills of the same hero.
  for (const f of FOES) { const h = hero(f.k), known = new Set(h.ab.flatMap((a) => [...facts(h, a)])); for (const x of [...(f.gone ?? []), ...(f.goneWhy ?? [])]) { for (const n of numbers(x)) assert.ok(known.has(n), `${f.k}: ${n} ("${x}")`); } }
});
test('both languages say the same numbers and the same names', () => {
  const same = (x: Say, of: string) => { assert.ok(x[0] && x[1], of); assert.deepEqual(numbers(x[0]).sort(), numbers(x[1]).sort(), `${of}: ${x.join(' / ')}`); const names = (y: string) => [...new Set(y.match(/\{\w+\}/g) ?? [])].sort(); assert.deepEqual(names(x[0]), names(x[1]), `${of}: ${x.join(' / ')}`); };
  for (const { t } of all) for (const s of says(t)) same(s, t.s); for (const f of FOES) if (f.gone) { same(f.gone, f.k); same(f.goneWhy!, f.k); }
  for (const [k, x] of [...Object.entries(LINES), ...Object.entries(OWN)]) { same(x.line, k); same(x.why, k); }
});
test('a skill of the same rival named in a line is really theirs', () => {
  const mine = (h: Hero) => h.ab.map((a) => a.en), names = stat.heroes.flatMap(mine).filter((n) => n.length > 4 && n !== 'Grow');
  for (const { t, h } of all) for (const s of says(t)) for (const x of s) for (const n of names) if (new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(x)) assert.ok(mine(h).includes(n) || n === 'Blink', `${t.s} names ${n}: "${x}"`);
});
test('what is said to answer a skill answers it, by Valve\'s own words', () => {
  const free = ['silence', 'root', 'disarm'];
  for (const { t, a, h } of all) for (const way of Object.keys(t.by ?? {}) as Way[]) {
    const of = `${t.s} and ${way}`; if (way !== 'see' && way !== 'strip' && way !== 'hits' && way !== 'barrier' && t.by![way] === true) assert.ok(t.left, `${of}: says how it ends`);
    if (way === 'dispel') { assert.equal(a.dis, 'y', of); assert.ok(!a.ctl || free.includes(a.ctl.e) || a.ctl.s.at(-1)! < 1, `${of}: nobody uses an item while they can't act`); }
    if (way === 'bkb') assert.equal(a.bkb, false, of); if (way === 'block' || way === 'back') assert.equal(a.aim, true, of);
    if (way === 'barrier') assert.equal(a.dt, 'Magical', of); if (way === 'see') assert.equal(a.inv, true, of); if (way === 'hits') assert.equal(a.eva, true, of); if (way === 'strip') { assert.equal(a.dis, 'y', of); assert.ok(a.eva || /aliad/.test(taught(h, a.code).d.es), `${of}: it is something good of theirs`); }
  }
  for (const { t, a, h } of all) { if (t.through) assert.equal(a.bkb, true, `${t.s} goes through debuff immunity`); if (t.cut) assert.ok(/^Canalizada/.test(taught(h, a.code).d.es) || t.s === 'sandking_epicenter', `${t.s} is channeled`); for (const s of [t.play, t.why]) if (/atraviesa BKB|también con BKB/.test(s[0])) assert.equal(a.bkb, true, t.s); }
  assert.match(taught(hero('sand_king'), 'sandking_epicenter').d.es, /punto de lanzamiento de 2 s/);
});
test('the items are what the lines say of them', () => {
  const p = stat.purposes, about = (k: string) => `${notes.about[k].es} ${notes.gear[k]?.r?.es ?? ''}`; for (const k of Object.values(ITEMS).flat()) assert.ok(stat.items[k], k);
  for (const k of ITEMS.dispel) assert.match(about(k), /disip/i, k); assert.deepEqual(ITEMS.bkb, p.immune); for (const k of [...ITEMS.block, ...ITEMS.back]) assert.ok(p.reflect.includes(k), k); for (const k of ITEMS.see) assert.ok(p.sight.includes(k), k); for (const k of ITEMS.strip) assert.ok(p.purge.includes(k), k); for (const k of ITEMS.hits) assert.ok(p.pierce.includes(k), k);
  assert.match(about('sphere'), /una vez cada 14/); assert.match(about('lotus_orb'), /durante 5 s.*de vuelta a su lanzador.*recibirá el daño/s); assert.match(about('force_staff'), /600 unidades en la dirección en la que está mirando/); assert.match(about('ghost'), /4,0 s.*inmune al daño físico/); assert.match(notes.gear.ethereal_blade.r.es, /4,0 s/);
  assert.match(about('heavens_halberd'), /no? ?ataque|ataque durante 3,0 s/); assert.match(about('crimson_guard'), /Durante 7 s.*bloquear daño/); assert.match(about('pipe'), /425 de daño. Dura 8,0 s/); for (const k of ['dust', 'ward_sentry']) assert.match(about(k), /radio de 1050/);
  // Plain hits: what a ghost, a disarm or a guard is for.
  for (const { t, a, h } of all) if (t.by?.ghost || t.by?.disarm || t.by?.guard) assert.ok(a.dt === 'Physical' || /ataque|obteniendo daño adicional/.test(taught(h, a.code).d.es + JSON.stringify(taught(h, a.code).x)), t.s);
});
test('the player\'s own skills do what the lines say of them', () => {
  const find = (c: string) => { const h = stat.heroes.find((x) => skill(x, c)); assert.ok(h, c); return { h: h!, a: skill(h!, c)!, es: taught(h!, c).d.es }; };
  for (const [c, how] of Object.entries(MINE)) { const { a, es } = find(c); assert.notEqual(a.t, 'passive', c); if (how === 'free') assert.match(es, /disip|purgar la mayoría de efectos negativos|Elimina (cualquier )?efectos? negativos?/i, c); if (how === 'shield') assert.match(es, /inmun\w+ a (los )?efectos negativos/, c); if (how === 'stop') assert.match(es, /bloquea y refleja/, c); if (how === 'fade') assert.match(es, /inmune al daño/, c); }
  for (const c of LEFT_OUT) { find(c); assert.ok(!(c in MINE)); }
});
test('the lines fit in one line and use the words of the guide', () => {
  for (const { t, h } of all) for (const s of says(t).filter((x) => x !== t.why && x !== t.left)) for (const x of s) { const long = x.replace('{F}', h.name).replace('{S}', skill(h, t.s)!.en); assert.ok(long.length <= 84, `${long.length}: ${long}`); }
  const es = [...all.flatMap((x) => says(x.t)), ...FOES.flatMap((f) => (f.gone ? [f.gone, f.goneWhy!] : [])), ...[...Object.values(LINES), ...Object.values(OWN)].flatMap((x) => [x.line, x.why])].map((x) => x[0]);
  for (const x of es) { assert.doesNotMatch(x, /\b(carry|creeps?|wards?|tier|stun|slow|dispelear|MMR)\b|—|–|!/i, x); assert.doesNotMatch(x, /\s{2}|\s[,.:]/, x); }
});

const goods = stat.items, find = (...k: string[]) => k.map(hero), scene = (me: string, pos: number, foes: string[], x: Partial<Scene> = {}): Scene => ({ me: hero(me), pos, foes: find(...foes), items: [], taps: [], goods, ...x });
/** A whole match second by second. `buys`: item and second. */
const play = (s: Scene, to: number, buys: [string, number][] = [], at?: (t: number, r: Run) => Run | void) => { let r = fresh(); const out: (Tip & { at: number })[] = []; for (let t = -60; t < to; t++) { const was = r.last; r = step(r, { ...s, items: buys.filter(([, m]) => m <= t).map(([k]) => k) }, t); if (r.last !== was && r.now) out.push(r.now); r = at?.(t, r) ?? r; } return out; };
const HARD = ['doom_bringer', 'naga_siren', 'pudge', 'magnataur', 'nyx_assassin'];
test('unless more is asked for, only what matters comes out: a deadly skill or the item that answers it, a few times in a whole match', () => {
  const w = (c?: string) => all.find((x) => x.t.s === c)!.t.w; let most = 0, n = 0, tot = 0; assert.deepEqual(KINDS.filter((k) => !TIPS.off.includes(k)), ['item', 'power']);
  for (const me of stat.heroes) for (const [i, pos] of [[0, 1], [1, 4]] as const) { const them = FOES.filter((f) => f.k !== me.key).map((f) => f.k), foes = [0, 1, 2, 3, 4].map((k) => them[(me.id + i * 3 + k * 4) % them.length]); if (new Set(foes).size < 5) continue; const l = play(scene(me.key, pos, foes, { off: TIPS.off }), 2700, [['black_king_bar', 1300], ['boots', 200]]); n++; tot += l.length; most = Math.max(most, l.length); for (const x of l) { assert.ok(['item', 'power'].includes(x.kind)); assert.ok(w(x.skill) >= HEAVY, `${me.key} ${x.id}`); } assert.ok(l.filter((x) => x.at < 300).length <= 1); assert.ok(l.filter((x) => x.kind === 'item').length <= 1, 'one line for one purchase'); }
  // Five dangerous rivals in every match is the worst case there is.
  assert.ok(n > 200 && most <= 6 && tot / n < 5, `${most} at most, ${(tot / n).toFixed(1)} in the middle`); assert.deepEqual(play(scene('juggernaut', 1, ['axe', 'lina', 'viper', 'tidehunter', 'lich'], { off: TIPS.off }), 2700, [['black_king_bar', 1300]]), []);
});
test('one tip at the start, and never two within three minutes unless it answers something the player has just done', () => {
  for (const me of ['antimage', 'storm_spirit', 'crystal_maiden', 'pudge', 'luna'].filter((x) => !HARD.includes(x))) for (const pos of [1, 2, 3, 4, 5]) {
    const l = play(scene(me, pos, HARD), 3000, [['manta', 1100], ['black_king_bar', 1105], ['sphere', 1110]]), first = l.filter((x) => x.at < 300); assert.ok(first.length && first.length <= FIRST, `${me}: ${first.length}`); assert.equal(new Set(first.map((x) => x.foe)).size, first.length);
    for (let i = 1; i < l.length; i++) assert.ok(l[i].at - l[i - 1].at >= (['item', 'time'].includes(l[i].kind) ? QUICK : APART), `${me} ${l[i].id}`); assert.deepEqual([FIRST, QUICK, APART], [1, 30, 180]); assert.equal(new Set(l.map((x) => x.id)).size, l.length, 'each one once'); assert.ok(l.every((x) => !/[{}]/.test(x.line.join() + x.why.join())), 'nothing left to fill');
  }
});
test('an item that has just arrived says what it is for against these rivals, and nothing if it answers nothing', () => {
  const said = (foes: string[], k: string, me = 'juggernaut') => play(scene(me, 1, foes), 1500, [[k, 1200]]).filter((x) => x.kind === 'item'), calm = ['axe', 'lina', 'viper', 'tidehunter', 'lich'];
  assert.deepEqual(said(['naga_siren', ...calm.slice(1)], 'manta').map((x) => x.line[0]), ['Guarda Manta Style para quitarte Ensnare de Naga Siren']);
  assert.deepEqual(said(['doom_bringer', ...calm.slice(1)], 'sphere').map((x) => x.line[0]), ["No pelees sin Linken's Sphere lista: Doom te quita los poderes"]);
  assert.match(said(['doom_bringer', ...calm.slice(1)], 'black_king_bar')[0].line[0], /Tu BKB no frena la ulti de Doom/); for (const k of ['manta', 'sphere', 'black_king_bar', 'boots']) assert.deepEqual(said(calm, k), [], k); assert.deepEqual(said(HARD, 'boots'), []);
  // Reverse Polarity was already said to go through a BKB: buying one doesn't say it again.
  const m = play(scene('juggernaut', 1, ['magnataur', ...calm.slice(1)]), 1500, [['black_king_bar', 1200]]); assert.ok(m.some((x) => /atraviesa BKB/.test(x.line[0]))); assert.ok(!m.some((x) => /no frena/.test(x.line[0])));
  // What was already there at the first look isn't new.
  assert.deepEqual(play(scene('juggernaut', 1, HARD), 900, [['manta', -90]]).filter((x) => x.kind === 'item'), []);
});
test('a rival missing from the map is said only when the map is being read, once each time, and not again soon', () => {
  const foes = ['pudge', 'lina', 'viper', 'tidehunter', 'lich'], id = hero('pudge').id, s = scene('juggernaut', 1, foes), run = (gone: (t: number) => Scene['gone'], off: Scene['off'] = []) => { let r = fresh(); const out: number[] = []; for (let t = 0; t < 900; t++) { const was = r.last; r = step(r, { ...s, gone: gone(t), off }, t); if (r.last !== was && r.now?.kind === 'map') out.push(r.now.at); } return out; };
  assert.deepEqual(run(() => undefined), [], 'the map can\'t be read'); assert.deepEqual(run(() => []), [], 'everybody is on the map');
  const away = (from: number, to: number) => (t: number) => (t >= from && t < to ? [{ id, secs: t - from }] : []); assert.deepEqual(run(away(300, 420)), [300 + MISSING]); assert.deepEqual(run(away(300, 305)), []); assert.deepEqual(run(away(300, 420), ['map']), [], 'off');
  assert.deepEqual(run((t) => away(300, 340)(t).concat(away(350, 380)(t), away(600, 640)(t))), [312, 600 + QUICK], 'the line of the new stage came out at 10:00: 30 seconds after it');
  assert.deepEqual(run((t) => (t > 300 ? [{ id: hero('lina').id, secs: t - 300 }] : [])), [], 'nobody we have written about');
});
test('a rival who is missing waits for the 30 seconds after another line, and is still said if they have not come back', () => {
  const id = hero('magnataur').id, s = scene('juggernaut', 1, HARD), run = (back: number) => { let r = fresh(); const out: (Tip & { at: number })[] = []; for (let t = 0; t < 400; t++) { const was = r.last; r = step(r, { ...s, items: t >= 300 ? ['manta'] : [], gone: t >= 292 && t < back ? [{ id, secs: t - 292 }] : [] }, t); if (r.last !== was && r.now) out.push(r.now); } return out; };
  const l = run(400), i = l.findIndex((x) => x.kind === 'item'), m = l.findIndex((x) => x.kind === 'map'); assert.ok(i >= 0 && m > i, l.map((x) => `${x.at} ${x.id}`).join()); for (let k = 1; k < l.length; k++) assert.ok(l[k].at - l[k - 1].at >= QUICK, `${l[k].at}`); assert.equal(l[m].at, l[i].at + QUICK); assert.equal(run(320).filter((x) => x.kind === 'map').length, 0, 'back before it could be said');
});
test('who is back on the map is never said to be missing: neither waiting its turn nor already on the screen', () => {
  const id = hero('pudge').id, s = scene('juggernaut', 1, ['pudge', 'lina', 'viper', 'tidehunter', 'lich']), looked = (t: number) => t % 4 < 2;
  // The map is looked at every 4 seconds: between one look and the next nothing about it is known, and nothing new is said.
  const run = (from: number, to: number) => { let r = fresh(); const out: { at: number; gone: number }[] = []; for (let t = 0; t < 900; t++) { const was = r.last, had = r.now?.kind === 'map', gone = looked(t) ? (t >= from && t < to ? [{ id, secs: t - from }] : []) : undefined; r = step(r, { ...s, gone }, t); if (r.last !== was && r.now?.kind === 'map') { assert.ok(gone?.some((g) => g.id === id), `said at ${t} without a look that shows it`); out.push({ at: t, gone: 0 }); } if (gone && !gone.length) assert.notEqual(r.now?.kind, 'map', `still on the screen at ${t}`); if (had && r.now?.kind !== 'map' && out.length) out[out.length - 1].gone ||= t; } return out; };
  const [x, more] = run(300, 317); assert.ok(x.at >= 312 && x.at <= 316, String(x.at)); assert.ok(x.gone >= 317 && x.gone <= 322, `put away at ${x.gone}`); assert.equal(more, undefined);
  // It was waiting its turn behind another line when they came back.
  let r = fresh(); for (let t = 0; t < 500; t++) r = step(r, s, t); r = { ...r, last: 500, wait: [{ ...missingTip(), p: 90, until: 510 }] }; r = step(r, { ...s, gone: [] }, 501); assert.deepEqual(r.wait.filter((y) => y.kind === 'map'), []); for (let t = 502; t < 540; t++) { r = step(r, { ...s, gone: [] }, t); assert.notEqual(r.now?.kind, 'map'); }
  function missingTip(): Tip { let q = fresh(); for (let t = 0; t < 400; t++) { q = step(q, { ...s, gone: t >= 300 ? [{ id, secs: t - 300 }] : [] }, t); if (q.now?.kind === 'map') { const { at: _, ...tip } = q.now; return tip; } } throw new Error('never said'); }
});
test('what the player marks is said once, with the second it can be back', () => {
  const h = hero('magnataur'); let r = fresh(); const s = scene('juggernaut', 1, HARD), out: Tip[] = []; for (let t = 0; t < 900; t++) { const was = r.last; r = step(r, { ...s, taps: t >= 700 ? [{ id: h.id, k: 'ult', at: 700 }] : [] }, t); if (r.last !== was && r.now?.kind === 'time') out.push(r.now); } assert.equal(out.length, 1); assert.match(out[0].line[0], /^Magnus gastó Reverse Polarity: pelea antes de 1\d:\d\d$/);
});
test('a kind that is off says nothing, a closed tip goes away, and a pause brings nothing new', () => {
  const all = KINDS.map((k) => play(scene('juggernaut', 1, HARD, { off: KINDS.filter((x) => x !== k) }), 2400, [['manta', 1100]])); all.forEach((l, i) => assert.ok(l.every((x) => x.kind === KINDS[i]), KINDS[i])); assert.deepEqual(play(scene('juggernaut', 1, HARD, { off: [...KINDS] }), 2400, [['manta', 1100]]), []);
  let r = step(fresh(), scene('juggernaut', 1, HARD), 0); assert.ok(r.now); r = closed(r); assert.equal(r.now, null); r = step(r, scene('juggernaut', 1, HARD), 5); assert.equal(r.now, null);
  let p = step(fresh(), scene('juggernaut', 1, HARD), 100); const one = p.now!.id; for (let i = 0; i < 500; i++) p = step(p, scene('juggernaut', 1, HARD), 100); assert.equal(p.now!.id, one);
  // The clock is put back: what is on the screen doesn't stay for minutes.
  assert.equal(step(p, scene('juggernaut', 1, HARD), 40).now, null);
});
test('a purchase is only said with 30 games or more of this hero against that rival, and with its count', () => {
  const snap: Snapshot = readJson('src/data/snapshot.json'); let n = 0;
  for (const h of stat.heroes) for (const pos of [1, 2, 3]) { const data = variantsOf(snap, h.id, 'ranked', pos); if (!data) continue; for (const f of FOES) { if (f.k === h.key) continue; const s = scene(h.key, pos, [f.k], { data }); for (const t of [600, 1200, 1800]) { const x = toBuy(s, t); if (!x) continue; n++; const m = /(\d+) de (\d+) partidas/.exec(x.why[0])!; assert.ok(Number(m[2]) >= GAMES, x.why[0]); assert.ok(goods[x.item!], x.item); assert.ok(goods[x.item!].c >= COST); assert.match(x.line[0], new RegExp(`${Math.round((100 * Number(m[1])) / Number(m[2]))} %`)); } } }
  assert.ok(n > 50, String(n)); assert.equal(toBuy(scene('juggernaut', 1, HARD), 1200), null, 'without data, nothing');
});
test('no tip says what the screen doesn\'t show', () => {
  // Nobody can see a rival's gold, items on the way, the cooldown of what wasn't marked, or where somebody who isn't on the map is.
  const every = [...all.flatMap((x) => says(x.t)), ...FOES.flatMap((f) => (f.gone ? [f.gone, f.goneWhy!] : [])), ...[...Object.values(LINES), ...Object.values(OWN)].flatMap((x) => [x.line, x.why])];
  for (const [es, en] of every) { assert.doesNotMatch(es, /está en (el|la) |va hacia|viene (hacia|por)|tiene listo|ya tiene|su oro|en recarga/i, es); assert.doesNotMatch(en, /is (at|in) the (jungle|river|lane)|is coming|has .* ready|their gold|on cooldown/i, en); }
  for (const f of FOES) if (f.gone) { assert.match(f.gone[0], /no (aparece|se ve)|falta/i, f.gone[0]); assert.match(f.gone[1], /not (on|showing)|missing|isn't/i, f.gone[1]); }
});
