/** Checks that every official picture the guide shows is really on Valve's server. Run alone: npm run pictures */
import { pathToFileURL } from 'node:url';
import { allPictures, CDN, everyPicture, picture, pictureCount } from '../src/images';
import type { Notes, StaticData } from '../src/types';
import { readJson } from './files';

/** Path and the name a person would use for it. */
export function named(f: Pick<StaticData, 'heroes' | 'items'>): Map<string, string> {
  const out = new Map(allPictures(f).map((p) => [p, p]));
  for (const h of f.heroes) { out.set(picture.hero(h), `${h.name} (retrato)`); out.set(picture.big(h), `${h.name} (imagen grande)`); for (const t of h.tal.flat()) if (t.icon) out.set(picture.extra(t.icon), t.icon === 'innate' ? 'innate' : `${t.icon} (${h.name}, talento)`); for (const a of [...h.ab, ...(h.more ?? [])]) out.set(picture.skill(a), `${a.es} (${h.name}, ${a.key})`); }
  for (const [k, i] of Object.entries(f.items)) out.set(picture.item(k), `${i.es} (objeto)`);
  return out;
}
/** The ones that don't exist. Throws when Valve's server doesn't answer, so a bad connection is never read as a missing picture. */
export async function missing(paths: string[]): Promise<string[]> {
  const gone: string[] = []; let i = 0;
  await Promise.all(Array.from({ length: 16 }, async () => {
    while (i < paths.length) {
      const p = paths[i++]; let r: Response | null = null;
      for (let k = 0; k < 3 && !(r && (r.ok || r.status === 404)); k++) { if (k) await new Promise((z) => setTimeout(z, 1500 * k)); r = await fetch(CDN + p, { method: 'HEAD', signal: AbortSignal.timeout(20_000) }).catch(() => null); }
      if (r?.status === 404 || (r?.ok && !/^image\/(png|jpe?g|webp)/.test(r.headers.get('content-type') ?? ''))) gone.push(p); else if (!r?.ok) throw new Error(`Valve's pictures: ${p} answered ${r?.status ?? 'nothing'}`);
    }
  }));
  return gone;
}
/**
 * Gives each skill in the patch notes its picture. Innate skills with no drawing of their own get Valve's innate icon, as in the game.
 * Anything else that is missing comes back by name, for a person to look at.
 */
export async function pictures(facts: StaticData, notes: Notes | null, dc: (file: 'abilities') => Record<string, { is_innate?: boolean }>, ask = missing): Promise<string[]> {
  const names = named(facts), rows = notes ? Object.values(notes.heroes).flat().filter((n) => n.icon) : [], extra = new Map<string, unknown>(rows.map((n) => [picture.extra(n.icon!), n]));
  /** Skills that aren't among the hero's main ones: the innate, the ones Aghanim brings, second halves. Their picture goes by their code. */
  const taught = Object.values(notes?.teach?.h ?? {}).flatMap((h) => [...Object.entries(h.s).map(([c, t]) => ({ c, t, innate: h.innate.includes(c) })), ...[...h.up.shard, ...h.up.scepter].map((t) => ({ c: t.c, t, innate: h.innate.includes(t.c) }))]).filter((x) => x.t.n);
  for (const x of taught) extra.set(picture.extra(x.c), x);
  const gone = new Set(await ask([...new Set([...names.keys(), ...extra.keys(), picture.extra('innate')])])), skills = dc('abilities'), out = [...gone].filter((p) => names.has(p)).map((p) => names.get(p)!);
  for (const n of rows) {
    if (!gone.has(picture.extra(n.icon!))) continue;
    if (skills[n.icon!]?.is_innate) n.icon = 'innate'; else { out.push(n.name?.es ?? n.icon!); delete n.icon; }
  }
  for (const x of taught) if (gone.has(picture.extra(x.c))) x.t.icon = x.innate ? 'innate' : '';
  return [...new Set(out)].map((x) => `Sin imagen oficial: ${x}. La app muestra sus iniciales.`);
}
async function main() {
  const f: StaticData = readJson('src/data/static.json'), n: Notes = readJson('src/data/notes.json'); if (process.argv.includes('--list')) return void console.log(everyPicture(f, n).join('\n'));
  const list = named(f), icons = [...new Set(Object.values(n.heroes).flat().flatMap((x) => (x.icon ? [picture.extra(x.icon)] : [])))];
  const gone = await missing([...new Set([...list.keys(), ...icons])]), c = pictureCount(f);
  console.log(`${c.heroes} heroes (portrait and large picture), ${c.skills} skills, ${c.items} items, ${icons.length} more skills from the patch notes: ${gone.length ? `${gone.length} missing: ${gone.map((p) => list.get(p) ?? p).join(', ')}` : 'none missing'}`);
  if (gone.length) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
