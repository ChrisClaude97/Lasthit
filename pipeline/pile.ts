/** The ranked matches read whole, as pipeline/gather.ts leaves them: cache/parsed/<patch>-<time>.gz. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { path } from './files';
import { unpack, type Parsed } from './parsed';

export const DIR = path('cache/parsed');
/** Every match once, or null if there are none here. A file that can't be read is left out. */
export function pile(patch: string, dir = DIR): Parsed[] | null {
  if (!existsSync(dir)) return null; const out = new Map<number, Parsed>();
  for (const f of readdirSync(dir)) if (f.startsWith(`${patch}-`) && f.endsWith('.gz')) try { for (const m of unpack(readFileSync(`${dir}/${f}`))) out.set(m[0], m); } catch (e) { console.log(`Left out ${f}: ${e instanceof Error ? e.message : e}`); }
  return out.size ? [...out.values()] : null;
}
