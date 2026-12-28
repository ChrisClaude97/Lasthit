/** What's new, and only what matters: patches, the big changes of the app and professional Dota with the page that tells it. Data updates and their failures are not news: how old the numbers are is said next to them. */
import { FEATURES } from './features';
import type { Strings } from './i18n';
import { PRO } from './proNews';
import type { Entry, Lang } from './types';

export type Kind = 'patch' | 'app' | 'pro';
export interface Line { at: number; kind: Kind; text: string; /** Only the day is known. */ whole?: boolean; /** Where it is told. */ link?: { from: string; url: string } }
export function lines(log: Entry[], t: Strings, lang: Lang, connected: boolean, now = Date.now() / 1000): Line[] {
  const g = t.gr, out: Line[] = [], /** Where it is still the day before, it isn't from tomorrow. */ noon = (d: string) => Math.min(now, Date.parse(`${d}T12:00:00Z`) / 1000);
  for (const e of log) {
    if (e.k === 'patch') out.push({ at: e.at, kind: 'patch', text: g.nPatch(e.id) }); else if (e.k === 'letter') out.push({ at: e.at, kind: 'patch', text: g.nLetter(e.id) });
    else if (e.k === 'heroes') out.push({ at: e.at, kind: 'patch', text: g.nHeroes(e.id, e.list.join(', ')) }); else if (e.k === 'items') out.push({ at: e.at, kind: 'patch', text: g.nItems(e.id, e.list.join(', ') || g.none, e.gone.join(', ') || g.none) });
  }
  for (const f of FEATURES) if (f.big && (connected || !f.server)) out.push({ at: noon(f.day), kind: 'app', text: f.big[lang], whole: true });
  for (const p of PRO) out.push({ at: noon(p.day), kind: 'pro', text: p[lang], whole: true, link: { from: p.from, url: p.url } });
  return out.sort((a, b) => b.at - a.at);
}
