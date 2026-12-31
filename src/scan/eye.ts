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
/** The clock alone, for the short looks in between. */
export const CLOCK = 40;
export interface Eye { /** null: nothing to see right now. `clock`: only a small piece around the clock. */ look(low: boolean, clock?: boolean): Promise<Shot | null>; /** Whether it can look at the clock alone. */ quick?: boolean; stop(): void; /** They picked a page of the browser, not the game. */ page?: boolean }
/** Why there is nothing to look at: they closed the question, the computer doesn't let the browser, or it failed. */
export type No = 'closed' | 'system' | 'failed';
/** The Windows program. `v`: which one. */
export interface Host { v: string; eye: Eye; bind(keys: { id: string; vk: number; mod: number }[], done: (bad: string[]) => void): void; onKey(f: (id: string) => void): () => void; pin(on: boolean): void; /** From 1.4: whether it opens with Windows, and what broke the last time ("" for nothing). `on`: changes it. */ boot?(done: (x: { on: boolean; broke: string }) => void, on?: boolean): void; /** The transparent window over the game: from version 1.1. It only shows the picture it is given. */ over?: Over; /** From version 1.2, for the live tips: up to three small pieces of the game's window, and a second line over it. */ peek?(parts: readonly Part[]): Promise<(Pic | null)[] | null>; tips?: Over['paint']; /** From version 1.4: the chips under the portraits of the bar. */ bar?: Over['paint'] }
/** A rectangle of the game measured on a screen 1080 dots tall, from its middle or from its left edge. */
export interface Part { from: 'middle' | 'left'; x: number; y: number; w: number; h: number }
/** What the program tells about the game's window, in dots of the screen: its size, and whether it is there. From 1.1.1, also whether it is in front and whether Windows says that something has the whole screen for itself. */
export interface Game { w: number; h: number; on: boolean; front?: boolean; full?: boolean }
export interface Over { watch(game: (g: Game) => void, moved: (p: { x: number; y: number; w: number }) => void): () => void; /** From the top left corner of the game. null: nothing on the screen. */ paint(p: { png: string; x: number; y: number } | null): void; /** While it is on, the row can be dragged with the mouse. */ move(on: boolean): void }

const frame = (pic: Pic, s: number, half: number, y: number): Frame => ({ g: new Grey(pic), s, cx: half * s, top: -y * s });
/** Bytes the program sends: blue, green, red and nothing, row by row. */
function unpack(b64: string, w: number, h: number): Pic { const s = atob(b64), data = new Uint8Array(w * h * 4); for (let i = 0; i < data.length; i += 4) { data[i] = s.charCodeAt(i + 2); data[i + 1] = s.charCodeAt(i + 1); data[i + 2] = s.charCodeAt(i); data[i + 3] = 255; } return { w, h, data }; }

interface Bridge { postMessage(x: unknown): void; addEventListener(k: 'message', f: (e: { data: unknown }) => void): void }
type Said = { k: 'hello'; v: string } | { k: 'boot'; on: boolean; broke: string } | { k: 'bound'; bad: string[] } | { k: 'key'; id: string } | { k: 'shot'; n: number; seen: boolean; top?: string; low?: string; ms?: number; how?: string } | { k: 'piece'; n: number; seen: boolean; parts?: (string | null)[]; ms?: number; how?: string } | ({ k: 'game' } & Game) | { k: 'moved'; x: number; y: number; w: number };
function open(): Host | null {
  const b = typeof window === 'undefined' ? undefined : (window as unknown as { chrome?: { webview?: Bridge } }).chrome?.webview, v = /LastHitWindows\/([\d.]+)/.exec(typeof navigator === 'undefined' ? '' : navigator.userAgent)?.[1]; if (!b || !v) return null;
  const ears = new Set<(id: string) => void>(), waits = new Map<number, (x: Said & { k: 'shot' }) => void>(), peeks = new Map<number, (x: Said & { k: 'piece' }) => void>(); let n = 0, booted: ((x: { on: boolean; broke: string }) => void) | null = null, bound: ((bad: string[]) => void) | null = null, told: { game: Parameters<Over['watch']>[0]; moved: Parameters<Over['watch']>[1] } | null = null; const [a, c] = v.split('.').map(Number), new11 = a > 1 || c >= 1, new12 = a > 1 || c >= 2, new14 = a > 1 || c >= 4;
  b.addEventListener('message', (e) => { const x = e.data as Said; if (x.k === 'key') ears.forEach((f) => f(x.id)); else if (x.k === 'bound') bound?.(x.bad); else if (x.k === 'boot') booted?.(x); else if (x.k === 'shot') { count(x.ms, x.low ? 2 : 1, x.how); waits.get(x.n)?.(x); waits.delete(x.n); } else if (x.k === 'piece') { count(x.ms, x.parts?.length ?? 0, x.how); peeks.get(x.n)?.(x); peeks.delete(x.n); } else if (x.k === 'game') told?.game({ w: x.w, h: x.h, on: x.on, front: x.front, full: x.full }); else if (x.k === 'moved') told?.moved({ x: x.x, y: x.y, w: x.w }); });
  return {
    v, bind: (keys, done) => { bound = done; b.postMessage({ k: 'bind', keys }); }, onKey: (f) => { ears.add(f); return () => { ears.delete(f); }; }, pin: (on) => b.postMessage({ k: 'pin', on }),
    ...(new11 ? { over: { watch: (game, moved) => { told = { game, moved }; b.postMessage({ k: 'watch', on: true }); return () => { told = null; b.postMessage({ k: 'watch', on: false }); }; }, paint: (p) => b.postMessage({ k: 'over', ...(p ?? { png: null }) }), move: (on) => b.postMessage({ k: 'move', on }) } } : {}),
    ...(new14 ? { boot: (done: (x: { on: boolean; broke: string }) => void, on?: boolean) => { booted = done; b.postMessage({ k: 'boot', ...(on === undefined ? {} : { on }) }); }, bar: (p: { png: string; x: number; y: number } | null) => b.postMessage({ k: 'over', id: 'bar', ...(p ?? { png: null }) }) } : {}),
    ...(new12 ? {
      tips: (p) => b.postMessage({ k: 'over', id: 'tips', ...(p ?? { png: null }) }),
      peek: (parts) => new Promise((done) => {
        const id = ++n, late = setTimeout(() => { peeks.delete(id); done(null); }, 4000); peeks.set(id, (x) => { clearTimeout(late); done(x.seen && x.parts ? parts.map((p, i) => (x.parts![i] ? unpack(x.parts![i]!, p.w, p.h) : null)) : null); });
        b.postMessage({ k: 'peek', n: id, parts: parts.map(({ from, x, y, w, h }) => ({ from, x, y, w, h })) });
      }),
    } satisfies Pick<Host, 'tips' | 'peek'> : {}),
    eye: {
      stop() {}, quick: new11,
      look: (low, clock) => new Promise((done) => {
        const id = ++n, late = setTimeout(() => { waits.delete(id); done(null); }, 4000);
        waits.set(id, (x) => { clearTimeout(late); if (!x.seen || !x.top) { done(null); return; } const half = clock ? CLOCK : TOP.half, pic = unpack(x.top, half * 2, TOP.h); done({ at: Date.now(), pic, top: frame(pic, 1, half, TOP.y), low: x.low ? frame(unpack(x.low, LOW.half * 2, LOW.h), 1, LOW.half, LOW.y) : null }); });
        b.postMessage({ k: 'look', n: id, low, ...(clock ? { clock } : {}) });
      }),
    },
  };
}
/** The copies of the screen of the last minute, as the program for Windows measured them on this computer. */
const did: { at: number; ms: number; n: number }[] = []; let howSeen = '';
const count = (ms: number | undefined, n: number, how?: string) => { if (how) howSeen = how; if (ms === undefined || !n) return; const at = Date.now(); did.push({ at, ms, n }); while (did.length && at - did[0].at > 60_000) did.shift(); };
/** How many every 10 seconds, and how long one look usually takes. Nothing until there are some. */
export const costNow = (): { per: number; ms: number; how: string } | null => { const t = Date.now(), l = did.filter((x) => t - x.at <= 60_000); if (l.length < 4) return null; const span = Math.max(10_000, t - l[0].at); return { per: (l.reduce((a, x) => a + x.n, 0) * 10_000) / span, ms: l.map((x) => x.ms).sort((a, b) => a - b)[l.length >> 1], how: howSeen }; };
/** When the screen was last seen, in ms. 0: never. */
export const lastLook = () => did[did.length - 1]?.at ?? 0;
export const host: Host | null = open();
/** The overlay picture for the Windows program. From 1.4.2 raw premultiplied BGRA: PNG encode here plus decode
 * there, every second, was a CPU burst the game felt. Older programs still get the PNG they understand. */
export function sheetPng(sheet: HTMLCanvasElement): string {
  const [a, c, d] = (host?.v ?? '').split('.').map(Number);
  if (!(a > 1 || (a === 1 && (c > 4 || (c === 4 && d >= 2))))) return sheet.toDataURL('image/png').slice(22);
  const { data } = sheet.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, sheet.width, sheet.height), out = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 4) { const al = data[i + 3] / 255; out[i] = data[i + 2] * al; out[i + 1] = data[i + 1] * al; out[i + 2] = data[i] * al; out[i + 3] = data[i + 3]; }
  let s = ''; for (let i = 0; i < out.length; i += 32768) s += String.fromCharCode(...out.subarray(i, i + 32768));
  return `raw:${sheet.width}x${sheet.height}:${btoa(s)}`;
}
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
export async function marksFile(which = 'marks'): Promise<unknown> { const f = document.querySelector<HTMLMetaElement>(`meta[name="lasthit-${which}"]`)?.content; if (!f) return null; const r = await fetch(f); return r.ok ? r.json() : null; }
