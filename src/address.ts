/** On the web, the browser's address and its back button follow the pages of LastHit. Every page that can be shared has its own address. */
import { useEffect, useRef } from 'react';
import { API_URL } from './config';
import { addressOf, pageOf, type Page } from './nav';
import { heroById, heroes } from './store';

export interface Spot { stack: Page[]; tab: number }
interface Kept extends Spot { lh: 1; depth: number }
/** Not in the preview, where the page lives inside another one. */
const ON = !!API_URL && typeof window !== 'undefined' && window.top === window.self;
const kept = () => { const x = history.state as Kept | null; return x?.lh ? x : null; };
/** What was open before a reload, or the page of the link they opened. A link in an email always wins. */
export function first(): Spot {
  if (!ON) return { stack: [], tab: 0 };
  const page = pageOf(location.href, heroes), was = kept(); if (was && !(page && 'token' in page)) return { stack: was.stack.map((x) => ((x.k as string) === 'timers' ? { k: 'panel' } : x)), tab: was.tab };
  // The summary belongs to the profile, and Steam sends people back to it: the arrow goes to the profile.
  return { stack: !page ? [] : page.k === 'summary' ? [{ k: 'account' }, page] : [page], tab: 0 };
}
/** The secret of an email link never stays in the browser's history. */
const bare = (p: Page): Page => (p.k === 'verify' || p.k === 'reset' ? { k: p.k } : p), text = (x: Spot) => JSON.stringify([x.stack.map(bare), x.tab]);
export function useAddress({ stack, tab }: Spot, put: (x: Spot) => void) {
  const begun = useRef(false);
  useEffect(() => {
    if (!ON) return;
    const now = kept(), top = stack[stack.length - 1], url = addressOf(top, heroes), name = (id?: number) => (id ? heroById.get(id)?.name : undefined), hero = top?.k === 'hero' ? name(top.id) : top?.k === 'compare' ? [name(top.a), name(top.b)].filter(Boolean).join(' / ') : null;
    document.title = hero ? `${hero} | LastHit` : 'LastHit';
    if (now && begun.current && text(now) === text({ stack, tab })) return;
    const next = { lh: 1, stack: stack.map(bare), tab }, more = begun.current && now && (stack.length > now.stack.length || tab !== now.tab); begun.current = true;
    try { if (more) history.pushState({ ...next, depth: now.depth + 1 }, '', url); else history.replaceState({ ...next, depth: now?.depth ?? 0 }, '', url); } catch { /* The app works the same without it. */ }
  }, [stack, tab]);
  useEffect(() => {
    if (!ON) return;
    const back = () => { const x = kept(); if (x) put({ stack: x.stack, tab: x.tab }); else { const p = pageOf(location.href, heroes); put({ stack: p ? [p] : [], tab: 0 }); } };
    window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back);
  }, [put]);
}
/** The arrow in the app and the browser's own do the same. False when there is nothing of ours to go back to. */
export function goBack() { if (!ON || !(kept()?.depth)) return false; history.back(); return true; }
/** Whether the first page already came from the address. */
export const READS = ON;
