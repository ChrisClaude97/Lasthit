/**
 * Draws the row that goes over the game, and the same one on the page where it is set up: the program for Windows only puts this picture on the screen.
 * Only for the website. The runes are our own drawings; heroes, skills and items are Valve's pictures.
 */
import { bigOf } from '../panel/live';
import { light, picture } from '../images';
import type { Hero } from '../types';
import { OVER } from '../look';
import { f } from '../ui';
import { BOX, wide, type Cell, type Rune, type Tone } from './cells';

export interface Row {
  list: { cell: Cell; time: string; label: string; hero?: Hero }[]; more: string; /** The line below: what a key did, the pause or the lost clock. */ note: string; alarm?: boolean;
  /** Which one the keys act on. */ on: string | null; /** Nothing is counting: dimmer. */ dim?: boolean; /** With a back of its own, to be dragged. */ grab?: string;
}
export type Pen = CanvasRenderingContext2D;
const EDGE: Record<Tone, string> = { calm: OVER.calm, soon: OVER.soon, now: OVER.now, may: OVER.may, back: OVER.back };

const shelf = new Map<string, HTMLImageElement>();
/** A picture once it is here. Until then, null: the square shows without it and is drawn again when it comes. */
export function pic(path: string, came: () => void): HTMLImageElement | null {
  let i = shelf.get(path); if (!i) { i = new Image(); i.src = light(path); i.onload = came; shelf.set(path, i); }
  return i.complete && i.naturalWidth ? i : null;
}
export function box(g: Pen, x: number, y: number, w: number, h: number, r: number) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const shape = (g: Pen, color: string, p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fillStyle = color; g.fill(); };
/** The middle of a picture, filling a square, or a rectangle. */
export function fill(g: Pen, i: HTMLImageElement, x: number, y: number, w: number, h = w) { const m = Math.min(i.naturalWidth / w, i.naturalHeight / h); g.drawImage(i, (i.naturalWidth - m * w) / 2, (i.naturalHeight - m * h) / 2, m * w, m * h, x, y, w, h); }

/** Each rune in a square of 40 around 0,0. */
const RUNE: Record<Rune, (g: Pen) => void> = {
  power: (g) => { shape(g, '#8E1410', [-9, -14, 4, -18, 11, -10, 10, 9, -1, 19, -10, 10]); shape(g, '#E8352A', [-9, -14, 4, -18, 3, 4, -1, 19, -10, 10]); shape(g, '#FF7A5C', [-9, -14, 4, -18, 11, -10, -2, -8]); shape(g, '#C4231B', [3, -7, 11, -10, 10, 9, -1, 19]); },
  bounty: (g) => {
    const ring = (a: number, b: number) => { g.beginPath(); g.ellipse(0, 1, 19, 8.5, -0.35, a, b); g.lineWidth = 3.6; g.strokeStyle = '#FFD23F'; g.stroke(); };
    ring(Math.PI, 2 * Math.PI); shape(g, '#D9641A', [-6, -15, 5, -17, 10, -6, 8, 9, -1, 16, -9, 6]); shape(g, '#FF9A3C', [-6, -15, 5, -17, 2, -4, -1, 16, -9, 6]); ring(0, Math.PI);
  },
  water: (g) => { g.beginPath(); g.moveTo(0, -18); g.bezierCurveTo(5, -8, 13, 0, 13, 7); g.arc(0, 7, 13, 0, Math.PI); g.bezierCurveTo(-13, 0, -5, -8, 0, -18); g.fillStyle = '#2F9BEF'; g.fill(); g.beginPath(); g.ellipse(-4.5, 8, 3, 6, 0.3, 0, 7); g.fillStyle = '#A9DCFF'; g.fill(); },
  wisdom: (g) => { shape(g, '#7B4BE0', [0, -19, 5, -5, 18, 0, 5, 5, 0, 19, -5, 5, -18, 0, -5, -5]); shape(g, '#C9AEFF', [0, -19, 5, -5, 0, 0, -5, -5]); shape(g, '#A57CF5', [0, 0, 5, 5, 0, 19, -5, 5]); g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fillStyle = '#FFFFFF'; g.fill(); },
};
function coin(g: Pen, x: number, y: number, s: number) {
  g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.46, 0, 7); g.fillStyle = '#E9C46A'; g.fill(); g.lineWidth = s * 0.09; g.strokeStyle = '#A87A17'; g.stroke();
  g.font = `${Math.round(s * 0.68)}px ${f.head}`; g.fillStyle = '#4A3405'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', x + s / 2, y + s * 0.53);
}
/** White letters with a dark edge: they read on snow and at night. Narrower when they don't fit. */
function write(g: Pen, text: string, x: number, y: number, size: number, font: string, most: number, color = '#FFFFFF') {
  g.font = `${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; const w = g.measureText(text).width, k = Math.min(1, most / w);
  g.save(); g.translate(x, y); g.scale(k, 1); g.lineWidth = size * 0.24; g.strokeStyle = 'rgba(3,10,18,0.88)'; g.strokeText(text, 0, 0); g.fillStyle = color; g.fillText(text, 0, 0); g.restore();
}
function one(g: Pen, r: Row['list'][number], x: number, y: number, on: boolean, came: () => void) {
  const s = BOX.icon, { cell: c, hero } = r, edge = EDGE[c.tone], left = x - s / 2, hot = c.tone === 'now' || c.tone === 'back', R = 13;
  g.save(); g.shadowColor = edge; g.shadowBlur = hot ? 18 : c.tone === 'soon' ? 10 : 5; box(g, left, y, s, s, R); g.fillStyle = OVER.plate; g.fill(); if (hot) g.fill(); g.restore();
  g.save(); box(g, left, y, s, s, R); g.clip();
  if (hero) {
    const face = pic(picture.hero(hero), came); if (face) fill(g, face, left, y, s); else write(g, hero.name.slice(0, 2).toUpperCase(), x, y + s * 0.65, 26, f.head, s);
  } else if (c.kind === 'roshan' || c.kind === 'tormentor') { const i = pic(picture.item(c.kind === 'roshan' ? 'aegis' : 'aghanims_shard'), came); if (i) fill(g, i, left, y, s); }
  else { g.translate(x, y + s / 2); g.scale(1.12, 1.12); RUNE[c.kind as Rune]?.(g); }
  g.restore();
  g.save(); if (c.tone === 'may') g.setLineDash([7, 5]); box(g, left, y, s, s, R); g.lineWidth = hot ? 4 : 2.6; g.strokeStyle = edge; g.stroke(); g.restore();
  // What the enemy used, on the corner of the face.
  if (hero) {
    const b = 27, bx = left + s - b + 7, by = y + s - b + 5; g.save(); box(g, bx, by, b, b, 7); g.fillStyle = OVER.corner; g.fill(); g.clip();
    const skill = c.kind === 'ult' ? bigOf(hero) : null, i = skill ? pic(picture.skill(skill), came) : c.kind === 'bkb' ? pic(picture.item('black_king_bar'), came) : null;
    if (c.kind === 'back') coin(g, bx + 1, by + 1, b - 2); else if (i) fill(g, i, bx, by, b); g.restore(); box(g, bx, by, b, b, 7); g.lineWidth = 2; g.strokeStyle = '#F0F4EC'; g.stroke();
  }
  if (on) { box(g, left - 6, y - 6, s + 12, s + 12, R + 5); g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; g.stroke(); }
  write(g, r.time, x, y + s + 31, BOX.time, f.head, BOX.step - 8, c.tone === 'now' ? OVER.near : c.tone === 'soon' ? OVER.close : '#FFFFFF'); write(g, r.label, x, y + s + 47, BOX.name, f.bold, BOX.step - 6);
}
/** Its size in the measures of a screen 1080 dots tall, before the size the person chose. */
export const sizeOf = (r: Row) => ({ w: wide(r.list.length) + (r.more ? 40 : 0), h: BOX.tall + BOX.line });
/** `k`: dots of the real screen for each of those measures. `came`: a picture arrived and it is worth drawing again. */
export function draw(r: Row, k: number, came: () => void, into?: HTMLCanvasElement): HTMLCanvasElement {
  const e = into ?? document.createElement('canvas'), { w, h } = sizeOf(r), W = Math.ceil(w * k), H = Math.ceil(h * k); if (e.width !== W) e.width = W; if (e.height !== H) e.height = H;
  const g = e.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(k, k); g.imageSmoothingQuality = 'high';
  if (r.grab) { box(g, 1.5, 1.5, w - 3, h - 3, 14); g.fillStyle = 'rgba(7,20,38,0.6)'; g.fill(); g.setLineDash([8, 6]); g.lineWidth = 2; g.strokeStyle = '#FFFFFF'; g.stroke(); g.setLineDash([]); }
  const n = r.list.length, from = w / 2 - (r.more ? 20 : 0) - ((n - 1) * BOX.step) / 2; g.save(); g.globalAlpha = r.dim ? 0.55 : 1;
  r.list.forEach((x, i) => one(g, x, from + i * BOX.step, BOX.pad, x.cell.id === r.on, came)); if (r.more) write(g, r.more, from + n * BOX.step - 24, BOX.pad + 40, 24, f.head, 40); g.restore();
  const text = r.note || r.grab; if (text) {
    g.font = `15px ${f.bold}`; const t = Math.min(w - 8, g.measureText(text).width + 26), y = n ? BOX.tall : BOX.pad; box(g, (w - t) / 2, y, t, BOX.line - 2, 12); g.fillStyle = r.alarm ? OVER.alarm : OVER.plate; g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#FFFFFF'; g.fillText(text, w / 2, y + BOX.line / 2 - 0.5, t - 14);
  }
  return e;
}
