/** A creator's guide as plain text, so what they wrote is never only here. No React, so tests can read it. */
import { AGHS, counted, onlyPoints, PHASES, type Build } from '../creators';
import type { Strings } from '../i18n';
import type { Hero, Item, Lang } from '../types';

export interface Written { title: string; body: string; pos: number; patch: string; videos: { url: string }[]; build: Build | null }
export function guideText(g: Written, hero: Hero, t: Strings, lang: Lang, items: Record<string, Item>, heroes: Hero[], url: string, when: string): string {
  const b = g.build, item = (k: string) => b?.names?.items[k]?.[lang] ?? items[k]?.[lang] ?? k, out: string[] = [g.title, `${hero.name}, ${t.posName[g.pos]}. ${t.patch} ${g.patch}. ${when}`, url, '', g.body];
  const part = (title: string, lines: string[]) => { if (lines.length) out.push('', `## ${title}`, ...lines); };
  part(t.cr.videos, g.videos.map((v) => v.url));
  if (b) {
    const order = onlyPoints(b.order); part(t.cr.skillOrder, order ? [order.split('').join(' ')] : []);
    part(t.talTree, b.tal.flatMap((side, i) => (side === null ? [] : [`${10 + 5 * i}: ${(b.names?.tal[i] ?? hero.tal[i]?.[side])?.[lang] ?? ''}`])));
    for (const p of PHASES) part(t.cr.phase[p], counted(b.items[p]).map(([k, q]) => `${item(k)}${q > 1 ? ` x${q}` : ''}`));
    part(t.fx.mine.shown, AGHS.flatMap((k) => { const x = b.aghs?.[k]; return x ? [`${items[k === 'shard' ? 'aghanims_shard' : 'ultimate_scepter']?.[lang] ?? k}: ${t.fx.mine.said[x.buy]}${x.why ? `. ${x.why}` : ''}`] : []; }));
    part(t.ne.mine.shown, (b.neu ?? []).flatMap((x, i) => (x.l.length ? [`${t.ne.tier(i + 1)}: ${x.l.map((k) => b.names?.neu?.[k]?.[lang] ?? k).join(', ')}${x.why ? `. ${x.why}` : ''}`] : [])));
    part(t.va.shown, (b.swaps ?? []).map((s) => `${t.va.kind[s.k]}: ${s.k === 'item' ? item(s.x) : s.k === 'tal' ? hero.tal[Number(s.x[0])]?.[Number(s.x[1])]?.[lang] ?? s.x : `${hero.ab.find((a) => a.key === s.x)?.[lang] ?? s.x} (${s.x})`}. ${t.va.whom}: ${s.vs.map((w) => (typeof w === 'number' ? heroes.find((h) => h.id === w)?.name ?? '' : t.va.when[w])).join(', ')}${s.why ? `. ${s.why}` : ''}`));
  }
  return `${out.join('\n')}\n`;
}
