import type { Hero, Item, StaticData } from './types';

/** Valve's own picture server, with the paths OpenDota's data gives. `pipeline/pictures.ts` checks that every one exists. */
export const CDN = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/';
export const picture = {
  hero: (h: { key: string }) => `heroes/${h.key}.png`, /** Cut out, with no background. */ big: (h: { key: string }) => `heroes/crops/${h.key}.png`,
  skill: (a: { code: string }) => `abilities/${a.code}.png`, /** `innate`: Valve drew one icon for the innate skills that have none of their own. */ extra: (icon: string) => (icon === 'innate' ? 'icons/innate_icon.png' : `abilities/${icon}.png`), item: (k: string) => `items/${k}.png`,
  attr: (a: Hero['attr']) => `icons/hero_${{ str: 'strength', agi: 'agility', int: 'intelligence', all: 'universal' }[a]}.png`, stats: 'abilities/attribute_bonus.png',
};
/** Everything the guide can show, in the order it is worth saving: what appears on most screens goes first. `mine` = favorites. */
/** `gone`: items a patch removed. The older numbers still show them. */
export function allPictures(d: { heroes: Hero[]; items: Record<string, Item>; gone?: Record<string, unknown> }, mine: number[] = []): string[] {
  const own = d.heroes.filter((h) => mine.includes(h.id)), skills = (list: Hero[]) => list.flatMap((h) => [...h.ab, ...(h.more ?? [])].map(picture.skill));
  const sides = (list: Hero[]) => list.flatMap((h) => h.tal.flat().flatMap((t) => (t.icon ? [picture.extra(t.icon)] : [])));
  return [...new Set([
    ...(['str', 'agi', 'int', 'all'] as const).map(picture.attr), picture.stats, ...d.heroes.map(picture.hero), ...own.map(picture.big), ...skills(own),
    ...Object.keys(d.items).map(picture.item), ...Object.keys(d.gone ?? {}).map(picture.item), ...skills(d.heroes), ...sides(d.heroes), ...d.heroes.map(picture.big),
  ])];
}
export const pictureCount = (d: Pick<StaticData, 'heroes' | 'items'>) => ({ heroes: d.heroes.length, skills: d.heroes.reduce((a, h) => a + h.ab.length + (h.more?.length ?? 0), 0), items: Object.keys(d.items).length });
