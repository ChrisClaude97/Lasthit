/**
 * Two ways of seeing the game, both only the strip at the top of the screen and a piece of the bottom one:
 * the browser's own "share your screen", and the LastHit program for Windows, which also hears the keys while Dota 2 is in front.
 * Nothing of what is seen leaves the computer.
 */
import type { Frame } from './see';
import { Grey, type Pic } from './see';

/** Measures of the two pieces on a screen 1080 dots tall: half its width, and from where to where. */
export const TOP = { half: 500, y: 0, h: 90 }, LOW = { half: 240, y: 900, h: 120 };
export interface Shot { at: number; pic: Pic; top: Frame; low: Frame | null }
export interface Eye { /** null: nothing to see right now. */ look(low: boolean): Promise<Shot | null>; stop(): void; /** They picked a page of the browser, not the game. */ page?: boolean }
/** Why there is nothing to look at: they closed the question, the computer doesn't let the browser, or it failed. */
export type No = 'closed' | 'system' | 'failed';
/** The Windows program. `v`: which one. */
export interface Host { v: string; eye: Eye; bind(keys: { id: string; vk: number; mod: number }[], done: (bad: string[]) => void): void; onKey(f: (id: string) => void): () => void; pin(on: boolean): void }

const frame = (pic: Pic, s: number, half: number, y: number): Frame => ({ g: new Grey(pic), s, cx: half * s, top: -y * s });
/** Bytes the program sends: blue, green, red and nothing, row by row. */
function unpack(b64: string, w: number, h: number): Pic { const s = atob(b64), data = new Uint8Array(w * h * 4); for (let i = 0; i < data.length; i += 4) { data[i] = s.charCodeAt(i + 2); data[i + 1] = s.charCodeAt(i + 1); data[i + 2] = s.charCodeAt(i); data[i + 3] = 255; } return { w, h, data }; }

interface Bridge { postMessage(x: unknown): void; addEventListener(k: 'message', f: (e: { data: unknown }) => void): void }
type Said = { k: 'hello'; v: string } | { k: 'bound'; bad: string[] } | { k: 'key'; id: string } | { k: 'shot'; n: number; seen: boolean; top?: string; low?: string };
function open(): Host | null {
  const b = typeof window === 'undefined' ? undefined : (window as unknown as { chrome?: { webview?: Bridge } }).chrome?.webview, v = /LastHitWindows\/([\d.]+)/.exec(typeof navigator === 'undefined' ? '' : navigator.userAgent)?.[1]; if (!b || !v) return null;
  const ears = new Set<(id: string) => void>(), waits = new Map<number, (x: Said & { k: 'shot' }) => void>(); let n = 0, bound: ((bad: string[]) => void) | null = null;
  b.addEventListener('message', (e) => { const x = e.data as Said; if (x.k === 'key') ears.forEach((f) => f(x.id)); else if (x.k === 'bound') bound?.(x.bad); else if (x.k === 'shot') { waits.get(x.n)?.(x); waits.delete(x.n); } });
  return {
    v, bind: (keys, done) => { bound = done; b.postMessage({ k: 'bind', keys }); }, onKey: (f) => { ears.add(f); return () => { ears.delete(f); }; }, pin: (on) => b.postMessage({ k: 'pin', on }),
    eye: {
      stop() {},
      look: (low) => new Promise((done) => {
        const id = ++n, late = setTimeout(() => { waits.delete(id); done(null); }, 4000);
        waits.set(id, (x) => { clearTimeout(late); if (!x.seen || !x.top) { done(null); return; } const pic = unpack(x.top, TOP.half * 2, TOP.h); done({ at: Date.now(), pic, top: frame(pic, 1, TOP.half, TOP.y), low: x.low ? frame(unpack(x.low, LOW.half * 2, LOW.h), 1, LOW.half, LOW.y) : null }); });
        b.postMessage({ k: 'look', n: id, low });
      }),
    },
  };
}
export const host: Host | null = open();
const media = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices;
/** A computer has a mouse. Phones either can't share the screen or can't show the game. */
export const KEYBOARD = typeof matchMedia !== 'undefined' && matchMedia('(any-pointer: fine)').matches;
export const canShare = !host && KEYBOARD && typeof (media as { getDisplayMedia?: unknown } | undefined)?.getDisplayMedia === 'function';

/** Asks the browser for the screen or the window with the game. `over`: they stopped sharing. */
export async function share(over: () => void): Promise<Eye | No> {
  let stream: MediaStream;
  try { stream = await media!.getDisplayMedia({ video: { frameRate: { ideal: 1, max: 2 }, displaySurface: 'monitor' }, audio: false, selfBrowserSurface: 'exclude', monitorTypeSurfaces: 'include' } as DisplayMediaStreamOptions); }
  catch (e) { const { name, message } = e as Error; console.warn('The screen was not shared', name, message); return name !== 'NotAllowedError' ? 'failed' : /system/i.test(message) ? 'system' : 'closed'; }
  const video = document.createElement('video'), track = stream.getVideoTracks()[0], canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true })!;
  video.muted = true; video.srcObject = stream; await video.play(); track.addEventListener('ended', over);
  const cut = (half: number, y: number, h: number): Pic | null => {
    // The game draws its bars by the height of the screen. Never bigger than 1080: more dots tell nothing new.
    const s = video.videoHeight / 1080, W = half * 2; if (!s) return null; canvas.width = W; canvas.height = h; pen.imageSmoothingQuality = 'high'; pen.drawImage(video, video.videoWidth / 2 - half * s, y * s, W * s, h * s, 0, 0, W, h); return { w: W, h, data: pen.getImageData(0, 0, W, h).data };
  };
  return {
    page: (track.getSettings() as { displaySurface?: string }).displaySurface === 'browser',
    stop() { track.removeEventListener('ended', over); stream.getTracks().forEach((t) => t.stop()); video.srcObject = null; },
    look: async (low) => { const pic = cut(TOP.half, TOP.y, TOP.h), b = low ? cut(LOW.half, LOW.y, LOW.h) : null; return pic ? { at: Date.now(), pic, top: frame(pic, 1, TOP.half, TOP.y), low: b ? frame(b, 1, LOW.half, LOW.y) : null } : null; },
  };
}
/** What was seen, as a picture for the person: it never leaves the page. */
export function show(p: Pic): string { const c = document.createElement('canvas'); c.width = p.w; c.height = p.h; c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(p.data), p.w, p.h), 0, 0); return c.toDataURL('image/jpeg', 0.7); }
/** Presses while this page is in front. The program hears them everywhere else. */
export function onKeys(f: (e: KeyboardEvent) => void) { if (typeof window === 'undefined') return () => {}; window.addEventListener('keydown', f, true); return () => window.removeEventListener('keydown', f, true); }
/** The marks come with the website, in a file of their own: only who uses the panel this way downloads them. */
export async function marksFile(): Promise<unknown> { const f = document.querySelector<HTMLMetaElement>('meta[name="lasthit-marks"]')?.content; if (!f) return null; const r = await fetch(f); return r.ok ? r.json() : null; }
