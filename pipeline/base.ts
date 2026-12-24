/**
 * Keeps pipeline/valve-base.json (which skills, talents and items exist, and their Spanish names) up to date by itself.
 * What Valve didn't touch stays exactly as it was. What changed is read again from the game files.
 */
import { clean, type Valve } from './valve';

export type Dc = (file: string) => any;
export interface Base { heroes: any[]; items: Record<string, any>; gone: Record<string, { en: string; es: string }> }
/** What the owner should look at. `stop` means the new data can't be used at all. */
export interface News { heroes: number[]; items: string[]; gone: string[]; english: string[]; review: string[]; stop: string[]; /** New heroes the job couldn't read yet. */ later: { id: number; key: string; name: string }[] }

const KEYS = ['Q', 'W', 'E', 'R'] as const, SLOTS = [0, 1, 2, 5], TIP = 'dota_tooltip_ability_';
const tidy = (s: unknown) => clean(String(s ?? ''));
/** Fills Valve's Spanish sentence with the numbers the English one shows today: "+{s:x} de fuerza" + "+15 Strength" = "+15 de fuerza". */
/** Numbers as the rest of the Spanish app writes them: 4,5 and 30 %. */
export const spanish = (x: string) => x.replace(/(\d)\.(\d)/g, '$1,$2').replace(/(\d)%/g, '$1 %');
export function translate(enNow: string, enLine?: string, esLine?: string): string | null {
  if (!enLine || !esLine) return null;
  const names: string[] = [], hole = /\{s:([^}]+)\}/g;
  const shape = tidy(enLine).split(hole).map((x, i) => (i % 2 ? (names.push(x), '([+-]?[\\d./]+?)') : x.replace(/%%/g, '%').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('');
  const hit = new RegExp(`^${shape}$`, 'i').exec(tidy(enNow)); if (!hit) return null;
  const v = new Map(names.map((n, i) => [n, hit[i + 1]])), out = tidy(esLine).replace(/%%/g, '%').replace(hole, (_, n) => v.get(n) ?? '\0');
  return out.includes('\0') ? null : spanish(out);
}
export function removedItems(notes: Record<string, any>) {
  const removed = new Map<string, string>(), added = new Map<string, string>();
  for (const [version, n] of Object.entries(notes)) for (const [key, text] of Object.entries(n.items ?? {})) {
    if (/removed from the game/i.test(JSON.stringify(text))) { removed.set(key, version); added.delete(key); }
    else if (/Returning Item|New Item/i.test(JSON.stringify(text))) { removed.delete(key); added.set(key, version); }
  }
  return { removed, added };
}

export async function renew(old: Base, dc: Dc, v: Valve): Promise<{ base: Base; news: News }> {
  const abilities = dc('abilities'), ids: Record<string, string> = dc('ability_ids'), kits = dc('hero_abilities'), list = dc('heroes'), itemFacts = dc('items'), notes = dc('patchnotes');
  const idOf = new Map(Object.entries(ids).map(([i, k]) => [k, Number(i)])), news: News = { heroes: [], items: [], gone: [], english: [], review: [], stop: [], later: [] };
  /** Same id and same English name: nothing changed. */
  const named = (code: string, was: any, where: string) => {
    const en = tidy(abilities[code]?.dname);
    if (!en) { news.stop.push(`${where}: ${code} has no name`); return { en: code, es: code }; }
    if (was && tidy(was.en) === en) return { en: was.en, es: was.es };
    const es = translate(en, v.ab.en.get(TIP + code), v.ab.es.get(TIP + code));
    if (!es) news.english.push(`${where}: ${en}`);
    return { en, es: es ?? en };
  };
  /** The spells Invoker makes with his orbs. A person wrote which orbs make each one; a patch that takes one away or adds another is for a person to look at. */
  const more = (list: any[], key: string) => {
    const known = new Set(list.map((a) => ids[a.id])), now = Object.keys(abilities).filter((k) => k.startsWith(`${key}_`) && [abilities[k].behavior].flat().includes('Hidden') && !k.endsWith('_ad') && abilities[k].dname);
    for (const k of now) if (!known.has(k)) news.review.push(`${key}: ${tidy(abilities[k].dname)} is a new spell; which orbs make it?`);
    return list.filter((a) => { const ok = now.includes(ids[a.id]); if (!ok) news.review.push(`${key}: ${a.en} is gone`); return ok; }).map((a) => ({ ...a, ...named(ids[a.id], a, key) }));
  };
  /** A hero people already know can't go missing. A new one waits for a person, and the rest goes on without it. */
  const missing = (x: any, why: string) => { if (old.heroes.some((h) => h.id === x.id)) news.stop.push(why); else { news.review.push(why); news.later.push({ id: x.id, key: x.name.replace('npc_dota_hero_', ''), name: tidy(x.localized_name) }); } };
  const heroes: any[] = [];
  for (const x of Object.values<any>(list)) {
    const key = x.name.replace('npc_dota_hero_', ''), was = old.heroes.find((h) => h.id === x.id), kit = kits[x.name];
    if (!kit) { missing(x, `${key}: no skills in the game files`); continue; }
    const real = (kit.abilities as string[]).filter((k) => abilities[k]?.dname && idOf.has(k) && !k.startsWith('generic_'));
    const main = KEYS.map((k, i) => {
      const before = was?.ab[i], kept = before && real.includes(ids[before.id]) ? ids[before.id] : null;
      return kept ?? (real.includes(kit.abilities[SLOTS[i]]) ? (kit.abilities[SLOTS[i]] as string) : null);
    });
    // A slot nobody can tell, or the same skill twice: a person has to look before this hero can be shown right.
    if (main.some((k, i) => !k || main.indexOf(k) !== i)) { missing(x, `${key}: can't tell its four skills (${kit.abilities.join(', ')})`); continue; }
    if (was) for (const [i, k] of main.entries()) if (ids[was.ab[i].id] !== k) news.review.push(`${key}: ${KEYS[i]} is now ${tidy(abilities[k!].dname)}`);
    const tal = [1, 2, 3, 4].map((l) => (kit.talents as { name: string; level: number }[]).filter((t) => t.level === l).map((t) => {
      const id = idOf.get(t.name); return { id, ...named(t.name, was?.tal.flat().find((y: any) => y.id === id), `${key} talent`) };
    }));
    if (tal.some((t) => t.length !== 2 || t.some((y) => !y.id))) { missing(x, `${key}: its talents are not two per level`); continue; }
    let extra = was ? { cx: was.cx, roles: was.roles } : null;
    if (!was) { news.heroes.push(x.id); extra = (await v.hero(key)) ?? { cx: 0, roles: [] }; if (!extra.cx) news.review.push(`${key}: no roles or difficulty yet`); }
    heroes.push({
      id: x.id, key, name: was?.name ?? (tidy(v.heroes.get(`${x.name}:n`)) || tidy(x.localized_name)), attr: x.primary_attr, range: x.attack_range, melee: x.attack_type === 'Melee', cx: extra!.cx, roles: extra!.roles,
      ab: main.map((k, i) => ({ key: KEYS[i], id: idOf.get(k!), ...named(k!, was?.ab[i].id === idOf.get(k!) ? was.ab[i] : null, key) })), tal,
      ...(was?.more ? { more: more(was.more, key) } : {}),
    });
  }
  for (const h of old.heroes) if (!list[h.id]) news.stop.push(`${h.key} is missing from the game files`);
  // Keep the order people already know; new heroes in their alphabetical place.
  heroes.sort((a, b) => a.name.localeCompare(b.name, 'en'));

  const { removed, added } = removedItems(notes), items: Record<string, any> = {}, gone = { ...old.gone };
  const make = (key: string, was?: any) => {
    const x = itemFacts[key]; return { ...named2(key, x, was), c: x.cost, of: ((x.components ?? []) as string[]).filter(Boolean), k: was?.k ?? (x.created ? 'i' : /consumable/.test(x.qual ?? '') ? 'c' : 'b') };
  };
  const named2 = (key: string, x: any, was?: any) => {
    const en = tidy(x.dname); if (was && tidy(was.en) === en) return { en: was.en, es: was.es };
    const es = v.ab.es.get(`${TIP}item_${key}`); if (!es) news.english.push(`item ${en}`); return { en, es: es ?? en };
  };
  for (const [key, it] of Object.entries(old.items)) {
    if (!itemFacts[key] || removed.has(key)) { news.gone.push(key); gone[key] = { en: it.en, es: it.es }; } else items[key] = make(key, it);
  }
  for (const [key] of added) {
    const x = itemFacts[key]; if (!x?.dname || !(x.cost > 0) || items[key] || old.items[key] || x.tier || key.startsWith('recipe_')) continue;
    // Parts of other items and things from older patches the app never listed stay out.
    if (!x.created && !x.abilities?.length) continue;
    if (!recent(added.get(key)!, notes)) continue;
    items[key] = make(key); news.items.push(key); delete gone[key];
  }
  return { base: { heroes, items, gone }, news };
}
/** From the newest patch (7_43 and 7_43a count as one). */
const recent = (version: string, notes: Record<string, any>) => { const last = Object.keys(notes).at(-1)!; return version.replace(/[a-z]$/, '') === last.replace(/[a-z]$/, ''); };
