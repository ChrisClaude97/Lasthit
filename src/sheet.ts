import { useSyncExternalStore } from 'react';
import list from './data/tiles.json';

/**
 * Every item and every portrait, small, on two sheets of our own (scripts/tiles.py makes them). While a sharp picture is on its way, its piece
 * of the sheet stands in its place: two downloads cover every list of the app, so nobody reads "TE" or "SA" where an item goes.
 */
type Kind = keyof typeof list;
export interface Tile { src: string; col: number; row: number; cols: number; rows: number; /** Width between height of one piece. */ shape: number }
const SHAPE: Record<Kind, number> = { items: 44 / 32, heroes: 64 / 36 };
const at = Object.fromEntries(Object.entries(list).map(([k, x]) => [k, new Map(x.names.map((n, i) => [n, i]))])) as Record<Kind, Map<string, number>>;
/** The piece of a picture, or nothing when it isn't on a sheet yet: a hero or an item newer than them. */
export function tileOf(path: string): Tile | null {
  const [kind, file, more] = path.split('/') as [Kind, string, string?], x = more ? undefined : list[kind], i = x ? at[kind].get(file.replace(/\.png$/, '')) : undefined;
  return x && i !== undefined ? { src: `/pic/tiles/${x.file}`, col: i % x.cols, row: Math.floor(i / x.cols), cols: x.cols, rows: x.rows, shape: SHAPE[kind] } : null;
}
const here = new Set<string>(), asked = new Set<string>(), ears = new Set<() => void>();
const web = typeof window !== 'undefined' && typeof document !== 'undefined' && !(globalThis as { LASTHIT_PICTURES?: unknown }).LASTHIT_PICTURES;
function ask(src: string) {
  if (!web || asked.has(src)) return; asked.add(src);
  const img = new window.Image(); img.onload = () => { here.add(src); ears.forEach((f) => f()); }; img.onerror = () => asked.delete(src); img.src = src;
}
/** Once the first screen is up, so the sheets are there before the first list is opened. */
if (web) setTimeout(() => Object.values(list).forEach((x) => ask(`/pic/tiles/${x.file}`)), 1200);
/** The piece of the sheet, only once the sheet itself has arrived. */
export function useTile(path: string): Tile | null {
  const t = tileOf(path), on = useSyncExternalStore((f) => { ears.add(f); if (t) ask(t.src); return () => { ears.delete(f); }; }, () => !!t && here.has(t.src), () => false);
  return on ? t : null;
}
/** Where a piece goes in a box of `w` by `h`, filled from side to side like the picture itself. */
export function placed(t: Tile, w: number, h: number) {
  const pw = Math.max(w, h * t.shape), ph = pw / t.shape;
  return { backgroundImage: `url(${t.src})`, backgroundRepeat: 'no-repeat', backgroundSize: `${pw * t.cols}px ${ph * t.rows}px`, backgroundPosition: `${-t.col * pw - (pw - w) / 2}px ${-t.row * ph - (ph - h) / 2}px` };
}
