import type { Lang } from './types';

/** The language on screen, for the few places outside of the app's store. The page itself says it too, for screen readers and translators. */
export let language: Lang = typeof document !== 'undefined' && document.documentElement?.lang === 'en' ? 'en' : 'es';
export function setLanguage(l: Lang) { language = l; if (typeof document !== 'undefined' && document.documentElement) document.documentElement.lang = l; }
