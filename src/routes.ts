/** Every page of LastHit and its address. No React here: the server reads it too, to know which addresses lead nowhere. */
import { DOCS, type Doc } from './legal';

/** The tabs of the live panel, as they are written in its address: /panel/overlay. */
export const PANEL = { game: 'match', draft: 'draft', lane: 'lane', buy: 'buy', farm: 'farm', keys: 'keys', over: 'overlay', tips: 'tips', picks: 'picks', build: 'items', foes: 'rivals', neutral: 'neutral', alerts: 'alerts', you: 'you' } as const;
export type PanelTab = keyof typeof PANEL;
export const panelTab = (x: string): PanelTab | undefined => (Object.keys(PANEL) as PanelTab[]).find((k) => PANEL[k] === x);
export type Page =
  | { k: 'hero'; id: number; /** The position its guide opens in. */ pos?: number } | { k: 'guides'; hero: number } | { k: 'guide'; id: number } | { k: 'user'; name: string }
  | { k: 'write'; id?: number; hero?: number } | { k: 'account'; join?: boolean; /** The hero of a guide written without an account: once in, it is published. */ hero?: number; /** They were doing something that needs the account: once in, back to it. Otherwise they stay on their profile. */ act?: boolean } | { k: 'manage' } | { k: 'picks' } | { k: 'verify'; token?: string } | { k: 'reset'; token?: string } | { k: 'install' } | { k: 'mine' } | { k: 'notices' } | { k: 'owner' } | { k: 'following' } | { k: 'patch'; hero?: number } | { k: 'settings' } | { k: 'draft'; /** Comparing two heroes lives inside Selection, opened with these two. */ a?: number; b?: number; /** The position both are compared in. Without it, each one in its own. */ pos?: number; /** The first heroes of the list they came from, to offer them. */ list?: number[] }
  | { k: 'summary' } | { k: 'midway' } | { k: 'learn'; card?: string } | { k: 'items'; /** One item by its key, or a group of them ('neutral'). */ of?: string } | { k: 'panel'; /** The tab it opens on. */ tab?: PanelTab } | { k: 'news' } | { k: 'tiers'; pos?: number } | { k: 'map'; tab?: number; plan?: 0 | 2; /** 1: sentries. */ kind?: 0 | 1 } | { k: 'feedback'; kind: 'error' | 'idea'; about?: { hero?: number; tab?: number } } | { k: 'invite' } | { k: 'invited'; name: string } | { k: 'legal'; doc: Doc }
  | { k: 'lost'; /** The address as they opened it. */ at: string; /** What it said where the name of a hero goes. */ hero?: string };
const PLAIN = ['midway', 'notices', 'mine', 'panel', 'learn', 'news', 'settings', 'account', 'install', 'patch', 'summary', 'following', 'picks', 'manage', 'owner', 'invite', 'write', 'map', 'items', 'tiers'] as const;
/** The groups of the list of items. Which one is open goes after /items, written by the page itself. */
export const GROUPS = ['all', 'use', 'one', 'up', 'part', 'neutral', 'drop'] as const;
export const isGroup = (k?: string): k is (typeof GROUPS)[number] => GROUPS.some((x) => x === k);
/** The address of each section of the menu, in its order. */
export const TABS = ['/', '/heroes', '/creators', '/draft', '/map', '/data'];
/** The section behind an address. The front page when it is none of them. */
export const tabOf = (path: string) => Math.max(0, TABS.indexOf(path.replace(/\/+$/, '') || '/'));
/** The live panel is a button of the bar too, after the sections: it is a page, so it has no place among them. */
export const PANEL_AT = 6;
/** The section of the menu a page belongs to, or none (-1): the patch, the settings, the account, learning or the legal texts are not inside any section, so none is lit. */
export function sectionOf(p: Page): number {
  switch (p.k) {
    case 'hero': case 'tiers': return 1;
    case 'guides': case 'guide': case 'user': case 'write': case 'mine': case 'following': case 'owner': return 2;
    case 'map': return 4;
    case 'draft': return 3; // Comparing is a part of Selection, never a page of its own.
    case 'panel': return PANEL_AT;
    default: return -1;
  }
}
/** The one lit in the menu: the page on screen, and nothing else. Wherever a comparison was opened from, Selection is the one lit. */
export const litOf = (stack: Page[], tab: number): number => (stack.length ? sectionOf(stack[stack.length - 1]) : tab);
export interface Named { id: number; key: string; name?: string }
/** A hero in an address, by the name everybody reads: /h/necrophos and not /h/necrolyte, the name inside the game files. */
export const slugOf = (h: Named) => (h.name ? h.name.toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') : h.key);
/** The hero a word of an address means: its name, the name inside the game files (the old links), and either of them written with dashes, spaces or capitals. */
export const heroAt = <T extends Named>(word: string | undefined, heroes: T[]): T | undefined => {
  if (!word) return undefined; let x = word; try { x = decodeURIComponent(word); } catch { /* It stays as it came. */ }
  const bare = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ''), b = bare(x);
  return heroes.find((h) => h.key === x || slugOf(h) === x) ?? (b ? heroes.find((h) => bare(h.key) === b || bare(slugOf(h)) === b) : undefined);
};
/** The page behind an address: a guide (/g/12), a hero (/h/invoker, and /h/invoker/items for one of its tabs), a new guide (/write/invoker), the guides of a hero (/creators/invoker), two heroes side by side (/compare/invoker/pudge), a creator (/u/name), an invitation (/i/name), the links in our emails, /patch/2 (with that hero open), the legal texts and the plain pages. */
export function pageOf(url: string | null | undefined, heroes: Named[] = []): Page | null {
  const [, path, token] = /^([^?#]*)(?:\?[^#]*)?(?:#token=([\w-]+))?/.exec(url ?? '')!, parts = path.replace(/\/+$/, '').split('/'), last = parts[parts.length - 1], kind = parts[parts.length - 2];
  if (kind === 'g') return /^\d{1,9}$/.test(last) ? { k: 'guide', id: Number(last) } : null;
  const hero = (k: string) => heroAt(k, heroes)?.id, h = parts.lastIndexOf('h');
  if (h >= 0 && parts.length > h + 1 && parts.length <= h + 3) { const id = hero(parts[h + 1]); return id ? { k: 'hero', id } : null; }
  if (kind === 'write') { const id = hero(last); return id ? { k: 'write', hero: id } : { k: 'write' }; }
  if (kind === 'edit') return /^\d{1,9}$/.test(last) ? { k: 'write', id: Number(last) } : null;
  // The live panel hangs from Creators in the menu, and people type it that way.
  const c = parts.lastIndexOf('creators'); if (c >= 0 && parts[c + 1] === 'panel') { const tab = parts[c + 2] ? panelTab(parts[c + 2]) : undefined; return parts.length === c + 2 ? { k: 'panel' } : tab && parts.length === c + 3 ? { k: 'panel', tab } : null; }
  if (kind === 'creators') { const id = hero(last); return id ? { k: 'guides', hero: id } : null; }
  if (kind === 'items') return isGroup(last) ? { k: 'items' } : /^[a-z0-9_@]{2,60}$/.test(last) ? { k: 'items', of: last } : null;
  if (kind === 'learn' && last === 'words') return { k: 'learn' };
  if (kind === 'panel') { const tab = panelTab(last); return tab ? { k: 'panel', tab } : null; }
  if (kind === 'feedback') return last === 'error' || last === 'idea' ? { k: 'feedback', kind: last } : null;
  const at = parts.lastIndexOf('compare');
  if (last === 'compare' && heroes[0]) return { k: 'draft', a: heroes[0].id };
  if (at >= 0 && parts.length > at + 1) { const [a, b] = parts.slice(at + 1, at + 3).map(hero); return a ? { k: 'draft', a, ...(b && b !== a ? { b } : {}) } : null; }
  if (kind === 'patch' && /^\d{1,4}$/.test(last)) return { k: 'patch', hero: Number(last) };
  if (kind === 'u' || kind === 'i') { try { return last ? { k: kind === 'i' ? 'invited' : 'user', name: decodeURIComponent(last) } : null; } catch { return null; } }
  if (last === 'verify' || last === 'reset') return { k: last, ...(token ? { token } : {}) };
  // The clock lives in the live panel since December 24. Its old address still opens it.
  if (last === 'timers') return { k: 'panel' };
  const doc = DOCS.find((x) => x === last); if (doc) return { k: 'legal', doc };
  // The map is a section: its address opens the section, not a page on top of another.
  const p = PLAIN.find((x) => x === last && x !== 'map'); return p ? { k: p } : null;
}
/** An address that leads nowhere: a page that says so instead of the front one, with the word where a hero's name goes. Nothing when the address is good. */
export function lostOf(url: string | null | undefined, heroes: Named[]): Extract<Page, { k: 'lost' }> | null {
  let path = '/'; try { path = new URL(url ?? '/', 'https://lasthit.invalid').pathname.replace(/\/+$/, '') || '/'; } catch { return null; }
  if (pageOf(path, heroes) || TABS.includes(path) || path === '/index.html') return null;
  const word = /^\/(?:h|creators|compare)\/([^/]{1,60})/.exec(path)?.[1]; let hero = word; try { hero = word && decodeURIComponent(word); } catch { /* It stays as it came. */ }
  if (heroAt(hero, heroes)) hero = undefined;
  return { k: 'lost', at: path, ...(hero ? { hero } : {}) };
}
/** The other way round. Pages without an address of their own stay on the front one. */
export function addressOf(p: Page | undefined, heroes: Named[]): string {
  switch (p?.k) {
    case 'guide': return `/g/${p.id}`; case 'user': return `/u/${encodeURIComponent(p.name)}`; case 'invited': return `/i/${encodeURIComponent(p.name)}`; case 'legal': return `/${p.doc}`;
    case 'hero': { const h = heroes.find((x) => x.id === p.id); return h ? `/h/${slugOf(h)}` : '/'; }
    case 'draft': return '/draft';
    case 'guides': { const h = heroes.find((x) => x.id === p.hero); return h ? `/creators/${slugOf(h)}` : '/creators'; }
    case 'write': { const h = heroes.find((x) => x.id === p.hero); return p.id ? `/edit/${p.id}` : h ? `/write/${slugOf(h)}` : '/write'; }
    case 'items': return p.of && !isGroup(p.of) ? `/items/${p.of}` : '/items';
    case 'feedback': return `/feedback/${p.kind}`;
    case 'patch': return p.hero ? `/patch/${p.hero}` : '/patch';
    case 'verify': case 'reset': return `/${p.k}`; case 'lost': return p.at;
    default: return PLAIN.find((x) => x === p?.k) ? `/${p!.k}` : '/';
  }
}
/** The whole link of a page: its address, and the position when it is a hero's guide or a comparison in one of them. */
export const linkOf = (p: Page, heroes: Named[]) => {
  if (p.k === 'draft') { const [a, b] = [p.a, p.b].map((id) => { const h = heroes.find((x) => x.id === id); return h && slugOf(h); }); return `/draft${a ? `?compare=${a}${b ? `,${b}` : ''}${p.pos ? `&pos=${p.pos}` : ''}` : ''}`; }
  return `${addressOf(p, heroes)}${p.k === 'panel' && p.tab ? `/${PANEL[p.tab]}` : ''}${(p.k === 'hero' || p.k === 'tiers') && p.pos ? `?pos=${p.pos}` : ''}`;
};
/** The tabs of a hero as they are written in its address. Their numbers never change: reports sent before keep the tab they talked about. */
export const SLUGS = ['', 'skills', 'items', 'situational', 'combos', 'lane', 'farm', 'map', 'counters', 'guides', 'matches'];
/** The order they have on the screen. */
export const TAB_ORDER = [0, 1, 2, 10, 3, 4, 5, 6, 7, 8, 9];
/** "?foes=axe,pudge&pos=2", leaving out what is empty. */
export const asQuery = (x: Record<string, string | number | undefined | null | false>) => { const l = Object.entries(x).filter(([, v]) => v !== undefined && v !== null && v !== false && v !== ''); return l.length ? `?${l.map(([k, v]) => `${k}=${encodeURIComponent(String(v)).replace(/%2C/g, ',')}`).join('&')}` : ''; };
export const fromQuery = (view: string) => { const q = new URLSearchParams(view.split('?')[1] ?? ''); return (k: string) => q.get(k) ?? ''; };
