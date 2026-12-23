/** Valve's own patch notes for each hero and item, in both languages, for every letter of one patch. */
import type { Notes, StaticData } from '../src/types';
import { about } from './about';
import { SAME_SKILL } from './aggregate';
import type { Base } from './base';
import type { Valve } from './valve';

/** 7.42 < 7.42a < 7.43 */
export const order = (v: string) => { const m = /^(\d+)[._](\d+)([a-z]?)$/.exec(v); return m ? Number(m[1]) * 1e6 + Number(m[2]) * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0) : -1; };
export const newest = (list: string[]) => list.reduce((a, b) => (order(b) > order(a) ? b : a));
/** 7.42a belongs to 7.42. */
export const main = (v: string) => v.replace(/[a-z]$/, '');
export const noted = (v: Valve) => newest(['0.0', ...new Set([...v.notes.en.keys()].flatMap((k) => { const m = /^dota_patch_(\d+)_(\d+[a-z]?)_/.exec(k); return m ? [`${m[1]}.${m[2]}`] : []; }))]);

export function patchNotes(patch: string, facts: StaticData, base: Base, codes: string[], v: Valve, dcItems: Record<string, any> = {}): Notes {
  const start = `dota_patch_${patch.replace('.', '_')}`, out: Notes = { patch, heroes: {}, items: {}, about: about(facts.items, dcItems, v) }, sorted = (x: string[]) => [...x].sort((a, b) => b.length - a.length);
  const heroes = sorted(facts.heroes.map((h) => h.key)), items = sorted([...new Set([...Object.keys(base.items), ...Object.keys(base.gone)])]), skills = sorted(codes), byKey = new Map(facts.heroes.map((h) => [h.key, h]));
  const at = (rest: string, list: string[]) => list.find((k) => rest === k || rest.startsWith(`${k}_`));
  for (const [key, en] of v.notes.en) {
    const m = /^([a-z]?)_(.+)$/.exec(key.startsWith(start) ? key.slice(start.length) : ''), es = v.notes.es.get(key) || en;
    if (!m || !en || /_info\d*$|_title$/.test(key)) continue;
    const version = patch + m[1], hero = at(m[2], heroes);
    if (hero) {
      const h = byKey.get(hero)!, rest = m[2].slice(hero.length + 1), code = rest && at(rest, skills), slot = code && h.ab.find((a) => a.code === (SAME_SKILL[code] ?? code));
      const on = !rest || /^\d+$/.test(rest) ? 'base' : /^talent/.test(rest) ? 'talent' : slot ? slot.key : 'other';
      const name = on === 'other' && code ? [v.ab.en.get(`dota_tooltip_ability_${code}`), v.ab.es.get(`dota_tooltip_ability_${code}`)] : [];
      (out.heroes[h.id] ??= []).push({ v: version, on, en, es, ...(name[0] && name[1] ? { name: { en: name[0], es: name[1] }, icon: code as string } : {}) });
      continue;
    }
    const item = at(m[2].replace(/^item_/, ''), items); if (item) (out.items[item] ??= []).push({ v: version, on: 'item', en, es });
  }
  return out;
}
