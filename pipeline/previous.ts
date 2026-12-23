/**
 * Builds src/data/previous.json: every pro match of the patch before the current one.
 * It is a separate file on purpose. The app shows it only where the current patch has too few games, always with its own label.
 * The daily job builds it by itself when a new patch takes over (pipeline/update.ts).
 */
import { MIN } from '../src/config';
import { STATS as STATS_ID } from '../src/creators';
import type { Changes, OldHero, Previous, StaticData } from '../src/types';
import { pros, SAME_SKILL } from './aggregate';
import type { Pro } from './fetch';
import { every, fromPro, prune } from './variants';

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
  const lost = (h: StaticData['heroes'][number]) => new Set(h.tal.flatMap((t, i) => (chg.heroes[h.id].tal[10 + 5 * i] === 'r' ? t.map((x) => x.id) : []))), vary = every(fromPro(o.pro, o.facts), o.facts, o.ids, lost);
  for (const h of o.facts.heroes) {
    const d = heroes[h.id], games = o.pro.players.filter((p) => p.h === h.id);
    if (!games.length) continue;
    const c = chg.heroes[h.id], dead = lost(h);
    const gone = Object.keys(o.gone).map((k) => [k, games.filter((p) => p.buy?.split(',').some((x) => x.split(':')[0] === k)).length] as [string, number]).filter(([, n]) => n >= MIN.item && n / games.length >= 0.15);
    const seen = [0, 1, 2].map((ph) => d.sight!.spots.filter((s) => s[0] === ph));
    out[h.id] = {
      n: games.length, chg: c, pos: d.pos, items: d.items, skills: d.skills?.filter((b) => b.n >= MIN.build),
      tal: Object.fromEntries(Object.entries(d.tal ?? {}).filter(([id]) => !dead.has(Number(id)))),
      lane: Object.fromEntries(Object.entries(big(d.lane, MIN.lane)).map(([p, l]) => [p, { ...l, vs: Object.fromEntries(Object.entries(l.vs).filter(([, v]) => v[0] >= MIN.laneVs)) }])),
      farm: big(d.farm, MIN.farm), obj: d.obj, dmg: d.dmg,
      sight: { ...d.sight!, spots: seen.flatMap((s) => s.slice(0, SPOTS)), all: seen.map((s) => s.reduce((a, x) => a + x[3], 0)) },
      ...(gone.length ? { gone } : {}), ...(vary[h.id] ? { var: vary[h.id] } : {}),
    };
  }
  const t = o.pro.matches.map((m) => m.t).sort((a, b) => a - b);
  return { schema: 1, patch: o.patch, fills: o.fills, source: { matches: o.pro.matches.length, from: t[0], to: t[t.length - 1] }, heroes: out, changed: chg.items, gone: o.gone };
}

/** Valve changed something again inside the same patch: the old games stay, what no longer exists goes. */
export function refit(prev: Previous, facts: StaticData, notes: Notes, ids: Record<string, string>, gone: Previous['gone']): Previous {
  const chg = changes(facts, notes, ids, prev.fills), heroes: Previous['heroes'] = {};
  for (const h of facts.heroes) {
    const d = prev.heroes[h.id]; if (!d) continue;
    const c = chg.heroes[h.id], alive = new Set(h.tal.flatMap((t, i) => (c.tal[10 + 5 * i] === 'r' ? [] : t.map((x) => x.id)))), legal = new Set([0, STATS_ID, ...h.ab.map((a) => a.id), ...h.tal.flat().map((t) => t.id)]);
    heroes[h.id] = {
      ...d, chg: c, skills: d.skills?.filter((b) => b.order.every((o) => legal.has(o[1]))), tal: Object.fromEntries(Object.entries(d.tal ?? {}).filter(([id]) => alive.has(Number(id)))),
      ...(d.items ? { items: { ...d.items, list: d.items.list.filter((e) => facts.items[e[0]]) } } : {}),
      ...(d.var ? { var: prune(d.var, h, facts, new Set(h.tal.flatMap((t, i) => (c.tal[10 + 5 * i] === 'r' ? t.map((x) => x.id) : [])))) } : {}),
    };
  }
  return { ...prev, heroes, changed: chg.items, gone };
}
