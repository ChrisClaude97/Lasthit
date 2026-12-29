/** On the web, the browser's address and its back button follow the pages of LastHit. Every page and every section has its own address and its own title. */
import { useEffect, useRef } from 'react';
import { API_URL, APP_NAME } from './config';
import { addressOf, lostOf, pageOf, TABS, tabOf, useShown, type Page } from './nav';
import { noLang, withLang } from './language';
import { heroes, useStore } from './store';

export interface Spot { stack: Page[]; tab: number }
interface Kept extends Spot { lh: 1; depth: number }
/** Not in the preview, where the page lives inside another one. */
const ON = !!API_URL && typeof window !== 'undefined' && window.top === window.self;
const kept = () => { const x = history.state as Kept | null; return x?.lh ? x : null; };
/** What a page shows inside, after its own address: the tab of a hero (/h/axe/items), the picks of a draft (/draft?foes=axe). Whoever draws the page keeps it here, so the link always opens what is on screen. */
const views = new Map<string, string>(); let at = '/';
const baseOf = ({ stack, tab }: Spot) => (stack.length ? addressOf(stack[stack.length - 1], heroes) : TABS[tab] ?? '/');
const rest = (base: string) => {
  const path = location.pathname; if (base === '/') return ''; if (path === base || path.startsWith(`${base}/`)) return noLang(path + location.search).slice(base.length);
  // An old link (/h/necrolyte/items) opens the same page as today's (/h/necrophos/items): what comes after the hero is kept.
  if (addressOf(pageOf(path, heroes) ?? undefined, heroes) !== base) return '';
  const [own, ask] = noLang(path + location.search).split('?'), more = own.split('/').slice(base.split('/').length).join('/'); return `${more ? `/${more}` : ''}${ask ? `?${ask}` : ''}`;
};
/** What the address says a page has to open with. Empty when the page opens from inside LastHit. */
export const viewAt = (base: string) => (ON ? rest(base) : '');
export function useView(base: string, now: string) {
  const shown = useShown(), { lang } = useStore();
  useEffect(() => { if (!ON || !shown) return; views.set(base, now); const url = withLang(base + now, lang); if (at === base && location.pathname + location.search !== url) try { history.replaceState(history.state, '', url); } catch { /* The page works the same without it. */ } }, [base, now, shown, lang]);
  useEffect(() => () => { views.delete(base); }, [base]);
}
/** The name on the browser's tab, of the page on screen. */
export function useTitle(title: string) { const shown = useShown(); useEffect(() => { if (ON && shown) document.title = title ? `${title} | ${APP_NAME}` : APP_NAME; }, [title, shown]); }
/** What was open before a reload, or the page of the link they opened. A link in an email always wins. */
export function first(): Spot {
  if (!ON) return { stack: [], tab: 0 };
  const page = pageOf(location.href, heroes) ?? lostOf(location.href, heroes), was = kept();
  // After a reload the address says the position on screen: the one the page was opened with may be older.
  const spot: Spot = was && !(page && 'token' in page) ? { stack: was.stack.map((x, i) => ((x.k as string) === 'timers' ? { k: 'panel' } : x.k === 'hero' && i === was.stack.length - 1 ? { k: 'hero', id: x.id } : x.k === 'panel' && i === was.stack.length - 1 ? { k: 'panel' } : x)), tab: was.tab }
  // The summary belongs to the profile, and Steam sends people back to it: the arrow goes to the profile.
    : { stack: !page ? [] : page.k === 'summary' ? [{ k: 'account' }, page] : [page], tab: page ? 0 : tabOf(location.pathname) };
  const base = baseOf(spot), more = rest(base); if (more) views.set(base, more); return spot;
}
/** The secret of an email link never stays in the browser's history. */
const bare = (p: Page): Page => (p.k === 'verify' || p.k === 'reset' ? { k: p.k } : p), text = (x: Spot) => JSON.stringify([x.stack.map(bare), x.tab]);
export function useAddress({ stack, tab }: Spot, put: (x: Spot) => void) {
  const begun = useRef(false), { lang, loaded } = useStore();
  useEffect(() => {
    // Not before knowing the language they chose: the address says it, always, so a link copied from here opens in it.
    if (!ON || !loaded) return;
    const now = kept(); at = baseOf({ stack, tab }); const url = withLang(at + (views.get(at) ?? ''), lang);
    if (now && begun.current && text(now) === text({ stack, tab })) { if (location.pathname + location.search !== url) try { history.replaceState(history.state, '', url); } catch { /* The app works the same without it. */ } return; }
    const next = { lh: 1, stack: stack.map(bare), tab }, more = begun.current && now && (stack.length > now.stack.length || tab !== now.tab); begun.current = true;
    try { if (more) history.pushState({ ...next, depth: now.depth + 1 }, '', url); else history.replaceState({ ...next, depth: now?.depth ?? 0 }, '', url); } catch { /* The app works the same without it. */ }
  }, [stack, tab, lang, loaded]);
  useEffect(() => {
    if (!ON) return;
    const back = () => { const x = kept(); if (x) put({ stack: x.stack, tab: x.tab }); else { const p = pageOf(location.href, heroes) ?? lostOf(location.href, heroes); put({ stack: p ? [p] : [], tab: p ? 0 : tabOf(location.pathname) }); } };
    window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back);
  }, [put]);
}
/** The arrow in the app and the browser's own do the same. False when there is nothing of ours to go back to. */
export function goBack() { if (!ON || !(kept()?.depth)) return false; history.back(); return true; }
/** Whether the first page already came from the address. */
export const READS = ON;
