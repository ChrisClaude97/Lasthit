/** The next purchases over the game, beside the gold and the shop. The program for Windows only puts it there. For the website only. */
import { box, fill, pic, type Pen } from '../overlay/draw';
import { picture } from '../images';
import { OVER } from '../look';
import type { Hero } from '../types';
import { f } from '../ui';
import { GAP } from './gap';

export interface Slot { k: string; /** Gold it costs. */ cost: string; /** Its usual minute. */ at: string; /** The enemy it is for. */ foe?: Hero }
export function drawShelf(l: Slot[], z: { w: number; h: number; u: number; small: boolean }, came: () => void, into?: HTMLCanvasElement): HTMLCanvasElement {
  const e = into ?? document.createElement('canvas'), W = Math.ceil(z.w * z.u), H = Math.ceil(z.h * z.u); if (e.width !== W) e.width = W; if (e.height !== H) e.height = H;
  const g: Pen = e.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(z.u, z.u); g.imageSmoothingQuality = 'high'; box(g, 0.5, 0.5, z.w - 1, z.h - 1, 10); g.fillStyle = OVER.plate; g.fill(); g.textBaseline = 'middle';
  const art = (path: string, x: number, y: number, w: number, h: number) => { const i = pic(path, came); g.save(); box(g, x, y, w, h, 5); g.fillStyle = '#12305E'; g.fill(); g.clip(); if (i) fill(g, i, x, y, w, h); g.restore(); };
  l.forEach((s, n) => {
    const y = GAP.pad + n * GAP.row, m = y + GAP.row / 2, x = GAP.pad + 2; art(picture.item(s.k), x, m - 17, 46, 34); if (!n) { g.strokeStyle = OVER.now; g.lineWidth = 2; box(g, x, m - 17, 46, 34, 5); g.stroke(); }
    const t = x + 54; g.textAlign = 'left'; g.fillStyle = OVER.now; g.font = `22px ${f.head}`; g.fillText(s.cost, t, z.small ? m - 9 : m + 1);
    if (z.small) { g.fillStyle = OVER.hint; g.font = `13px ${f.bold}`; g.fillText(s.at, t, m + 11); return; }
    if (s.foe) art(picture.hero(s.foe), z.w - GAP.pad - 36, m - 11, 34, 22); g.fillStyle = OVER.hint; g.font = `14px ${f.bold}`; g.textAlign = 'right'; g.fillText(s.at, z.w - GAP.pad - (s.foe ? 42 : 4), m + 1);
  });
  return e;
}
