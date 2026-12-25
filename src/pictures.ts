import { useSyncExternalStore } from 'react';
import { CDN, light } from './images';

/** In the browser. The phone app has its own version in pictures.native.ts, which keeps the files. */
const inside = (globalThis as { LASTHIT_PICTURES?: Record<string, string> }).LASTHIT_PICTURES;
let round = 0; const ears = new Set<() => void>();
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('online', () => { round++; ears.forEach((f) => f()); });
/** Goes up when the connection comes back, so pictures that failed are tried again. */
export const useRound = () => useSyncExternalStore((f) => { ears.add(f); return () => { ears.delete(f); }; }, () => round, () => 0);
/** Our light copy first. `tries`: how many addresses already failed; from the second on it is Valve's original, for a picture newer than the copies. */
export const usePicture = (path: string, tries = 0): string | null => (inside ? inside[path] ?? null : tries ? CDN + path : light(path));
export const broken = (_path: string) => {};
/** The browser keeps what it has shown. This asks for the rest ahead of time, only when somebody taps the button. */
export async function savePictures(paths: string[], onStep: (n: number) => void): Promise<number> {
  if (inside) return paths.length;
  let i = 0, ok = 0;
  const get = (src: string) => { const img = new window.Image(); img.src = src; return img.decode().then(() => true, () => false); };
  await Promise.all(Array.from({ length: 6 }, async () => { while (i < paths.length) { const p = paths[i++]; if (await get(light(p)) || await get(CDN + p)) onStep(++ok); } }));
  return ok;
}
/** How many are saved for sure. A browser doesn't say. */
export const savedPictures = (_paths: string[]): number | null => null;
export const saveOnWifi = (_paths: string[]) => {};
