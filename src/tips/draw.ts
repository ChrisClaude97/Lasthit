/** Draws the card of a live tip: small, right above the minimap. The program for Windows only puts this picture over the game. For the website only. */
import { box, fill, pic, type Pen } from '../overlay/draw';
import { picture } from '../images';
import type { Hero } from '../types';
import { OVER } from '../look';
import { f } from '../ui';
import type { Tone } from './base';
import { MARKS } from '../map/places';
import { rowsOf, TIP } from './card';
import type { StartCard, Zone } from './plays';

export interface Line { tone: Tone; /** What to do has a color of its own: it is neither a danger nor a chance. */ calm?: true; /** DEADLY, CAREFUL, CHANCE or what it is about (BUY, FARM): the color never says it alone. */ word: string; text: string; hero?: Hero; /** The item it is about: with a rival, both are drawn. */ item?: string; /** The key that closes it. */ hint: string; /** LANE, MID or LATE: the stretch of the match it is for. */ tag?: string; /** A purchase: its name, and the minute it is usually had. */ buy?: { name: string; due: string }; /** Pre-horn starting card with its labels in the shown language. */ start?: StartCard & { labels: [string, string, string] }; /** Its place on the map. */ zone?: Zone; /** How solid, 0 to 1. */ fade?: number }
/** The blue of the timers that are calm. */
export const CALM = OVER.calm;
export const HUE: Record<Tone, string> = { red: OVER.red, yellow: OVER.yellow, green: OVER.green };
let ruler: CanvasRenderingContext2D | null = null;
const FONT = `${TIP.text}px ${f.bold}`, wide = (text: string) => { ruler ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!; ruler.font = FONT; return ruler.measureText(text).width; };
const ROOM = TIP.w - TIP.edge - 2 * TIP.pad, lines = (r: Line) => rowsOf(r.text, wide, r.zone ? ROOM - TIP.zone - TIP.pad : ROOM), startRows = (r: Line) => r.start ? (r.start.best.length ? 1 : 0) + (r.start.alt?.length ? 1 : 0) + (r.start.spell ? 1 : 0) : 0, headOf = (r: Line) => TIP.top + (r.buy ? TIP.buyH + 6 : 0) + startRows(r) * 32;
export const sizeOfTip = (r: Line) => ({ w: TIP.w, h: Math.max(headOf(r) + lines(r).length * TIP.row + TIP.low, r.zone ? TIP.top + TIP.zone + TIP.pad : 0) });
export function drawTip(r: Line, k: number, came: () => void, into?: HTMLCanvasElement): HTMLCanvasElement {
  const e = into ?? document.createElement('canvas'), { w, h } = sizeOfTip(r), W = Math.ceil(w * k), H = Math.ceil(h * k); if (e.width !== W) e.width = W; if (e.height !== H) e.height = H;
  const g: Pen = e.getContext('2d', { willReadFrequently: true })!, hue = r.calm ? CALM : HUE[r.tone]; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(k, k); g.imageSmoothingQuality = 'high'; g.globalAlpha = r.fade ?? 1;
  g.save(); box(g, 0.5, 0.5, w - 1, h - 1, 9); g.fillStyle = OVER.plate; g.fill(); g.clip(); g.fillStyle = hue; g.fillRect(0, 0, TIP.edge, h); g.restore();
  let x = TIP.edge + TIP.pad; const mid = TIP.top / 2 + 1; g.textBaseline = 'middle'; g.textAlign = 'left';
  for (const p of [r.hero ? picture.hero(r.hero) : null, r.item && !r.buy ? picture.item(r.item) : null]) { if (!p) continue; const i = pic(p, came), y = mid - TIP.faceH / 2; g.save(); box(g, x, y, TIP.face, TIP.faceH, 4); g.fillStyle = '#12305E'; g.fill(); g.clip(); if (i) fill(g, i, x, y, TIP.face, TIP.faceH); g.restore(); x += TIP.face + 6; }
  g.font = `${TIP.word}px ${f.head}`; g.fillStyle = hue; g.fillText(r.word, x + 1, mid + 1); x += g.measureText(r.word).width + 9;
  let end = w - TIP.pad; if (r.hint) { g.font = `${TIP.hint}px ${f.bold}`; end -= g.measureText(r.hint).width + 8; g.fillStyle = OVER.hint; g.textAlign = 'right'; g.fillText(r.hint, w - TIP.pad, mid); g.textAlign = 'left'; }
  if (r.tag) { g.font = `${TIP.tag}px ${f.bold}`; const t = g.measureText(r.tag).width + 10; if (x + t <= end) { g.save(); box(g, x, mid - 8, t, 16, 8); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fill(); g.restore(); g.fillStyle = OVER.hint; g.fillText(r.tag, x + 5, mid + 1); } }
  if (r.buy && r.item) {
    const i = pic(picture.item(r.item), came), X = TIP.edge + TIP.pad, Y = TIP.top; g.save(); box(g, X, Y, TIP.buy, TIP.buyH, 6); g.fillStyle = '#12305E'; g.fill(); g.clip(); if (i) fill(g, i, X, Y, TIP.buy, TIP.buyH); g.restore(); g.save(); box(g, X, Y, TIP.buy, TIP.buyH, 6); g.lineWidth = 1.5; g.strokeStyle = hue; g.stroke(); g.restore();
    g.font = `${TIP.word}px ${f.head}`; g.fillStyle = '#FFFFFF'; g.fillText(r.buy.name, X + TIP.buy + 10, Y + 15, ROOM - TIP.buy - 10); g.font = `${TIP.text - 1}px ${f.bold}`; g.fillStyle = OVER.soon; g.fillText(r.buy.due, X + TIP.buy + 10, Y + 36, ROOM - TIP.buy - 10);
  }
  if (r.zone) {
    const z = TIP.zone, X = w - TIP.pad - z, Y = TIP.top - 1, i = pic(picture.map, came); g.save(); box(g, X, Y, z, z, 6); g.fillStyle = '#12305E'; g.fill(); g.clip(); if (i) { fill(g, i, X, Y, z); g.fillStyle = 'rgba(5,12,34,0.35)'; g.fillRect(X, Y, z, z); }
    const dots: [number, number][] = r.zone === 'river' ? [[40.5, 43.3], [56.8, 57.2]] : MARKS.filter(([m]) => m === r.zone).map(([, d]) => d);
    for (const [a, b] of dots) { const px = X + (Math.min(94, Math.max(6, a)) * z) / 100, py = Y + (Math.min(94, Math.max(6, b)) * z) / 100; g.beginPath(); g.arc(px, py, 8, 0, 7); g.fillStyle = `${hue}55`; g.fill(); g.lineWidth = 2.4; g.strokeStyle = hue; g.stroke(); } g.restore();
    g.save(); box(g, X, Y, z, z, 6); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.stroke(); g.restore();
  }
  if (r.start) {
    let Y = TIP.top + 2; const X = TIP.edge + TIP.pad;
    const row = (label: string, icons: [string, number][], right: string, skill = false) => {
      g.font = `bold 11px ${f.bold}`; g.fillStyle = hue; g.fillText(label.toUpperCase(), X, Y + 15, 74);
      let ix = X + 78; for (const [k, q] of icons.slice(0, 6)) { const i = pic(skill ? picture.skill({ code: k }) : picture.item(k), came); g.save(); box(g, ix, Y + 2, 34, 25, 4); g.fillStyle = '#12305E'; g.fill(); g.clip(); if (i) fill(g, i, ix, Y + 2, 34, 25); g.restore(); if (q > 1) { g.font = `bold 11px ${f.bold}`; g.fillStyle = '#FFFFFF'; g.fillText(`x${q}`, ix + 22, Y + 24); } ix += 38; }
      g.font = `bold 12px ${f.bold}`; g.fillStyle = '#FFFFFF'; g.textAlign = 'right'; g.fillText(right, w - TIP.pad, Y + 15); g.textAlign = 'left'; Y += 32;
    };
    if (r.start.best.length) row(r.start.labels[0], r.start.best, `${r.start.gold}/600`);
    if (r.start.alt?.length) row(r.start.labels[1], r.start.alt, `${r.start.altGold ?? ''}/600`);
    if (r.start.spell) row(r.start.labels[2], [[r.start.spell.code, 1]], `${r.start.spell.pct}%`, true);
  }
  g.font = FONT; g.fillStyle = '#FFFFFF'; lines(r).forEach((t, i) => g.fillText(t, TIP.edge + TIP.pad, headOf(r) + (i + 0.5) * TIP.row, r.zone ? ROOM - TIP.zone - TIP.pad : ROOM));
  return e;
}

/** Cards stacked in the one picture the program is given: the tip (CUIDADO first) above, the floating next item below it, nearer the minimap. */
export const sizeOfCards = (rs: Line[]) => ({ w: TIP.w, h: rs.reduce((a, r) => a + sizeOfTip(r).h, 0) + TIP.gap * Math.max(0, rs.length - 1) });
export function drawCards(rs: Line[], k: number, came: () => void, into?: HTMLCanvasElement): HTMLCanvasElement {
  const e = into ?? document.createElement('canvas'), { w, h } = sizeOfCards(rs), W = Math.ceil(w * k), H = Math.ceil(h * k);
  if (e.width !== W) e.width = W; if (e.height !== H) e.height = H;
  const g = e.getContext('2d', { willReadFrequently: true })!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  let y = 0; for (const r of rs) { const one = drawTip(r, k, came); g.drawImage(one, 0, Math.round(y * k)); y += sizeOfTip(r).h + TIP.gap; }
  return e;
}
