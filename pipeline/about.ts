/** What each item does, in Valve's own words and in both languages, with the numbers the game files have today. */
import type { StaticData } from '../src/types';
import { clean, type ItemWords, type Words } from './valve';

const TIP = 'dota_tooltip_ability_item_', NAME = 'dota_ability_variable_', MOST = 330, PARTS = 3;

export type Lang = 'en' | 'es';
/** Valve writes 0.5 and -40 in every language. In a sentence that already says "reduces", the minus is one too many. */
export const figure = (v: unknown, lang: Lang) => { const s = [v].flat().map((x) => String(x).replace(/^([+-]?)\./, '$10.')).join(' / '); return lang === 'es' ? s.replace(/(\d)\.(\d)/g, '$1,$2') : s; };
export const plainMinus = (s: string) => s.split(/(?<=\.) /).map((x) => (/reduc|slow|ralentiz|disminu|decreas|lower|vulnerable/i.test(x) ? x.replace(/(^|[\s(])-(?=\d)/g, '$1') : x)).join(' ');

/** Each skill of an item: its name and its text. */
const SKILL = /(?:<h1>(.*?)<\/h1>)?((?:(?!<h1>)[\s\S])+)/gi;
/** Two slips in Valve's Spanish: a word left in English, and a percentage that doesn't say of what (its English text says evasion). */
const wordsOf = (text: string, lang: Lang) => (lang === 'es' ? text.replace(/<h1>Active:/, '<h1>Activa:').replace(/(%evasion%\s*%%) durante/, '$1 de evasión durante') : text);
const numbersOf = (item: any) => new Map<string, unknown>([...(item.attrib ?? []).map((a: any) => [String(a.key).toLowerCase(), a.value] as const), ...([['abilityhealthcost', item.hc], ['abilitymanacost', item.mc], ['abilitycooldown', item.cd], ['abilitycharges', item.charges]] as const).filter(([, v]) => v)]);

/** "Active: Sacrifice. Consume 170 health..." The first paragraph of each of its skills, as many as fit. Null if a number is missing: half a sentence is never shown. */
export function does(text0: string | undefined, item: any, lang: Lang): string | null {
  if (!text0) return null;
  const raw = wordsOf(text0, lang), n = numbersOf(item), parts: string[] = [];
  for (const m of raw.matchAll(SKILL)) {
    const first = m[2].replace(/\\n/g, '\n').replace(/<br\s*\/?>/gi, '\n').trim().split(/\n/)[0] ?? '';
    let lost = false; const text = clean(first.replace(/%(\w+)%/g, (_, k) => { const v = n.get(k.toLowerCase()); if (v === undefined || v === '') lost = true; return figure(v, lang); }).replace(/%%/g, '%'));
    if (lost) return null; if (!text) continue;
    const part = `${m[1] ? `${clean(m[1])}. ` : ''}${plainMinus(text)}`; if (parts.length && [...parts, part].join(' ').length > MOST) break;
    parts.push(part); if (parts.length === PARTS) break;
  }
  const all = parts.join(' '); if (all.length <= MOST) return all || null;
  const end = all.slice(0, MOST).lastIndexOf('. '); return end > 60 ? all.slice(0, end + 1) : null;
}
/** What `does` leaves out: the lines under the first one of each skill ("Duration: 9 / 8 / 7 s") and the skills that didn't fit. Each with its place, so both languages can be matched. A line with a number missing is empty. */
function further(text0: string | undefined, item: any, lang: Lang): Map<string, string> {
  const out = new Map<string, string>(), shown = does(text0, item, lang); if (!text0) return out;
  const n = numbersOf(item);
  [...wordsOf(text0, lang).matchAll(SKILL)].forEach((m, i) => {
    const lines = m[2].replace(/\\n/g, '\n').replace(/<br\s*\/?>/gi, '\n').split(/\n+/).map((x) => x.trim()).filter(Boolean);
    lines.forEach((line, j) => {
      let lost = false; const text = plainMinus(clean(line.replace(/%(\w+)%/g, (_, k) => { const v = n.get(k.toLowerCase()); if (v === undefined || v === '') lost = true; return figure(v, lang); }).replace(/%%/g, '%')));
      if (!text || shown?.includes(text) || /^En inglés:/.test(text)) return;
      const say = !j && m[1] ? `${clean(m[1])}. ${text}` : text; out.set(`${i}.${j}`, lost ? '' : /[.:]$/.test(say) ? say : `${say}.`);
    });
  });
  return out;
}
const figures = (s: string) => (s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => x.replace(',', '.')).sort().join(' ');
/** Everything else Valve says of an item, a line each, in both languages. Out goes a line with a number missing in either, and one where the two texts of Valve's give different numbers: nobody knows which is right. */
export function rest(key: string, item: any, v: { items?: Record<Lang, ItemWords> }): { en: string; es: string } | null {
  if (!v.items || !item) return null; const [en, es] = (['en', 'es'] as const).map((l) => further(v.items![l].text.get(`${TIP}${key}_description`), item, l)), out = { en: [] as string[], es: [] as string[] };
  for (const at of [...new Set([...en.keys(), ...es.keys()])].sort()) { const a = en.get(at), b = es.get(at); if (a === '' || b === '' || (a && b && figures(a) !== figures(b))) continue; if (a) out.en.push(a); if (b) out.es.push(b); }
  return out.en.length || out.es.length ? { en: out.en.join('\n'), es: out.es.join('\n') } : null;
}
/** For items without a skill: "+6 Strength, +3 Armor". */
export function gives(key: string, item: any, w: ItemWords, tips: Words, lang: Lang): string | null {
  const out = (item.attrib ?? []).filter((a: any) => a.display).map((a: any) => {
    const m = /^(%?)\s*([+-]?)(?:\$(\w+)|(.+))$/.exec(tips.get(`${TIP}${key}_${String(a.key).toLowerCase()}`) ?? ''), name = m && (m[3] ? w.names.get(NAME + m[3]) : m[4]);
    return name ? `${m![2]}${figure(a.value, lang).replace(/^[+-]/, '')}${m![1]} ${clean(name)}` : null;
  });
  return out.length && out.every((x: string | null) => x && !x.endsWith(':')) ? out.join(', ') : null;
}
export function about(items: StaticData['items'], dcItems: Record<string, any>, v: { ab: Record<Lang, Words>; items?: Record<Lang, ItemWords> }): Record<string, { en: string; es: string }> {
  if (!v.items) return {};
  // Both languages the same way: its skills when Valve's text is whole in the two, else what it gives.
  return Object.fromEntries(Object.keys(items).flatMap((k) => {
    const x = dcItems[k]; if (!x) return [];
    const raw = (l: Lang) => v.items![l].text.get(`${TIP}${k}_description`), skill = (l: Lang) => does(raw(l), x, l), plain = (l: Lang) => gives(k, x, v.items![l], v.ab[l], l);
    for (const say of /<h1>/i.test(raw('en') ?? '') ? [skill, plain] : [plain, skill]) { const en = say('en'), es = say('es'); if (en && es) return [[k, { en, es }]]; }
    return [];
  }));
}
