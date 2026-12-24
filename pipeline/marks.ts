/** Makes the small grey copies that let the live panel recognise heroes on the screen (src/scan/see.ts), from Valve's own portraits and icons. Run alone: npm run marks */
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CDN, picture } from '../src/images';
import { CUT, FACE, Grey, ICON, SKILL, type Marks, type Pic } from '../src/scan/see';
import type { StaticData } from '../src/types';
import { readJson, writeJson } from './files';
import { png } from './png';

const FILE = 'src/data/marks.json', b64 = (l: Float32Array[]) => Buffer.concat(l.map((v) => Buffer.from(Uint8Array.from(v, Math.round)))).toString('base64');
export const face = (p: Pic) => { const k = p.w / 256; return new Grey(p).patch(CUT.x * k, CUT.y * k, CUT.w * k, CUT.h * k, FACE.w, FACE.h); };
export const skill = (p: Pic) => { const k = p.w * ICON.cut; return new Grey(p).patch(k, k, p.w - 2 * k, p.h - 2 * k, SKILL.w, SKILL.h); };
async function get(path: string): Promise<Pic> {
  for (let k = 0; ; k++) { const r = await fetch(CDN + path, { signal: AbortSignal.timeout(20_000) }).catch(() => null); if (r?.ok) return png(Buffer.from(await r.arrayBuffer())); if (k === 2) throw new Error(`${path} answered ${r?.status ?? 'nothing'}`); await new Promise((z) => setTimeout(z, 1500 * (k + 1))); }
}
/** Every hero needs its portrait. A skill whose icon can't be opened is left out: the others are enough. */
export async function marks(f: Pick<StaticData, 'heroes'>, read = get): Promise<{ marks: Marks; without: string[] }> {
  const jobs = [...f.heroes.map((h) => ({ h: h.id, path: picture.hero(h), face: true })), ...f.heroes.flatMap((h) => h.ab.map((a) => ({ h: h.id, path: picture.skill(a), face: false })))], done: (Float32Array | null)[] = [], without: string[] = []; let i = 0;
  await Promise.all(Array.from({ length: 16 }, async () => { while (i < jobs.length) { const n = i++, j = jobs[n]; try { const p = await read(j.path); done[n] = j.face ? face(p) : skill(p); } catch (e) { if (j.face) throw e; done[n] = null; without.push(`${j.path}: ${(e as Error).message}`); } } }));
  const n = f.heroes.length, own = jobs.map((j, k) => ({ ...j, v: done[k] })).slice(n).filter((x) => x.v);
  return { marks: { heroes: f.heroes.map((h) => h.id), faces: b64(done.slice(0, n) as Float32Array[]), owners: own.map((x) => x.h), skills: b64(own.map((x) => x.v!)) }, without };
}
async function main() {
  const { marks: m, without } = await marks(readJson('src/data/static.json') as StaticData), old = existsSync(FILE) ? JSON.stringify(readJson(FILE)) : '';
  if (JSON.stringify(m) !== old) writeJson(FILE, m);
  console.log(`Marks: ${m.heroes.length} heroes, ${m.owners.length} skills, ${old === JSON.stringify(m) ? 'nothing changed' : 'written'}${without.length ? `. Left out: ${without.join('; ')}` : ''}`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e.message); process.exitCode = 1; });
