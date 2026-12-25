/** The changelog: the daily job's own log plus the new features, newest first. */
import { FEATURES } from './features';
import type { Strings } from './i18n';
import type { Entry, Lang } from './types';
import { day, num } from './ui-text';

export type Kind = 'patch' | 'data' | 'app';
export interface Line { at: number; kind: Kind; text: string; /** Only the day is known. */ whole?: boolean; /** Why the number is so different from the one before. */ note?: string }
/** The job's log in words. Of several data updates on one day, only the last one. */
export function lines(log: Entry[], t: Strings, lang: Lang, connected: boolean, hero: (id: number) => string, now = Date.now() / 1000, /** The current patch, with its letter. */ named = (id: string) => id): Line[] {
  const g = t.gr, n = (x: number) => num(x, lang), days = new Set<string>(), out: Line[] = [], counts: { e: Extract<Entry, { k: 'data' | 'switch' }>; x: Line }[] = [];
  const put = (e: Entry, kind: Kind, text: string) => { const x: Line = { at: e.at, kind, text }; out.push(x); if (e.k === 'data' || e.k === 'switch') counts.push({ e, x }); };
  for (const e of log) {
    if (e.k === 'patch') put(e, 'patch', g.nPatch(e.id)); else if (e.k === 'letter') put(e, 'patch', g.nLetter(e.id)); else if (e.k === 'switch') put(e, 'data', g.nSwitch(named(e.id), n(e.ranked), n(e.pro), e.high));
    else if (e.k === 'heroes') put(e, 'patch', g.nHeroes(e.id, e.list.join(', '))); else if (e.k === 'items') put(e, 'patch', g.nItems(e.id, e.list.join(', ') || g.none, e.gone.join(', ') || g.none));
    else if (e.k === 'fail') put(e, 'data', g.nFail); else if (e.k === 'fixed') put(e, 'data', g.nFixed); else if (e.k === 'week') { if (e.cut && hero(e.hero)) put(e, 'data', g.nWeek(hero(e.hero))); }
    else if (e.k === 'data') { const d = day(e.at, lang); if (!days.has(d)) { days.add(d); put(e, 'data', g.nData(named(e.id), n(e.ranked), n(e.pro), e.high)); } }
  }
  // From December 23, 2026 only games of 7k+ are counted, and not 600,000 of every rank. The first line after the change says it, or it looks as if nine out of ten games were lost.
  counts.forEach(({ e, x }, i) => { const was = counts[i + 1]?.e; if (e.high && was && !was.high) x.note = t.cs.news.high(n(was.ranked), n(e.ranked)); });
  for (const f of FEATURES) if (connected || !f.server) out.push({ /** Where it is still the day before, it isn't from tomorrow. */ at: Math.min(now, Date.parse(`${f.day}T12:00:00Z`) / 1000), kind: 'app', text: f[lang], whole: true });
  return out.sort((a, b) => b.at - a.at);
}
