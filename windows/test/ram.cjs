/**
 * How much memory the program takes on a real Windows, the one offered today and the new one, one after the other in the same computer: with its window open, put away without the game,
 * in a match, and after the game is closed. And that the new one opens with Windows only if asked, waits put away without a page, and wakes up by itself when the game opens.
 * The number is the one of the Task Manager: the private memory of the program and of the pieces of Edge that it opens.
 * Usage: node ram.cjs <dist> <new LastHit.exe> <LastHit.exe offered today> <picture of the bar>
 */
const { spawn, execFileSync } = require('node:child_process'), { createServer } = require('node:http'), { existsSync, readFileSync, writeFileSync } = require('node:fs'), { join, extname } = require('node:path');
const { chromium } = require('playwright-core'), [dist, fresh, today, bar] = process.argv.slice(2), wait = (ms) => new Promise((k) => setTimeout(k, ms)), KIND = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const ps = (code) => execFileSync('powershell', ['-NoProfile', '-Command', code], { encoding: 'utf8' }).trim(), hand = (code) => ps(`Add-Type -ReferencedAssemblies System.Drawing,System.Windows.Forms -Path hand.cs; ${code}`);
const say = (x) => console.log('LOOK', x); let ok = true; const must = (x, what) => { say(`${x ? 'OK ' : 'NO '} ${what}`); if (!x) ok = false; };
const now = () => { const [mb, n, cpu] = ps("$p=Get-CimInstance Win32_PerfRawData_PerfProc_Process | Where-Object { $_.Name -match '^(LastHit|msedgewebview2)' }; $s=(Get-Process LastHit,msedgewebview2 -ErrorAction SilentlyContinue | Measure-Object -Property CPU -Sum).Sum; [string]::Format([cultureinfo]::InvariantCulture,'{0} {1} {2}',[double](($p | Measure-Object -Property WorkingSetPrivate -Sum).Sum/1MB),@($p).Count,[double]$s)").split(' ').map(Number); return { mb, n, cpu }; };
(async () => {
  try { ps('Set-DisplayResolution -Width 1920 -Height 1080 -Force'); await wait(2000); } catch (e) { say(e.message.split('\n')[0]); }
  createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = join(dist, p), file = extname(p) && existsSync(f) ? f : extname(p) ? null : join(dist, 'index.html'); if (!file) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': KIND[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)); }).listen(8123);
  const base = now(); say(`before anything: ${base.mb.toFixed(1)} MB in ${base.n}`); const seen = {};
  const play = () => spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(__dirname, 'game.ps1'), '-bar', bar, '-here', __dirname, '-log', join(process.cwd(), 'ram-game.log'), '-from', '760'], { stdio: 'inherit' });
  const measure = async (who, what) => { const l = [], a = now(), t = Date.now(); for (let i = 0; i < 5; i++) { await wait(3000); l.push(now()); } const b = l[4], mid = l.map((x) => x.mb).sort((x, y) => x - y)[2] - base.mb, cpu = (100 * (b.cpu - a.cpu)) / ((Date.now() - t) / 1000) / Number(process.env.NUMBER_OF_PROCESSORS || 1); (seen[what] ??= {})[who] = { mb: mid, n: b.n - base.n, cpu }; say(`${who}, ${what}: ${mid.toFixed(1)} MB in ${b.n - base.n} processes, ${cpu.toFixed(2)} % of the computer`); return mid; };
  const page = async () => { let b, p; for (let i = 0; i < 40 && !p; i++) { await wait(1000); b ??= await chromium.connectOverCDP('http://127.0.0.1:9333').catch(() => null); p = b?.contexts().flatMap((c) => c.pages()).find((x) => x.url().startsWith('http')); } if (!p) throw new Error('no page'); return { b, p }; };
  const five = async (p) => { for (let i = 0; i < 40 && (await p.getByTestId('enemy').count()) < 5; i++) await wait(1000); return p.getByTestId('enemy').count(); };
  for (const [who, exe] of [['today', today], ['new', fresh]]) {
    let app, game; const log = join(process.cwd(), `ram-${who}.log`); writeFileSync(log, ''); try {
      app = spawn(exe, ['--test-page', 'http://localhost:8123/panel', '--test-log', log], { stdio: 'inherit' }); let { b, p } = await page(); say(await p.evaluate(() => navigator.userAgent.split(' ').pop())); await wait(15000); await measure(who, 'window open');
      if (who === 'new') {
        const key = () => ps("(Get-ItemProperty 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run' -ErrorAction SilentlyContinue).LastHit"); must(key() === '', 'it does not open with Windows unless asked'); await p.getByTestId('tab-over').dispatchEvent('click'); await wait(1500); const s = p.getByRole('switch', { name: /^(Abrir LastHit con Windows|Open LastHit with Windows)$/ });
        await s.dispatchEvent('click'); await wait(1500); const line = key(); must(line.startsWith('"') && line.endsWith('LastHit.exe" --start min') && (await s.isChecked()), `asked, Windows opens it put away: ${line.replace(/.*\\/, '')}`); await s.dispatchEvent('click'); await wait(1500); must(key() === '' && !(await s.isChecked()), 'and turned off, it is taken out of the list'); await p.getByTestId('tab-game').dispatchEvent('click');
      }
      await b.close().catch(() => {}); hand("[H]::Down('LastHit')"); await wait(80000); await measure(who, 'put away, without the game'); if (who === 'new') must(/asleep/.test(readFileSync(log, 'utf8')), 'without the game its page is closed');
      game = play(); await wait(8000); hand("[H]::Front('Dota 2')"); ({ b, p } = await page()); must((await five(p)) === 5, `${who}: the five rivals found alone, put away all the time`); await wait(25000); await measure(who, 'in a match'); must(hand('[H]::Row()').startsWith('seen'), `${who}: with the row over the game`); await b.close().catch(() => {});
      game.kill(); game = null; await wait(85000); await measure(who, 'after closing the game');
    } catch (e) { ok = false; say(`${who} failed: ${e.message}`); }
    game?.kill(); app?.kill(); await wait(3000); try { ps('Get-Process msedgewebview2 -ErrorAction SilentlyContinue | Stop-Process -Force'); } catch { /* None left. */ } await wait(2000); say(`${who}: ${readFileSync(log, 'utf8').split(/\r?\n/).filter((x) => x && !x.startsWith('@')).join(' | ').slice(0, 900)}`);
  }
  // As Windows opens it: put away from the first moment.
  { let app, game; writeFileSync('ram-boot.log', ''); try {
    app = spawn(fresh, ['--start', 'min', '--test-page', 'http://localhost:8123/panel', '--test-log', 'ram-boot.log'], { stdio: 'inherit' }); await wait(15000); must(/waiting for the game/.test(readFileSync('ram-boot.log', 'utf8')) && now().n - base.n === 1, 'opened with Windows it waits with one process and no page'); await measure('new', 'opened with Windows, waiting');
    game = play(); await wait(8000); hand("[H]::Front('Dota 2')"); const { p } = await page(); must((await five(p)) === 5, 'and when the game opens it finds the match by itself'); await wait(6000); must(hand('[H]::Row()').startsWith('seen'), 'with the row over the game');
  } catch (e) { ok = false; say(`with Windows failed: ${e.message}`); } game?.kill(); app?.kill(); }
  for (const [what, x] of Object.entries(seen)) say(`= ${what}: ${x.today ? `${x.today.mb.toFixed(0)} MB in ${x.today.n} (${x.today.cpu.toFixed(2)} %)` : 'nothing'} today, ${x.new ? `${x.new.mb.toFixed(0)} MB in ${x.new.n} (${x.new.cpu.toFixed(2)} %)` : 'nothing'} new`);
  for (const [what, x] of Object.entries(seen)) if (x.today && x.new) must(x.new.mb <= x.today.mb * 1.05, `${what}: no more than today`);
  process.exit(ok ? 0 : 1);
})();
