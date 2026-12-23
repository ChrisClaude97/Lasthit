import { createContext, useContext } from 'react';
import { DOCS, type Doc } from './legal';

export type Page =
  | { k: 'hero'; id: number } | { k: 'guides'; hero: number } | { k: 'guide'; id: number } | { k: 'user'; name: string }
  | { k: 'write'; id?: number; hero?: number } | { k: 'account'; join?: boolean } | { k: 'mine' } | { k: 'notices' } | { k: 'owner' } | { k: 'following' } | { k: 'patch'; hero?: number } | { k: 'settings' } | { k: 'compare'; a: number; b?: number }
  | { k: 'learn'; card?: string } | { k: 'timers' } | { k: 'news' } | { k: 'map' } | { k: 'feedback'; kind: 'error' | 'idea'; about?: { hero?: number; tab?: number } } | { k: 'invite' } | { k: 'invited'; name: string } | { k: 'legal'; doc: Doc };
export interface Nav { go: (p: Page) => void; back: () => void; replace: (p: Page) => void }
export const NavContext = createContext<Nav>({ go: () => {}, back: () => {}, replace: () => {} });
export const useNav = () => useContext(NavContext);
/** Whether the page is the one on screen. Pages underneath stay mounted. */
export const ShownContext = createContext(true);
export const useShown = () => useContext(ShownContext);
/** /i/name (an invitation), /timers, /learn, /news, /privacy and the other legal texts, /g/12, /u/name, /patch, /patch/2 (with that hero open), /notices, /mine and lasthit://g/12 open the same page. */
export function pageOf(url: string | null | undefined): Page | null {
  if (/(?:^|\/)patch\/?(?:[?#].*)?$/.test(url ?? '')) return { k: 'patch' };
  const s = /(?:^|\/)(?:patch\/(\d{1,4})|(notices|mine|timers|learn|news))\/?(?:[?#].*)?$/.exec(url ?? ''); if (s) return s[1] ? { k: 'patch', hero: Number(s[1]) } : { k: s[2] as 'notices' };
  const d = /(?:^|\/)(about|terms|privacy|rules)\/?(?:[?#].*)?$/.exec(url ?? ''); if (d) return { k: 'legal', doc: DOCS.find((x) => x === d[1])! };
  const m = /(?:^|\/)(g|u|i)\/([^/?#]+)\/?(?:[?#].*)?$/.exec(url ?? ''); if (!m) return null;
  if (m[1] === 'g') return /^\d{1,9}$/.test(m[2]) ? { k: 'guide', id: Number(m[2]) } : null;
  try { return { k: m[1] === 'i' ? 'invited' : 'user', name: decodeURIComponent(m[2]) }; } catch { return null; }
}
