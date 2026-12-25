import { useEffect, useState } from 'react';

/** Whether the browser has a connection. */
export function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const read = () => setOn(navigator.onLine !== false); read();
    window.addEventListener('online', read); window.addEventListener('offline', read);
    return () => { window.removeEventListener('online', read); window.removeEventListener('offline', read); };
  }, []);
  return on;
}
/** Lets the browser version open without a connection. In the installed app everything is on the phone already. */
export function keepOffline() {
  if (!('serviceWorker' in navigator) || !window.isSecureContext || window.top !== window.self || !process.env.EXPO_PUBLIC_API_URL) return;
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

/** The program a page of the site names. It changes with every new version. */
export const programOf = (page: string) => /\/_expo\/static\/js\/web\/index-[\w-]+\.js/.exec(page)?.[0] ?? null;
const FIELD = 'input, textarea';
/** Whether a reload could lose something: on the editor and the pages of an email link, with the cursor in a field, with anything written, or while we wait for the code of their email. */
export const writing = (page: string | undefined, cursor: boolean, fields: { value: string; code: boolean }[]) => ['write', 'verify', 'reset'].includes(page ?? '') || cursor || fields.some((f) => f.value !== '' || f.code);
let held = false;
/** While the panel looks at the game a reload would stop it in the middle of a match: the browser would ask for the screen again. */
export const hold = (on: boolean) => { held = on; };
export const isHeld = () => held;
const SEEN = 'lh.version', /** After this long the person is already reading: a reload would be in the way. It waits until they come back again. */ QUICK = 8000, OFTEN = 60_000;
/**
 * An app left open in the background keeps the version it was opened with, for days on a phone. On coming back to it, it asks the site which
 * version there is and opens the new one. Never while somebody writes, and never twice for the same version.
 */
export function followNew() {
  if (typeof document === 'undefined' || !process.env.EXPO_PUBLIC_API_URL) return () => {};
  const mine = programOf(Array.from(document.scripts, (x) => x.src).join(' ')); if (!mine) return () => {}; let last = Date.now(), next: string | null = null;
  const busy = () => writing((history.state as { stack?: { k: string }[] } | null)?.stack?.at(-1)?.k, !!document.activeElement?.matches(FIELD), Array.from(document.querySelectorAll<HTMLInputElement>(FIELD), (x) => ({ value: x.value ?? '', code: x.autocomplete === 'one-time-code' })));
  const swap = () => { if (!next || held || busy()) return; try { if (sessionStorage.getItem(SEEN) === next) return; sessionStorage.setItem(SEEN, next); } catch { return; } location.reload(); };
  const back = async () => {
    if (document.visibilityState !== 'visible') return; if (next) return swap(); const at = Date.now(); if (at - last < OFTEN) return; last = at;
    try { const r = await fetch('/', { cache: 'no-store' }), p = r.ok ? programOf(await r.text()) : null; if (p && p !== mine) { next = p; if (Date.now() - at < QUICK && document.visibilityState === 'visible') swap(); } } catch { /* Without a connection there is nothing newer to open. */ }
  };
  document.addEventListener('visibilitychange', back); return () => document.removeEventListener('visibilitychange', back);
}
