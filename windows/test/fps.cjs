/**
 * What the whole program costs the game, piece by piece: the stand-in alone, with any other window of the same size over it, with the panel beside it and with the
 * panel put away. Then the panel stays away for some minutes, as with a single screen, and the row has to go on counting.
 * Usage: node fps.cjs <dist> <LastHit.exe> <picture of the bar>
 */
const { spawn, execFileSync } = require('node:child_process'), { createServer } = require('node:http'), { existsSync, readFileSync, writeFileSync } = require('node:fs'), { join, extname } = require('node:path');
const { chromium } = require('playwright-core'), [dist, exe, bar] = process.argv.slice(2), wait = (ms) => new Promise((k) => setTimeout(k, ms)), KIND = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const ps = (code) => execFileSync('powershell', ['-NoProfile', '-Command', code], { encoding: 'utf8' }).trim(), hand = (code) => ps(`Add-Type -ReferencedAssemblies System.Drawing,System.Windows.Forms -Path hand.cs; ${code}`), front = () => hand("[H]::Front('Dota 2')");
const usage = () => Number(ps("$s=(Get-Process LastHit,msedgewebview2 -ErrorAction SilentlyContinue | Measure-Object -Property CPU -Sum).Sum; [string]::Format([cultureinfo]::InvariantCulture,'{0}',[double]$s)")), say = (x) => console.log('LOOK', x);
(async () => {
  try { ps('Set-DisplayResolution -Width 1920 -Height 1080 -Force'); await wait(2000); } catch (e) { say(e.message.split('\n')[0]); }
  createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = join(dist, p), file = extname(p) && existsSync(f) ? f : extname(p) ? null : join(dist, 'index.html'); if (!file) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': KIND[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)); }).listen(8123);
  const log = join(process.cwd(), 'game.log'); writeFileSync(log, ''); const game = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(__dirname, 'game.ps1'), '-bar', bar, '-here', __dirname, '-log', log, '-from', '800'], { stdio: 'inherit' }); await wait(7000);
  const seconds = () => [...readFileSync(log, 'utf8').matchAll(/second (\d+) ([\d.]+)/g)].map((x) => [+x[1], +x[2]]), found = {}, note = (n, x) => (found[n] ??= []).push(x), mean = (l) => l.reduce((a, x) => a + x, 0) / l.length;
  const stretch = async (what) => { await wait(1500); const c = usage(), t = Date.now(); await wait(1200); const k = seconds().length; await wait(12000); const l = seconds().slice(k), fps = mean(l.map((x) => x[0])), worst = l.map((x) => x[1]).sort((a, z) => a - z), cpu = (100 * (usage() - c)) / ((Date.now() - t) / 1000) / Number(process.env.NUMBER_OF_PROCESSORS || 1); note(what, fps); say(`${what}: ${fps.toFixed(1)} pictures a second, worst wait ${worst[worst.length - 1].toFixed(0)} ms, program ${cpu.toFixed(2)} %`); };
  const plain = async () => { const n = spawn('notepad'); await wait(1500); hand("[H]::Place('Untitled - Notepad', 1448, 41, 444, 892)"); front(); await stretch('another window over it'); n.kill(); await wait(500); front(); };
  try {
    front(); for (let i = 0; i < 2; i++) { await stretch('alone'); await plain(); }
    const app = spawn(exe, ['--test-page', 'http://localhost:8123/panel', '--test-log', 'app.log'], { stdio: 'inherit' }); let b; for (let i = 0; i < 40 && !b; i++) { await wait(1000); b = await chromium.connectOverCDP('http://127.0.0.1:9333').catch(() => null); } let p; for (let i = 0; i < 20 && !p; i++) { p = b.contexts().flatMap((c) => c.pages()).find((x) => x.url().startsWith('http')); if (!p) await wait(1000); } await wait(3000);
    const skip = p.getByRole('button', { name: /Seguir sin cuenta|Continue without an account/ }); if (await skip.count()) { await skip.first().dispatchEvent('click'); await p.goto('http://localhost:8123/panel'); await wait(3000); } front(); for (let i = 0; i < 20 && (await p.getByTestId('enemy').count()) < 5; i++) await wait(1000); say(`panel at ${hand("[H]::Where('LastHit')")}, ${await p.getByTestId('enemy').count()} rivals, row ${hand('[H]::Row()')}`);
    for (let i = 0; i < 3; i++) { await stretch('with the panel beside'); hand("[H]::Down('LastHit')"); await wait(600); front(); await stretch('with the panel put away'); if (i < 2) { hand("[H]::Up('LastHit')"); await wait(600); front(); } }
    // Seven minutes put away: a page nobody sees must not fall asleep.
    const paints = () => (readFileSync('app.log', 'utf8').match(/@\d+ paint/g) ?? []).length; let asleep = false; for (let i = 1; i <= 7; i++) { const n = paints(); await wait(60000); const did = paints() - n; if (did < 40) asleep = true; say(`put away, minute ${i}: ${did} pictures of the row, hidden ${await p.evaluate(() => document.hidden)}, row ${hand('[H]::Row()')}`); }
    hand("[H]::Photo('screen.jpg')"); say(asleep ? 'NO  the row falls asleep' : 'OK  the row goes on with the panel put away'); app.kill(); await wait(4000); front(); for (let i = 0; i < 2; i++) { await stretch('alone'); await plain(); }
    for (const [k, l] of Object.entries(found)) say(`${k}: ${mean(l).toFixed(1)} (${l.map((x) => x.toFixed(1)).join(', ')})`); game.kill(); process.exit(asleep ? 1 : 0);
  } catch (e) { say(e.stack); game.kill(); process.exit(1); }
})();
