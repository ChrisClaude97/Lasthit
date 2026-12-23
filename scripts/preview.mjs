/** Flattens `npm run export:web` into preview/: index.html, app.js, data.js and three fonts, all with relative paths. */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
rmSync('preview', { recursive: true, force: true }); mkdirSync('preview');
const files = readdirSync('dist', { recursive: true }).map(String);
let js = readFileSync(join('dist', files.find((f) => f.startsWith('_expo') && f.endsWith('.js'))), 'utf8').replace(/\n\/\/# source(MappingURL|URL)=.*/g, '');
for (const f of files.filter((x) => x.endsWith('.ttf'))) {
  const flat = basename(f).replace(/\.[0-9a-f]{32}\.ttf$/, '.ttf');
  cpSync(join('dist', f), join('preview', flat));
  if (!js.includes(`/${f}`)) throw new Error(`font path not found in the bundle: ${f}`);
  js = js.replaceAll(`/${f}`, flat);
}
// The preview page may not reach other sites, so it always shows the data it was built with.
const url = readFileSync('src/config.ts', 'utf8').match(/DATA_URL = '(.*)'/)[1];
if (url && !js.includes(url)) throw new Error('download address not found in the bundle');
if (url) js = js.replaceAll(url, '');
writeFileSync('preview/app.js', js);
// All the data goes in one file next to it: the preview never downloads anything.
writeFileSync('preview/data.js', `globalThis.LASTHIT_DATA=${JSON.stringify(Object.fromEntries(['snapshot', 'static', 'previous', 'notes', 'status'].map((n) => [n, JSON.parse(readFileSync(`src/data/${n}.json`, 'utf8'))])))};`);
writeFileSync('preview/index.html', `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>LastHit</title>
<meta name="claude:search" content="Phone preview of LastHit, a free unofficial Dota 2 guide app in Spanish and English: ranked win rates, hero skill orders, talents, items, combo pieces, lane matchups, farming pace, objectives, vision map, counters, a draft helper and hero of the week, each with its sample size, plus match timers and one-minute learning cards.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>html,body,#root{height:100%}body{margin:0;overflow:hidden;background:#082226;color:#F0F4EC;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);box-sizing:border-box}#root{display:flex;flex:1}:focus-visible{outline:2px solid #F0F4EC;outline-offset:2px}#wait{margin:auto;font:17px system-ui}</style></head>
<body><div id="root"><p id="wait">Cargando LastHit…</p></div><script src="data.js" defer></script><script src="app.js" defer></script></body></html>`);
