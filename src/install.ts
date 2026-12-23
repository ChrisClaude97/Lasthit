/** Putting LastHit on the home screen: what this browser can do, and whether it's already there. */
import { useSyncExternalStore } from 'react';
import { API_URL } from './config';

/** `ask`: the browser has its own question ready. `inside`: a browser inside another app, where it can't be done. */
export type How = 'ask' | 'iphone' | 'android' | 'computer' | 'inside';
type Ask = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
const ON = !!API_URL && typeof window !== 'undefined' && window.top === window.self, KEY = 'lh.installed';
export const IPHONE = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
/** Opened from the home screen. */
export const STANDALONE = ON && (window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);
const INSIDE = ON && /Instagram|FBAN|FBAV|FB_IAB|musical_ly|Bytedance|TikTok|Snapchat|Line\/|; wv\)|Twitter/i.test(navigator.userAgent);
let ready: Ask | null = null, done = false; const heard = new Set<() => void>(), tell = () => heard.forEach((f) => f());
if (ON) {
  try { done = localStorage.getItem(KEY) === '1'; } catch { /* Private window. */ }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ready = e as Ask; done = false; tell(); });
  window.addEventListener('appinstalled', () => { ready = null; finish(); });
}
function finish() { done = true; try { localStorage.setItem(KEY, '1'); } catch { /* Private window. */ } tell(); }
const how = (): How | null => (!ON || STANDALONE || done ? null : ready ? 'ask' : INSIDE ? 'inside' : IPHONE ? 'iphone' : /Android/.test(navigator.userAgent) ? 'android' : 'computer');
/** Null when there is nothing to do. */
export const useInstall = () => useSyncExternalStore((f) => { heard.add(f); return () => { heard.delete(f); }; }, how, how);
/** Shows the browser's own question. */
export async function install() { const x = ready; if (!x) return; ready = null; await x.prompt(); if ((await x.userChoice).outcome === 'accepted') finish(); else tell(); }
export const already = finish;
