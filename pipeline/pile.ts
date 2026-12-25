/**
 * What pipeline/gather.ts leaves in cache/parsed:
 *   <patch>-<day>-<number>.gz   ranked matches of 7,000 MMR or more, read whole: the ranked side of the guide
 *   norm-<patch>-<day>.gz       ranked matches of any medal, read whole: only for what is normal at each medal
 *   rates.json                  how often each hero is picked at each medal
 *   asked.json                  matches of each medal that OpenDota was asked to read whole and are still waited for
 *   high.pack                   every match of 7,000 MMR or more it knows: heroes and winner, for win rates and counters
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import type { RankedMatch } from './fetch';
import { path } from './files';
import type { High } from './high';
import type { Rates } from './medals';
import { crafted, unpack, type Parsed } from './parsed';

export const DIR = path('cache/parsed');
/** Every match once, the one that says more when it was read twice, none from before `from`, or null if there are none here. A file that can't be read is left out. */
export function pile(patch: string, from = 0, dir = DIR, kind = ''): Parsed[] | null {
  if (!existsSync(dir)) return null; const out = new Map<number, Parsed>();
  for (const f of readdirSync(dir)) if (f.startsWith(`${kind}${patch}-`) && f.endsWith('.gz')) try { for (const m of unpack(readFileSync(`${dir}/${f}`))) if (m[1] >= from) { const had = out.get(m[0]); if (!had || !crafted(had) || crafted(m)) out.set(m[0], m); } } catch (e) { console.log(`Left out ${f}: ${e instanceof Error ? e.message : e}`); }
  return out.size ? [...out.values()] : null;
}
export const normal = (patch: string, from = 0, dir = DIR) => pile(patch, from, dir, 'norm-');
/** Null without the file: then every game of the same medal weighs the same. */
export const rates = (dir = DIR): Rates | null => { const f = `${dir}/rates.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; };
/** The average medal every one of them is stored with: Immortal. */
export const IMMORTAL = 80;
/** Heroes and winner of every match of 7,000 MMR or more from `from` on and before `until`, newest first. Null without the file. */
export function high(from: number, until = Infinity, dir = DIR): RankedMatch[] | null {
  const f = `${dir}/high.pack`; if (!existsSync(f)) return null;
  return unpack<High>(readFileSync(f)).filter((m) => m[1] >= from && m[1] < until).sort((a, b) => b[1] - a[1] || b[0] - a[0]).map((m) => ({ t: m[1], rw: !!m[3], rank: IMMORTAL, d: m[2], r: m[7].slice(0, 5), e: m[7].slice(5) }));
}
