/** Makes a small copy (.br) of every heavy file of the website, once, while building. The server only has to send it. */
import { brotliCompress, constants } from 'node:zlib';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { promisify } from 'node:util';

const dist = new URL('../dist/', import.meta.url).pathname, small = promisify(brotliCompress);
const files = readdirSync(dist, { recursive: true }).map((f) => dist + f).filter((f) => /\.(js|css|json|webmanifest|svg|ttf)$/.test(f) && statSync(f).size > 1000);
let before = 0, after = 0;
await Promise.all(files.map(async (f) => {
  const raw = readFileSync(f), z = await small(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } });
  if (z.length < raw.length) { writeFileSync(`${f}.br`, z); before += raw.length; after += z.length; }
}));
console.log(`Packed ${files.length} files: ${Math.round(before / 1000)} kB to ${Math.round(after / 1000)} kB`);
