/** Draws the card of a live tip: small, right above the minimap. The program for Windows only puts this picture over the game. For the website only. */
import { box, fill, pic, type Pen } from '../overlay/draw';
import { picture } from '../images';
import type { Hero } from '../types';
import { OVER } from '../look';
import { f } from '../ui';
import type { Tone } from './base';
import { rowsOf, TIP } from './card';

export interface Line { tone: Tone; /** What to do has a color of its own: it is neither a danger nor a chance. */ calm?: true; /** DEADLY, CAREFUL, CHANCE or what it is about (BUY, FARM): the color never says it alone. */ word: string; text: string; hero?: Hero; /** The item it is about: with a rival, both are drawn. */ item?: string; /** The key that closes it. */ hint: string }
/** The blue of the timers that are calm. */
export const CALM = OVER.calm;
export const HUE: Record<Tone, string> = { red: OVER.red, yellow: OVER.yellow, green: OVER.green };
let ruler: CanvasRenderingContext2D | null = null;
const FONT = `${TIP.text}px ${f.bold}`, wide = (text: string) => { ruler ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!; ruler.font = FONT; return ruler.measureText(text).width; };
const lines = (r: Line) => rowsOf(r.text, wide);
export const sizeOfTip = (r: Line) => ({ w: TIP.w, h: TIP.top + lines(r).length * TIP.row + TIP.low });
export function drawTip(r: Line, k: number, came: () => void, into?: HTMLCanvasElement): HTMLCanvasElement {
  const e = into ?? document.createElement('canvas'), { w, h } = sizeOfTip(r), W = Math.ceil(w * k), H = Math.ceil(h * k); if (e.width !== W) e.width = W; if (e.height !== H) e.height = H;
  const g: Pen = e.getContext('2d', { willReadFrequently: true })!, hue = r.calm ? CALM : HUE[r.tone]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(k, k); g.imageSmoothingQuality = 'high';
  g.save(); box(g, 0.5, 0.5, w - 1, h - 1, 9); g.fillStyle = OVER.plate; g.fill(); g.clip(); g.fillStyle = hue; g.fillRect(0, 0, TIP.edge, h); g.restore();
  let x = TIP.edge + TIP.pad; const mid = TIP.top / 2 + 1; g.textBaseline = 'middle'; g.textAlign = 'left';
  for (const p of [r.hero ? picture.hero(r.hero) : null, r.item ? picture.item(r.item) : null]) { if (!p) continue; const i = pic(p, came), y = mid - TIP.faceH / 2; g.save(); box(g, x, y, TIP.face, TIP.faceH, 4); g.fillStyle = '#12305E'; g.fill(); g.clip(); if (i) fill(g, i, x, y, TIP.face, TIP.faceH); g.restore(); x += TIP.face + 6; }
  g.font = `${TIP.word}px ${f.head}`; g.fillStyle = hue; g.fillText(r.word, x + 1, mid + 1);
  if (r.hint) { g.font = `${TIP.hint}px ${f.bold}`; g.fillStyle = OVER.hint; g.textAlign = 'right'; g.fillText(r.hint, w - TIP.pad, mid); g.textAlign = 'left'; }
  g.font = FONT; g.fillStyle = '#FFFFFF'; lines(r).forEach((t, i) => g.fillText(t, TIP.edge + TIP.pad, TIP.top + (i + 0.5) * TIP.row, w - TIP.edge - 2 * TIP.pad));
  return e;
}
