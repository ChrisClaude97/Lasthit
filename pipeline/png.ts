/** Opens a PNG picture: enough for Valve's portraits and icons (8 bits a colour). */
import { inflateSync } from 'node:zlib';
import type { Pic } from '../src/scan/see';

export function png(b: Buffer): Pic {
  if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('Not a PNG');
  let at = 8, w = 0, h = 0, kind = 0, laced = false, table: Buffer | null = null, clear: Buffer | null = null; const parts: Buffer[] = [];
  while (at < b.length) {
    const n = b.readUInt32BE(at), name = b.toString('latin1', at + 4, at + 8), d = b.subarray(at + 8, at + 8 + n); at += 12 + n;
    if (name === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); kind = d[9]; laced = d[12] === 1; if (d[8] !== 8 || d[12] > 1) throw new Error(`PNG with ${d[8]} bits, interlace ${d[12]}`); }
    else if (name === 'PLTE') table = d; else if (name === 'tRNS') clear = d; else if (name === 'IDAT') parts.push(d); else if (name === 'IEND') break;
  }
  const by = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[kind], raw = inflateSync(Buffer.concat(parts)), out = new Uint8Array(w * h * 4); let from = 0;
  if (!by) throw new Error(`PNG of kind ${kind}`);
  // An interlaced one comes in seven passes, each with its own dots: where it starts and how far apart they are.
  for (const [x0, y0, dx, dy] of laced ? [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]] : [[0, 0, 1, 1]]) {
   const W = Math.ceil((w - x0) / dx), H = Math.ceil((h - y0) / dy), line = W * by, cur = new Uint8Array(Math.max(0, line)), up = new Uint8Array(Math.max(0, line)); if (W <= 0 || H <= 0) continue;
   for (let y = 0; y < H; y++) {
    const f = raw[from];
    for (let i = 0; i < line; i++) {
      const a = i >= by ? cur[i - by] : 0, u = up[i], c = i >= by ? up[i - by] : 0; let p = 0;
      if (f === 1) p = a; else if (f === 2) p = u; else if (f === 3) p = (a + u) >> 1;
      else if (f === 4) { const q = a + u - c, x = Math.abs(q - a), z = Math.abs(q - u), k = Math.abs(q - c); p = x <= z && x <= k ? a : z <= k ? u : c; }
      cur[i] = raw[from + 1 + i] + p;
    }
    for (let x = 0; x < W; x++) {
      const o = ((y0 + y * dy) * w + x0 + x * dx) * 4, i = x * by;
      if (kind === 3) { const k = cur[i]; out[o] = table![k * 3]; out[o + 1] = table![k * 3 + 1]; out[o + 2] = table![k * 3 + 2]; out[o + 3] = clear && k < clear.length ? clear[k] : 255; }
      else if (by < 3) { out[o] = out[o + 1] = out[o + 2] = cur[i]; out[o + 3] = by === 2 ? cur[i + 1] : 255; }
      else { out[o] = cur[i]; out[o + 1] = cur[i + 1]; out[o + 2] = cur[i + 2]; out[o + 3] = by === 4 ? cur[i + 3] : 255; }
    }
    up.set(cur); from += line + 1;
   }
  }
  return { w, h, data: out };
}
