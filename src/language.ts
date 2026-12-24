import type { Lang } from './types';

/** The language on screen, for the few places outside of the app's store. The page itself says it too, for screen readers and translators. */
export let language: Lang = typeof document !== 'undefined' && document.documentElement?.lang === 'en' ? 'en' : 'es';
export function setLanguage(l: Lang) { language = l; if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = l; }

/** The language an address asks for, with ?lang=es or ?lang=en. */
export const askedIn = (url: string): Lang | null => { const x = /[?&]lang=(es|en)(?=[&#]|$)/.exec(url); return x ? (x[1] as Lang) : null; };
/** An address without its language: what is left is the page's own. */
export const noLang = (url: string) => { const [, path, query = '', hash = ''] = /^([^?#]*)(?:\?([^#]*))?(#.*)?$/.exec(url)!, q = query.split('&').filter((x) => x && !/^lang=/.test(x)); return `${path}${q.length ? `?${q.join('&')}` : ''}${hash}`; };
/** The same address with its language, so whoever opens the link reads it in the one it was shared in. */
export const withLang = (url: string, l: Lang = language) => { const [, path, query = '', hash = ''] = /^([^?#]*)(?:\?([^#]*))?(#.*)?$/.exec(noLang(url))!; return `${path}?${query ? `${query}&` : ''}lang=${l}${hash}`; };
