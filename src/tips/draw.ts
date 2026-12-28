/** Draws the one line of a live tip. The program for Windows only puts this picture over the game. For the website only. */
import { box, fill, pic, type Pen } from '../overlay/draw';
import { picture } from '../images';
import type { Hero } from '../types';
import { OVER } from '../look';
import { f } from '../ui';
import type { Tone } from './base';

export interface Line { tone: Tone; /** What to do has a color of its own: it is neither a danger nor a chance. */ calm?: true; /** DEADLY, CAREFUL, CHANCE or what it is about (BUY, FARM): the color never says it alone. */ word: string; text: string; hero?: Hero; /** Instead of a hero. */ item?: string; /** The key that closes it. */ hint: string }
/** The blue of the timers that are calm. */
export const CALM = OVER.calm;
export const HUE: Record<Tone, string> = { red: OVER.red, yellow: OVER.yellow, green: OVER.green };
/** On a screen 1080 dots tall. `most`: it never gets wider than this, so it stays far from both sides. */
export const TIP = { h: 48, edge: 7, pad: 12, face: 52, word: 27, text: 22, hint: 15, most: 1100 };
let ruler: CanvasRenderingContext2D | null = null;
const long = (text: string, font: string) => { ruler ??= document.createElement('canvas').getContext('2d')!; ruler.font = font; return ruler.measureText(text).width; };
function parts(r: Line) { const w = long(r.word, `${TIP.word}px ${f.head}`), t = long(r.text, `${TIP.text}px ${f.bold}`), h = r.hint ? long(r.hint, `${TIP.hint}px ${f.bold}`) + 16 : 0, face = r.hero || r.item ? TIP.face + 11 : 0; return { w, t, h, face, all: TIP.edge + TIP.pad + face + w + 11 + t + h + 16 }; }
export const sizeOfTip = (r: Line) => { const { all } = parts(r); return { w: Math.min(TIP.most, Math.ceil(all)), h: TIP.h }; };
export function drawTip(r: Line, k: number, came: () => void, into?: HTMLCanvasElement): HTMLCanvasElement {
  const e = into ?? document.createElement('canvas'), p = parts(r), { w, h } = sizeOfTip(r), W = Math.ceil(w * k), H = Math.ceil(h * k); if (e.width !== W) e.width = W; if (e.height !== H) e.height = H;
  const g: Pen = e.getContext('2d')!, hue = r.calm ? CALM : HUE[r.tone]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(k, k); g.imageSmoothingQuality = 'high';
  g.save(); box(g, 0.5, 0.5, w - 1, h - 1, 12); g.fillStyle = OVER.plate; g.fill(); g.clip(); g.fillStyle = hue; g.fillRect(0, 0, TIP.edge, h); g.restore();
  let x = TIP.edge + TIP.pad; g.textBaseline = 'middle'; g.textAlign = 'left';
  if (r.hero || r.item) { const i = pic(r.hero ? picture.hero(r.hero) : picture.item(r.item!), came), fh = 34, y = (h - fh) / 2; g.save(); box(g, x, y, TIP.face, fh, 7); g.fillStyle = '#12305E'; g.fill(); g.clip(); if (i) fill(g, i, x, y, TIP.face, fh); g.restore(); x += TIP.face + 11; }
  g.font = `${TIP.word}px ${f.head}`; g.fillStyle = hue; g.fillText(r.word, x, h / 2 + 1); x += p.w + 11;
  // Too long for the game: the words get narrower, never cut.
  const room = w - x - p.h - 16; g.font = `${TIP.text}px ${f.bold}`; g.fillStyle = '#FFFFFF'; g.save(); g.translate(x, h / 2 + 1); g.scale(Math.min(1, room / p.t), 1); g.fillText(r.text, 0, 0); g.restore();
  if (r.hint) { g.font = `${TIP.hint}px ${f.bold}`; g.fillStyle = OVER.hint; g.textAlign = 'right'; g.fillText(r.hint, w - 14, h / 2 + 1); }
  return e;
}
