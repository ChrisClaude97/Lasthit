/**
 * Proves the Windows program on a real Windows, with a stand-in for the game in front: it finds the ten places and the clock by itself,
 * and a key pressed while the other window is in front starts the countdown. Usage: node check.cjs <dist> <LastHit.exe> <picture>
 */
const { spawn, execFileSync } = require('node:child_process'), { createServer } = require('node:http'), { existsSync, readFileSync, writeFileSync } = require('node:fs'), { join, extname } = require('node:path');
const { chromium } = require('playwright-core'), [dist, exe, picture] = process.argv.slice(2), wait = (ms) => new Promise((k) => setTimeout(k, ms)), KIND = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const ps = (code) => execFileSync('powershell', ['-NoProfile', '-Command', code], { encoding: 'utf8' }).trim();
/** Puts the game in front and presses a key as a keyboard does. */
const KEYS = "Add-Type -Name K -Namespace W -MemberDefinition '[DllImport(\"user32.dll\")] public static extern void keybd_event(byte k, byte s, uint f, IntPtr e); [DllImport(\"user32.dll\")] public static extern bool SetForegroundWindow(IntPtr w); [DllImport(\"user32.dll\")] public static extern IntPtr GetForegroundWindow(); [DllImport(\"user32.dll\", CharSet=CharSet.Unicode)] public static extern IntPtr FindWindow(string c, string t); [DllImport(\"user32.dll\", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr w, System.Text.StringBuilder s, int n);';";
const front = () => ps(`${KEYS} $w=[W.K]::FindWindow([NullString]::Value,'Dota 2'); [W.K]::keybd_event(0x12,0,0,0); [void][W.K]::SetForegroundWindow($w); [W.K]::keybd_event(0x12,0,2,0); Start-Sleep -Milliseconds 300; $s=New-Object System.Text.StringBuilder 200; [void][W.K]::GetWindowText([W.K]::GetForegroundWindow(),$s,200); $s.ToString()`);
const press = (...vk) => ps(`${KEYS} ${vk.map((k) => `[W.K]::keybd_event(${k},0,0,0);`).join(' ')} Start-Sleep -Milliseconds 60; ${[...vk].reverse().map((k) => `[W.K]::keybd_event(${k},0,2,0);`).join(' ')}`);
const usage = () => Number(ps("$s=(Get-Process LastHit,msedgewebview2 -ErrorAction SilentlyContinue | Measure-Object -Property CPU -Sum).Sum; [string]::Format([cultureinfo]::InvariantCulture,'{0}',$s)"));
(async () => {
  const site = createServer((q, r) => { const p = decodeURIComponent(q.url.split('?')[0]), f = join(dist, p); const file = extname(p) && existsSync(f) ? f : extname(p) ? null : join(dist, 'index.html'); if (!file) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': KIND[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file)); }).listen(8123);
  writeFileSync('game.log', ''); const game = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(__dirname, 'game.ps1'), '-picture', picture, '-log', 'game.log'], { stdio: 'inherit' }); await wait(6000);
  const app = spawn(exe, ['--test-page', 'http://localhost:8123/panel', '--test-log', 'app.log'], { env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=9333' }, stdio: 'inherit' });
  let b; for (let i = 0; i < 40 && !b; i++) { await wait(1000); b = await chromium.connectOverCDP('http://127.0.0.1:9333').catch(() => null); if (app.exitCode !== null) break; }
  const say = (x) => console.log('LOOK', x); let ok = true; const must = (x, what) => { say(`${x ? 'OK ' : 'NO '} ${what}`); if (!x) ok = false; };
  try {
    if (!b) throw new Error('the program did not open its page'); const p = b.contexts()[0].pages()[0]; p.on('pageerror', (e) => say(`page error ${e.message}`)); await wait(4000);
    const skip = p.getByRole('button', { name: /Seguir sin cuenta|Continue without an account/ }); if (await skip.count()) { await skip.first().click(); await p.goto('http://localhost:8123/panel'); await wait(4000); }
    const text = async (id) => (await p.getByTestId(id).allInnerTexts()).join(' / ').replace(/\n+/g, ' | '); say(await p.evaluate(() => navigator.userAgent.split(' ').pop()));
    say(`in front: ${front()}`); for (let i = 0; i < 20 && !(await p.getByTestId('enemy').count()); i++) await wait(1000); await wait(6000); say(`auto: ${await text('auto')}`); say(`clock: ${await text('clock')}`); const n = await p.getByTestId('enemy').count(); must(n >= 4, `${n} rivals found alone`);
    await p.getByTestId('tab-keys').click(); await p.getByRole('button', { name: /Usar el teclado numérico|Use the number pad/ }).click(); await wait(1500); say(`refused by Windows: ${(await p.getByText(/Windows no me deja|Windows doesn't let/).count())}`);
    must(front() === 'Dota 2', 'the game is in front'); const before = await text('enemy'); press(0x11, 0x62); await wait(400); press(0x12, 0x63); await wait(400); press(0x64); press(0x61); await wait(1500); const after = await text('enemy'); say(`before: ${before}`); say(`after: ${after}`);
    must(/1:3\d|1:2\d/.test(after) && /[78]:\d\d/.test(after), 'keys pressed with the game in front start the countdowns'); say(`the game got: ${readFileSync('game.log', 'utf8').replace(/\s+/g, ' ')}`);
    await p.screenshot({ path: 'panel.jpg', type: 'jpeg', quality: 60 }).catch((e) => say(e.message)); const c0 = usage(), t0 = Date.now(); await wait(40000); const s = (Date.now() - t0) / 1000; say(`processor: ${(usage() - c0).toFixed(2)} s in ${s.toFixed(0)} s, ${((100 * (usage() - c0)) / s / Number(process.env.NUMBER_OF_PROCESSORS || 1)).toFixed(2)} % of the computer`);
  } catch (e) { ok = false; say(`failed: ${e.message}`); }
  try { ps("Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i=New-Object System.Drawing.Bitmap $b.Width,$b.Height; $g=[System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen($b.Location,[System.Drawing.Point]::Empty,$b.Size); $i.Save('screen.jpg',[System.Drawing.Imaging.ImageFormat]::Jpeg)"); } catch (e) { say(e.message); }
  if (existsSync('app.log')) say(`program: ${readFileSync('app.log', 'utf8').trim().replace(/\r?\n/g, ' | ')}`); app.kill(); game.kill(); site.close(); process.exit(ok ? 0 : 1);
})();
