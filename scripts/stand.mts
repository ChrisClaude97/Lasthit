/**
 * Turns the notes of where each hero stands (a letter for each skill) into pipeline/stand.ts, where every skill is its code in the game files:
 * the letter of a skill can change in a patch, the code says which one it is. Then it puts them in the notes the app reads.
 * `npx tsx scripts/stand.mts <file> ...`, or without files to only do the last part.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { readJson, stamp, writeJson } from '../pipeline/files';
import { KINDS } from '../src/stand';
import type { Notes, StaticData, Status } from '../src/types';

const { heroes }: StaticData = JSON.parse(readFileSync('src/data/static.json', 'utf8')), out: Record<string, string[]> = {}, files = process.argv.slice(2), q = (s: string) => JSON.stringify(s);
for (const l of files.flatMap((f) => { const x = readFileSync(f, 'utf8').trim().split('\n'); return Array.from({ length: x.length / 3 }, (_, i) => x.slice(3 * i, 3 * i + 3)); })) {
  const [key, kind] = l[0].split('|'), h = heroes.find((x) => x.key === key); if (!h || !(KINDS as readonly string[]).includes(kind)) throw new Error(l[0]);
  const coded = (s: string) => s.replace(/\{(\w)\}/g, (_, k: string) => { const a = h.ab.find((x) => x.key === k); if (!a) throw new Error(`${key} has no ${k}`); return `{${a.code}}`; });
  out[key] = [kind, coded(l[1]), coded(l[2])];
}
if (files.length) writeFileSync('pipeline/stand.ts', `/** Where each hero stands in a fight: LastHit's advice, written with Valve's own texts of 7.42a. {code}: a skill, shown with its name. Made by scripts/stand.mts. */
import type { Kind } from '../src/stand';
import type { Notes, StaticData } from '../src/types';

/** The patch whose texts they were written with. On another one the app doesn't show them. */
const WRITTEN = '7.42a';
const STAND: Record<string, [kind: Kind, es: string, en: string]> = {
${Object.entries(out).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `  ${k}: [${v.map(q).join(', ')}],`).join('\n')}
};
/** For the notes of the app, by the hero's id. */
export const stands = (heroes: StaticData['heroes']): NonNullable<Notes['stand']> => ({ v: WRITTEN, h: Object.fromEntries(heroes.flatMap((h) => (STAND[h.key] ? [[h.id, STAND[h.key]]] : []))) });
`);
const { stands } = await import('../pipeline/stand'), notes = readJson<Notes>('src/data/notes.json'), status = readJson<Status>('src/data/status.json'), made = stamp({ ...notes, stand: stands(heroes) });
// The status names the version of the notes: phones only download the one it says.
writeJson('src/data/notes.json', made); writeJson('src/data/status.json', { ...status, notes: made.v }); console.log(Object.keys(made.stand.h).length, 'heroes', made.v);
