/**
 * What copying pieces of the screen costs the game: the way it was done until 1.4.0 and the way it is done now.
 * On an ordinary screen and, if this Windows lets us, on a 4K one. Usage: node eyes.cjs <picture of the bar> <Eye.cs>
 */
const { spawn, execFileSync } = require('node:child_process'), { readFileSync, writeFileSync } = require('node:fs'), { join } = require('node:path');
const [bar, source] = process.argv.slice(2), wait = (ms) => new Promise((k) => setTimeout(k, ms)), say = (x) => console.log('LOOK', x), ps = (code) => execFileSync('powershell', ['-NoProfile', '-Command', code], { encoding: 'utf8' }).trim();
const front = () => ps("Add-Type -ReferencedAssemblies System.Drawing,System.Windows.Forms -Path hand.cs; [H]::Front('Dota 2')"), mean = (l) => l.reduce((a, x) => a + x, 0) / l.length;
/** The same three pieces, as they were copied until 1.4.0 (made smaller on the way, one after another) and as they are now (as they are first, and apart): every 2 seconds, more often than the program does. */
const PLANS = [['alone', '', 0], ['three pieces, the old way', 'clock,items,map', 2000], ['three pieces, the new way', '+clock,+items,+map', 2000]];
(async () => {
  let bad = false;
  for (const [w, h] of [[1920, 1080], [3840, 2160]]) {
    try { ps(`Set-DisplayResolution -Width ${w} -Height ${h} -Force`); await wait(2500); } catch (e) { say(`${w}x${h}: ${e.message.split('\n')[1] ?? e.message}`); continue; }
    const size = ps('Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.Screen]::PrimaryScreen.Bounds.Size.ToString()'); say(`screen ${size}`); if (!size.includes(`Width=${w}`)) { say(`this Windows has no ${w}x${h} screen`); continue; }
    const log = join(process.cwd(), `game${h}.log`); writeFileSync(log, ''); const game = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(__dirname, 'game.ps1'), '-bar', bar, '-here', __dirname, '-log', log, '-from', '800'], { stdio: 'inherit' }); await wait(7000); front();
    const seconds = () => [...readFileSync(log, 'utf8').matchAll(/second (\d+) ([\d.]+)/g)].map((x) => [+x[1], +x[2]]), all = new Map();
    for (let round = 0; round < 3; round++) for (const [name, pieces, every] of PLANS) {
      let said = ''; const eye = pieces ? spawn('pwsh', ['-NoProfile', '-File', 'eye.ps1', '-source', source, '-pieces', pieces, '-every', `${every}`, '-seconds', '11']) : null; eye?.stdout.on('data', (d) => { said += d; }); eye?.stderr.on('data', (d) => { said += d; });
      const done = eye && new Promise((k) => eye.on('exit', k)); await wait(5000); const n = seconds().length; await wait(8000); const l = seconds().slice(n); if (eye) await done;
      const got = all.get(name) ?? { fps: [], worst: [] }; got.fps.push(mean(l.map((x) => x[0]))); got.worst.push(Math.max(...l.map((x) => x[1]))); all.set(name, got); if (said && round === 0) say(`   ${name}: ${said.trim().slice(0, 600)}`); if (/no game|error/i.test(said)) bad = true;
    }
    for (const [name, g] of all) say(`${h} ${name}: ${mean(g.fps).toFixed(1)} pictures a second (${g.fps.map((x) => x.toFixed(1)).join(', ')}), worst wait ${g.worst.map((x) => x.toFixed(0)).join(', ')} ms`);
    game.kill(); await wait(2000);
  }
  process.exit(bad ? 1 : 0);
})();
