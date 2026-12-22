/**
 * Builds src/data/previous.json: every pro match of the patch before the current one.
 * It is a separate file on purpose. The app shows it only where the current patch has too few games, always with its own label.
 * Run it once per patch: npm run previous
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MIN } from '../src/config';
import type { Changes, OldHero, Previous, StaticData } from '../src/types';
import { pros, SAME_SKILL } from './aggregate';
import { fetchPro, type Pro } from './fetch';
import { path, readJson, writeJson } from './files';
import { calls } from './opendota';
import { checkPrevious } from './validate';

const SPOTS = 60;
/** Lines of Valve's notes about a hero's own numbers. */
const STATS = /\b(base|gain|damage (at|spread)|attack|movement|armor|strength|agility|intelligence|universal|vision|turn rate)\b/i;
type Notes = Record<string, { heroes: Record<string, Record<string, string[]>>; items: Record<string, string[]> }>;

/** Reads Valve's patch notes from `fills` on. */
export function changes(facts: StaticData, notes: Notes, ids: Record<string, string>, fills: string) {
  const mark = fills.replace('.', '_'), since = Object.keys(notes).filter((k) => k.startsWith(mark)).map((k) => notes[k]);
  if (!since.length) throw new Error(`No patch notes for ${fills}`);
  const heroes: Record<number, Changes> = {};
  for (const h of facts.heroes) {
    const out: Changes = { ab: [], tal: {} };
    for (const n of since) for (const [k, lines] of Object.entries(n.heroes[h.key] ?? {})) {
      if (k === 'talents') {
        for (const line of lines) {
          const level = /Level (\d+) Talent/.exec(line)?.[1];
          if (level) out.tal[level] = /replaced/i.test(line) || out.tal[level] === 'r' ? 'r' : 'c';
        }
      } else if (k === 'general') { if (lines.some((x) => STATS.test(x))) out.base = true; else out.other = true; }
      else {
        const code = k.replace(/_info$/, ''), slot = h.ab.find((a) => ids[a.id] === (SAME_SKILL[code] ?? code));
        if (!slot) out.other = true; else if (!out.ab.includes(slot.key)) out.ab.push(slot.key);
      }
    }
    out.ab.sort((a, b) => 'QWER'.indexOf(a) - 'QWER'.indexOf(b));
    heroes[h.id] = out;
  }
  const touched = new Set(since.flatMap((n) => Object.keys(n.items)));
  return { heroes, items: Object.keys(facts.items).filter((k) => touched.has(k)) };
}

export function build(o: { pro: Pro; facts: StaticData; ids: Record<string, string>; notes: Notes; gone: Previous['gone']; patch: string; fills: string }): Previous {
  const { heroes } = pros(o.pro, o.facts, o.ids, true), chg = changes(o.facts, o.notes, o.ids, o.fills), out: Record<string, OldHero> = {};
  const big = <T extends { n: number }>(r: Record<string, T> | undefined, min: number) => Object.fromEntries(Object.entries(r ?? {}).filter(([, x]) => x.n >= min));
  for (const h of o.facts.heroes) {
    const d = heroes[h.id], games = o.pro.players.filter((p) => p.h === h.id);
    if (!games.length) continue;
    const c = chg.heroes[h.id], dead = new Set(h.tal.flatMap((t, i) => (c.tal[10 + 5 * i] === 'r' ? t.map((x) => x.id) : [])));
    const gone = Object.keys(o.gone).map((k) => [k, games.filter((p) => p.buy?.split(',').some((x) => x.split(':')[0] === k)).length] as [string, number]).filter(([, n]) => n >= MIN.item && n / games.length >= 0.15);
    const seen = [0, 1, 2].map((ph) => d.sight!.spots.filter((s) => s[0] === ph));
    out[h.id] = {
      n: games.length, chg: c, pos: d.pos, items: d.items, skills: d.skills?.filter((b) => b.n >= MIN.build),
      tal: Object.fromEntries(Object.entries(d.tal ?? {}).filter(([id]) => !dead.has(Number(id)))),
      lane: Object.fromEntries(Object.entries(big(d.lane, MIN.lane)).map(([p, l]) => [p, { ...l, vs: Object.fromEntries(Object.entries(l.vs).filter(([, v]) => v[0] >= MIN.laneVs)) }])),
      farm: big(d.farm, MIN.farm), obj: d.obj, dmg: d.dmg,
      sight: { ...d.sight!, spots: seen.flatMap((s) => s.slice(0, SPOTS)), all: seen.map((s) => s.reduce((a, x) => a + x[3], 0)) },
      ...(gone.length ? { gone } : {}),
    };
  }
  const t = o.pro.matches.map((m) => m.t).sort((a, b) => a - b);
  return { schema: 1, patch: o.patch, fills: o.fills, source: { matches: o.pro.matches.length, from: t[0], to: t[t.length - 1] }, heroes: out, changed: chg.items, gone: o.gone };
}

async function main() {
  const dc = (f: string) => readJson(`node_modules/dotaconstants/build/${f}.json`), facts: StaticData = readJson('src/data/static.json');
  const list: { name: string }[] = dc('patch'), fills = readJson('src/data/snapshot.json').patch.id, patch = list[list.findIndex((p) => p.name === fills) - 1].name;
  const dir = path('cache/prev'), file = (i: number) => `${dir}/${patch}-${i}.json`;
  mkdirSync(dir, { recursive: true });
  const pro = await fetchPro(patch, { get: (i) => (existsSync(file(i)) ? JSON.parse(readFileSync(file(i), 'utf8')) : null), set: (i, p) => writeFileSync(file(i), JSON.stringify(p)) });
  const next = build({ pro, facts, ids: dc('ability_ids'), notes: dc('patchnotes'), gone: readJson('pipeline/valve-base.json').gone, patch, fills });
  const problems = checkPrevious(next, facts);
  if (problems.length) throw new Error(`${problems.length} problems:\n${problems.slice(0, 40).join('\n')}`);
  writeJson('src/data/previous.json', next);
  console.log(`Patch ${patch}: ${next.source.matches} pro matches for the gaps in ${fills}, ${calls} requests.`);
}
if (process.argv[1]?.endsWith('previous.ts')) main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
