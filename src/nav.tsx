import { createContext, useContext } from 'react';
import { DOCS, type Doc } from './legal';

export type Page =
  | { k: 'hero'; id: number } | { k: 'guides'; hero: number } | { k: 'guide'; id: number } | { k: 'user'; name: string }
  | { k: 'write'; id?: number; hero?: number } | { k: 'account'; join?: boolean; /** They were doing something that needs the account: once in, back to it. Otherwise they stay on their profile. */ act?: boolean } | { k: 'manage' } | { k: 'picks' } | { k: 'verify'; token?: string } | { k: 'reset'; token?: string } | { k: 'install' } | { k: 'mine' } | { k: 'notices' } | { k: 'owner' } | { k: 'following' } | { k: 'patch'; hero?: number } | { k: 'settings' } | { k: 'compare'; a: number; b?: number }
  | { k: 'summary' } | { k: 'learn'; card?: string } | { k: 'panel' } | { k: 'news' } | { k: 'map'; tab?: number; plan?: 0 | 2 } | { k: 'feedback'; kind: 'error' | 'idea'; about?: { hero?: number; tab?: number } } | { k: 'invite' } | { k: 'invited'; name: string } | { k: 'legal'; doc: Doc };
export interface Nav { go: (p: Page) => void; back: () => void; replace: (p: Page) => void; /** Leaves this page for that one, without opening it twice when it is right underneath. */ settle: (p: Page) => void }
export const NavContext = createContext<Nav>({ go: () => {}, back: () => {}, replace: () => {}, settle: () => {} });
export const useNav = () => useContext(NavContext);
/** Whether the page is the one on screen. Pages underneath stay mounted. */
export const ShownContext = createContext(true);
export const useShown = () => useContext(ShownContext);
/** Whether the first thing on screen is the way in. Nobody signed in: always, unless they chose to go on without an account on this device. Who was in the last time waits for the server's answer inside the guide, so a slow server never looks like a closed session. */
export const atTheDoor = (x: { inside: boolean; door?: 'in' | 'guest'; server: 'wait' | 'ok' | 'fail' }) => !x.inside && x.door !== 'guest' && (x.server === 'ok' || x.door !== 'in');
const PLAIN = ['notices', 'mine', 'panel', 'learn', 'news', 'settings', 'account', 'install', 'patch', 'summary'] as const;
/** The tab of the bottom menu a page belongs to. There is always one: what isn't about heroes, guides, the map or the numbers (settings, notices, the account, learning, the clock, legal texts) opens from Home and is lit there. */
export function sectionOf(p: Page): number {
  switch (p.k) {
    case 'hero': case 'compare': return 1;
    case 'guides': case 'guide': case 'user': case 'write': case 'mine': case 'following': case 'owner': return 2;
    case 'map': return 4;
    case 'patch': return 5;
    default: return 0;
  }
}
/** The page behind an address: a guide (/g/12), a hero (/h/invoker), two heroes side by side (/compare/invoker/pudge), a creator (/u/name), an invitation (/i/name), the links in our emails, /patch/2 (with that hero open), the legal texts and the plain pages. */
export function pageOf(url: string | null | undefined, heroes: { id: number; key: string }[] = []): Page | null {
  const [, path, token] = /^([^?#]*)(?:\?[^#]*)?(?:#token=([\w-]+))?/.exec(url ?? '')!, parts = path.replace(/\/+$/, '').split('/'), last = parts[parts.length - 1], kind = parts[parts.length - 2];
  if (kind === 'g') return /^\d{1,9}$/.test(last) ? { k: 'guide', id: Number(last) } : null;
  if (kind === 'h') { const h = heroes.find((x) => x.key === last); return h ? { k: 'hero', id: h.id } : null; }
  const at = parts.lastIndexOf('compare');
  if (at >= 0 && parts.length > at + 1) { const [a, b] = parts.slice(at + 1, at + 3).map((k) => heroes.find((x) => x.key === k)?.id); return a ? { k: 'compare', a, ...(b && b !== a ? { b } : {}) } : null; }
  if (kind === 'patch' && /^\d{1,4}$/.test(last)) return { k: 'patch', hero: Number(last) };
  if (kind === 'u' || kind === 'i') { try { return last ? { k: kind === 'i' ? 'invited' : 'user', name: decodeURIComponent(last) } : null; } catch { return null; } }
  if (last === 'verify' || last === 'reset') return { k: last, ...(token ? { token } : {}) };
  // The clock lives in the live panel since December 24. Its old address still opens it.
  if (last === 'timers') return { k: 'panel' };
  const doc = DOCS.find((x) => x === last); if (doc) return { k: 'legal', doc };
  const p = PLAIN.find((x) => x === last); return p ? { k: p } : null;
}
/** The other way round. Pages without an address of their own stay on the front one. */
export function addressOf(p: Page | undefined, heroes: { id: number; key: string }[]): string {
  switch (p?.k) {
    case 'guide': return `/g/${p.id}`; case 'user': return `/u/${encodeURIComponent(p.name)}`; case 'invited': return `/i/${encodeURIComponent(p.name)}`; case 'legal': return `/${p.doc}`;
    case 'hero': { const h = heroes.find((x) => x.id === p.id); return h ? `/h/${h.key}` : '/'; }
    case 'compare': { const [a, b] = [p.a, p.b].map((id) => heroes.find((x) => x.id === id)?.key); return a ? `/compare/${a}${b ? `/${b}` : ''}` : '/'; }
    case 'patch': return p.hero ? `/patch/${p.hero}` : '/patch';
    case 'verify': case 'reset': return `/${p.k}`;
    default: return PLAIN.find((x) => x === p?.k) ? `/${p!.k}` : '/';
  }
}
