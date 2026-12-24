/**
 * Finishes the website after building it.
 * 1. Puts the data next to the page as files of their own: a small first part and the rest. Their names change with their content.
 * 2. Makes a small copy (.br) of every heavy file, once. The server only has to send it.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';
import { BIG, lighten } from '../src/whole.ts';

const dist = fileURLToPath(new URL('../dist/', import.meta.url)), small = promisify(brotliCompress);
const data = Object.fromEntries(['snapshot', 'static', 'notes', 'status'].map((n) => [n, JSON.parse(readFileSync(new URL(`../src/data/${n}.json`, import.meta.url), 'utf8'))]));
mkdirSync(`${dist}data`, { recursive: true });
const put = (name, x) => { const text = JSON.stringify(x), f = `data/${name}-${createHash('sha256').update(text).digest('hex').slice(0, 16)}.json`; writeFileSync(dist + f, text); return `/${f}`; };
const names = [put('core', lighten(data)), ...BIG.map((n) => put(n, data[n]))], marks = put('marks', JSON.parse(readFileSync(new URL('../src/data/marks.json', import.meta.url), 'utf8'))), page = readFileSync(`${dist}index.html`, 'utf8'), head = `<meta name="lasthit-marks" content="${marks}"><meta name="lasthit-data" content="${names.join(' ')}"><link rel="preload" href="${names[0]}" as="fetch" crossorigin="anonymous">`;
if (!page.includes('</head>')) throw new Error('the page has no head');
writeFileSync(`${dist}index.html`, page.replace(/<meta name="lasthit-data".*?crossorigin="anonymous">/, '').replace('</head>', `${head}</head>`));

const files = readdirSync(dist, { recursive: true }).map((f) => dist + f).filter((f) => /\.(js|css|json|webmanifest|svg|ttf)$/.test(f) && statSync(f).size > 1000);
let before = 0, after = 0; const sent = {};
await Promise.all(files.map(async (f) => {
  const raw = readFileSync(f), z = await small(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } });
  if (z.length < raw.length) { writeFileSync(`${f}.br`, z); before += raw.length; after += z.length; if (/\.js$|[\\/]data[\\/]/.test(f)) sent[f.slice(dist.length)] = z.length; }
}));
console.log(`Packed ${files.length} files: ${Math.round(before / 1000)} kB to ${Math.round(after / 1000)} kB`);
for (const [f, n] of Object.entries(sent).sort((a, b) => b[1] - a[1])) console.log(`  ${Math.round(n / 1000)} kB ${f}`);
