/** What players of 7k or more and pros do next when they are doing badly and when they are doing well (src/tips/form.ts), from the same matches as the guide. Run after the data is made: npm run form */
import { pathToFileURL } from 'node:url';
import { MARKS, named, points, STOPS, LEAST, type Form, type FormData, type Next } from '../src/tips/form';
import type { Snapshot, StaticData } from '../src/types';
import { readJson, writeJson } from './files';
import { fair, players, whole, type Parsed } from './parsed';
import { pile } from './pile';

export const FORM = 'src/data/form.json';
/** Gold from which a purchase is one to save for, and how many of each list are kept. */
const COST = 2000, KEEP = 5;
/** How clear a difference has to be to say that they buy it more: points of a hundred, and in units of chance. */
export const MORE = 0.08, CLEAR = 3;
const round = (v: number) => Math.round(100 * v) / 100;
export function formData(list: Parsed[], facts: StaticData, patch: string): FormData | null {
  const items = facts.items, inside = (k: string, into: string): boolean => (items[into]?.of ?? []).some((x) => x === k || inside(k, x)), big = (k: string) => (items[k]?.c ?? 0) >= COST && !!items[k].of.length;
  const all = list.filter((m) => fair(m) && whole(m)).map((m) => ({ m, l: players(m) })).filter((x) => x.l.length === 10 && x.l.every((p) => p.dead)); if (!all.length) return null;
  const add = <K>(m: Map<K, [number, number]>, k: K, v: number) => { const x = m.get(k); if (x) { x[0]++; x[1] += v; } else m.set(k, [1, v]); }, mean = (x?: [number, number]) => (x ? x[1] / x[0] : 0), at = (p: { dead?: number[] }, t: number) => p.dead!.filter((x) => x <= 60 * t).length;
  const dead = new Map<string, [number, number]>(), hits = new Map<string, [number, number]>();
  for (const { m, l } of all) for (const t of MARKS) if (60 * t <= m[2]) for (const p of l) if (p.pos) { add(dead, `${p.pos}:${t}`, at(p, t)); if (p.lh?.[t] != null) add(hits, `${p.h}:${p.pos}:${t}`, p.lh[t]); }
  const won = Object.fromEntries((['badly', 'even', 'well'] as Form[]).map((f) => [f, MARKS.map((): [number, number] => [0, 0])])) as FormData['won'], rows = new Map<string, Record<Form, { own: string[]; next: string }[]>>();
  for (const { m, l } of all) for (const [i, t] of MARKS.entries()) {
    if (60 * t > m[2]) break; const n = l.map((p) => at(p, t)), half = [0, 5].map((s) => n.slice(s, s + 5).reduce((a, b) => a + b, 0));
    for (const [j, p] of l.entries()) {
      if (!p.pos) continue; const k = `${p.h}:${p.pos}:${t}`, f = named(points(n[j], mean(dead.get(`${p.pos}:${t}`)), p.pos <= 3 && p.lh?.[t] != null && mean(hits.get(k)) ? p.lh[t] / mean(hits.get(k)) : null, j < 5 ? half[1] - half[0] : half[0] - half[1])), w = won[f][i]; w[0]++; if (p.won) w[1]++;
      if (!STOPS.includes(t) || 60 * t > m[2] - 300 || !p.buy) continue; const buys = p.buy.split(',').map((x) => { const c = x.lastIndexOf(':'); return [x.slice(0, c), Number(x.slice(c + 1))] as const; }).filter(([x]) => big(x)), own = buys.filter((x) => x[1] <= 60 * t).map((x) => x[0]), next = buys.filter((x) => x[1] > 60 * t && !own.includes(x[0])).sort((a, b) => a[1] - b[1])[0]?.[0];
      if (!next) continue; const r = rows.get(k) ?? { badly: [], even: [], well: [] }; rows.set(k, r); r[f].push({ own, next });
    }
  }
  const lack = (l: { own: string[]; next: string }[], k: string) => { const x = l.filter((y) => !y.own.some((o) => o === k || inside(k, o))); return { n: x.length, took: x.filter((y) => y.next === k).length }; };
  const out: FormData['next'] = {};
  for (const key of new Set([...rows.keys()].map((k) => k.slice(0, k.lastIndexOf(':'))))) for (const f of ['badly', 'well'] as const) {
    const steps = STOPS.map((t): Next[] => {
      const r = rows.get(`${key}:${t}`); if (!r || r[f].length < LEAST) return []; const others = [...(f === 'badly' ? r.well : r.badly), ...r.even], c = new Map<string, number>(); for (const x of r[f]) c.set(x.next, (c.get(x.next) ?? 0) + 1);
      return [...c].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).flatMap(([k, q]): Next[] => {
        const x = lack(r[f], k); if (x.n < LEAST || q < 5) return []; const o = lack(others, k), a = x.took / x.n, b = o.n >= LEAST ? o.took / o.n : null, z = b === null ? 0 : (a - b) / Math.sqrt((a * (1 - a)) / x.n + (b * (1 - b)) / o.n || 1);
        return [{ k, n: x.n, took: x.took, rest: b === null ? null : round(b), ...(b !== null && x.took >= LEAST && a - b >= MORE && z >= CLEAR ? { more: true as const } : {}) }];
      }).filter((x, i) => i < KEEP || x.more);
    });
    if (steps.some((x) => x.length)) (out[key] ??= {})[f] = steps;
  }
  return { patch, from: Math.min(...all.map((x) => x.m[1])), to: Math.max(...all.map((x) => x.m[1])), n: all.length, dead: Object.fromEntries([1, 2, 3, 4, 5].map((p) => [p, MARKS.map((t) => round(mean(dead.get(`${p}:${t}`))))])), won, next: out };
}
function main() {
  const snap = readJson('src/data/snapshot.json') as Snapshot, facts = readJson('src/data/static.json') as StaticData, from = snap.sources.parsed?.from, list = from ? pile(snap.patch.id.replace(/[a-z]+$/, ''), from) : null, x = list && formData(list, facts, snap.patch.id); if (!x) { console.log('No whole matches here: what there was stays.'); return; }
  writeJson(FORM, x); const l = Object.values(x.next).flatMap((y) => [...(y.badly ?? []), ...(y.well ?? [])].flat()); console.log(`${x.n} matches, ${Object.keys(x.next).length} heroes in a position, ${l.length} purchases, ${l.filter((y) => y.more).length} that they buy clearly more. Won at 15:00: ${(['badly', 'even', 'well'] as Form[]).map((f) => `${f} ${Math.round((100 * x.won[f][2][1]) / x.won[f][2][0])} %`).join(', ')}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
