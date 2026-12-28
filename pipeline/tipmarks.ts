/** Makes the small colour copies that let the live tips read the player's items and the heads of the minimap (src/tips/read.ts), from Valve's own pictures. Run alone: npm run tipmarks */
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CDN, picture } from '../src/images';
import type { Pic } from '../src/scan/see';
import { Colour, ICON, PIC, type HeadMarks, type TipMarks } from '../src/tips/read';
import type { StaticData } from '../src/types';
import { readJson, writeJson } from './files';
import { png } from './png';

const b64 = (l: Uint8Array[]) => Buffer.concat(l).toString('base64');
export const small = (p: Pic) => Uint8Array.from(new Colour(p).patch(0, 0, p.w, p.h, PIC.w, PIC.h), Math.round);
/** A head of the minimap at the size of the game, each dot the average of what it covers, counting only what isn't clear. */
export function head(p: Pic): Uint8Array {
  const out = new Uint8Array(ICON * ICON * 4), k = p.w / ICON; for (let y = 0; y < ICON; y++) for (let x = 0; x < ICON; x++) { let r = 0, g = 0, b = 0, a = 0, n = 0; for (let j = Math.floor(y * k); j < (y + 1) * k; j++) for (let i = Math.floor(x * k); i < (x + 1) * k; i++) { const w = Math.max(0, Math.min(i + 1, (x + 1) * k) - Math.max(i, x * k)) * Math.max(0, Math.min(j + 1, (y + 1) * k) - Math.max(j, y * k)), o = (Math.min(j, p.h - 1) * p.w + Math.min(i, p.w - 1)) * 4, z = (w * p.data[o + 3]) / 255; r += z * p.data[o]; g += z * p.data[o + 1]; b += z * p.data[o + 2]; a += z; n += w; } out.set(a ? [r / a, g / a, b / a, (255 * a) / n].map(Math.round) : [0, 0, 0, 0], (y * ICON + x) * 4); }
  return out;
}
async function get(path: string): Promise<Pic | null> { for (let k = 0; ; k++) { const r = await fetch(CDN + path, { signal: AbortSignal.timeout(20_000) }).catch(() => null); if (r?.ok) return png(Buffer.from(await r.arrayBuffer())); if (r?.status === 404 || k === 2) return null; await new Promise((z) => setTimeout(z, 1500 * (k + 1))); } }
async function main() {
  const f = readJson('src/data/static.json') as StaticData, notes = readJson('src/data/notes.json'), extra = Object.keys(notes.gear ?? {}), without: string[] = [];
  const all = async <T, V>(l: T[], path: (x: T) => string, make: (p: Pic) => V): Promise<[T, V][]> => { const out: ([T, V] | null)[] = []; let i = 0; await Promise.all(Array.from({ length: 16 }, async () => { while (i < l.length) { const n = i++, p = await get(path(l[n])).catch(() => null); out[n] = p ? [l[n], make(p)] : null; if (!p) without.push(path(l[n])); } })); return out.filter((x): x is [T, V] => !!x); };
  // Everything that can be in one of the six places, also what isn't bought: an item without its picture would be taken for another one.
  const items = await all([...new Set([...Object.keys(f.items), ...extra, ...Object.keys(notes.world?.drops ?? {}), ...Object.keys(notes.sold ?? {}), ...Object.keys(notes.parts ?? {}).filter((k) => !k.startsWith('recipe')), 'recipe'])], picture.item, small), heads = await all(f.heroes, (h) => `heroes/icons/${h.key}.png`, head);
  if (items.length < 150 || heads.length < f.heroes.length - 2) throw new Error(`too many pictures are missing: ${without.slice(0, 10).join(', ')}`);
  const m: TipMarks = { items: items.map((x) => x[0]), pics: b64(items.map((x) => x[1])) }, h: HeadMarks = { heroes: heads.map((x) => x[0].id), icons: b64(heads.map((x) => x[1])) };
  const keep = (file: string, x: unknown) => { const same = existsSync(file) && JSON.stringify(readJson(file)) === JSON.stringify(x); if (!same) writeJson(file, x); return same ? 'the same' : 'written'; };
  console.log(`Tip marks: ${m.items.length} items ${keep('src/data/tipmarks.json', m)}, ${h.heroes.length} heads ${keep('src/data/tipheads.json', h)}${without.length ? `. Without a picture: ${without.join(', ')}` : ''}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
