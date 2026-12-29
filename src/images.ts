import type { Hero, Item, Notes, StaticData } from './types';

/** Valve's own picture server, with the paths OpenDota's data gives. `pipeline/pictures.ts` checks that every one exists. */
export const CDN = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/';
/** Our own light copy of a picture, for the website: about nine times smaller. `npm run pics` makes them; a picture without one comes from Valve. */
export const light = (path: string) => `/pic/${path.replace(/\.png$/, '.webp')}`;
export const picture = {
  hero: (h: { key: string }) => `heroes/${h.key}.png`, /** Cut out, with no background. */ big: (h: { key: string }) => `heroes/crops/${h.key}.png`,
  skill: (a: { code: string }) => `abilities/${a.code}.png`, /** `innate`: Valve drew one icon for the innate skills that have none of their own. */ extra: (icon: string) => (icon === 'innate' ? 'icons/innate_icon.png' : `abilities/${icon}.png`), item: (k: string) => `items/${k}.png`,
  attr: (a: Hero['attr']) => `icons/hero_${{ str: 'strength', agi: 'agility', int: 'intelligence', all: 'universal' }[a]}.png`, stats: 'abilities/attribute_bonus.png', /** The drawing of the minimap, small: for the tips over the game. */ map: 'icons/minimap.png',
};
/** Everything the guide can show, in the order it is worth saving: what appears on most screens goes first. `mine` = favorites. */
export function allPictures(d: { heroes: Hero[]; items: Record<string, Item> }, mine: number[] = []): string[] {
  const own = d.heroes.filter((h) => mine.includes(h.id)), skills = (list: Hero[]) => list.flatMap((h) => [...h.ab, ...(h.more ?? [])].map(picture.skill));
  const sides = (list: Hero[]) => list.flatMap((h) => h.tal.flat().flatMap((t) => (t.icon ? [picture.extra(t.icon)] : [])));
  return [...new Set([
    ...(['str', 'agi', 'int', 'all'] as const).map(picture.attr), picture.stats, ...d.heroes.map(picture.hero), ...own.map(picture.big), ...skills(own),
    ...Object.keys(d.items).map(picture.item), ...skills(d.heroes), ...sides(d.heroes), ...d.heroes.map(picture.big),
  ])];
}
/** The same list plus what only the patch notes and the skill texts show, by its own icon when it has one and by its code when it doesn't, and the items that aren't bought: neutral ones, what Roshan drops, and the parts of the others. */
export function everyPicture(d: Pick<StaticData, 'heroes' | 'items'>, notes: Notes): string[] {
  const texts = Object.values(notes.teach?.h ?? {}).flatMap((h) => [...Object.entries(h.s).map(([c, t]) => t.icon ?? c), ...[...h.up.shard, ...h.up.scepter].map((t) => t.icon ?? t.c)]), changes = Object.values(notes.heroes).flat().map((n) => n.icon);
  const goods = ['recipe', ...(notes.neutral?.tiers ?? []).flatMap((t) => [...t.items, ...t.extra].map((x) => x.k)), ...Object.keys(notes.gear ?? {}), ...Object.keys(notes.sold ?? {}), ...Object.keys(notes.parts ?? {}).filter((k) => !k.startsWith('recipe_')), ...Object.keys(notes.world?.drops ?? {})];
  return [...new Set([...allPictures(d), ...['innate', ...texts, ...changes].flatMap((i) => (i ? [picture.extra(i)] : [])), ...goods.map(picture.item)])];
}
export const pictureCount = (d: Pick<StaticData, 'heroes' | 'items'>) => ({ heroes: d.heroes.length, skills: d.heroes.reduce((a, h) => a + h.ab.length + (h.more?.length ?? 0), 0), items: Object.keys(d.items).length });
