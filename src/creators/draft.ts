/** Drafts of the guide editor, one per person and guide. No React here, so tests can run it. */
import { AGHS, buildProblem, emptyBuild, hasBuild, MAX_SWAPS, noNeu, onlyPoints, PHASES, readAghs, readNeu, readSwaps, type Build, type NeuTiers } from '../creators';
import type { Hero, Item, Lang } from '../types';

export interface Draft { hero: number; pos: number; title: string; body: string; videos: string[]; build: Build; lang: Lang; /** When it was saved, in milliseconds. */ at: number }
interface Facts { heroes: Hero[]; items: Record<string, Item>; tiers?: NeuTiers }
/** Before accounts had their own drafts there was only this one. */
export const FIRST_KEY = 'lh.draft', ROOT = 'lh.draft.';
export const draftKey = (user: string | undefined, id?: number) => `${ROOT}${(user ?? '-').toLowerCase()}.${id ?? 'new'}`;
export const linksKey = (user: string | undefined, id: number) => `lh.links.${(user ?? '-').toLowerCase()}.${id}`;

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : ''), whole = (v: unknown) => (Number.isInteger(v) ? (v as number) : 0);
const object = (s: string | null): Record<string, unknown> | null => { try { const x = JSON.parse(s ?? 'null'); return x && typeof x === 'object' && !Array.isArray(x) ? x : null; } catch { return null; } };
export function readLinks(s: string | null): string[] { try { const x = JSON.parse(s ?? '[]'); return Array.isArray(x) ? x.filter((v) => typeof v === 'string' && v.trim()).map((v) => v.slice(0, 300)).slice(0, 4) : []; } catch { return []; } }
/** The build as the editor needs it. Anything that doesn't fit the hero of today is left out, never guessed. */
export function goodBuild(v: unknown, hero: Hero | undefined, items: Record<string, Item>, tiers: NeuTiers = []): Build {
  const b = v as Build, clean = emptyBuild(); if (!hero || !b || typeof b !== 'object') return clean;
  const it = (b.items ?? {}) as Partial<Record<string, unknown>>;
  for (const p of PHASES) if (Array.isArray(it[p])) clean.items[p] = (it[p] as unknown[]).filter((k): k is string => typeof k === 'string' && Object.hasOwn(items, k)).slice(0, 9);
  if (Array.isArray(b.tal) && b.tal.length === 4) clean.tal = b.tal.map((x) => (x === 0 || x === 1 ? x : null));
  // Before, a talent took a point in the row.
  const order = onlyPoints(text(b.order, 40)); if (!buildProblem(hero, { ...clean, order }, items)) clean.order = order;
  const swaps = readSwaps(b.swaps).slice(0, MAX_SWAPS).map((s) => ({ ...s, x: s.k !== 'item' || Object.hasOwn(items, s.x) ? s.x : '' })); if (swaps.length) clean.swaps = swaps; const aghs = readAghs(b.aghs); if (aghs) clean.aghs = aghs; const neu = readNeu(readNeu(b.neu)?.map((x, i) => ({ ...x, l: x.l.filter((k) => tiers[i]?.items.some((g) => g.k === k)) }))); if (neu) clean.neu = neu; if (b.base === true) clean.base = true;
  return clean;
}
/** What was saved, piece by piece. A damaged draft gives back what can be read, or nothing. It never breaks the editor. */
export function readDraft(s: string | null, facts: Facts): Draft | null {
  const x = object(s); if (!x) return null;
  const hero = facts.heroes.find((h) => h.id === whole(x.hero ?? x.heroId)), pos = whole(x.pos), links = Array.isArray(x.videos) ? x.videos.filter((v): v is string => typeof v === 'string').map((v) => v.slice(0, 300)).slice(0, 4) : [], lang = x.lang ?? x.guideLang;
  const d: Draft = { hero: hero?.id ?? 0, pos: pos >= 1 && pos <= 5 ? pos : 0, title: text(x.title, 80), body: text(x.body, 6000), videos: links.length ? links : [''], build: goodBuild(x.build, hero, facts.items, facts.tiers), lang: lang === 'en' ? 'en' : 'es', at: whole(x.at) };
  return written(d) ? d : null;
}
/** Whether there is anything worth keeping. */
export const written = (d: Omit<Draft, 'at'>) => !!(d.title.trim() || d.body.trim() || d.videos.some((v) => v.trim()) || hasBuild(d.build) || d.build.aghs || !noNeu(d.build.neu));
/** Whether two versions say the same. The time doesn't count. */
export const sameDraft = (a: Omit<Draft, 'at'>, b: Omit<Draft, 'at'>) => {
  const key = (d: Omit<Draft, 'at'>) => JSON.stringify([d.hero, d.pos, d.title.trim(), d.body.trim(), d.videos.map((v) => v.trim()).filter(Boolean), d.build.order, d.build.tal, PHASES.map((p) => d.build.items[p]), (d.build.swaps ?? []).map((s) => [s.k, s.x, s.vs, s.why.trim()]), AGHS.map((k) => [d.build.aghs?.[k]?.buy ?? '', d.build.aghs?.[k]?.why.trim() ?? '']), (noNeu(d.build.neu) ? [] : readNeu(d.build.neu)!).map((x) => [x.l, x.why.trim()]), d.lang]); return key(a) === key(b);
};
