// The live site on a simulated iPhone: types a hero in the search boxes and prints what is on screen, with a small picture of the whole phone.
const { execSync, spawn } = require('node:child_process'), { createServer } = require('node:http'), { readFileSync } = require('node:fs');
const SITE = process.env.SITE || 'https://playlasthit.com', sh = (x) => execSync(x, { encoding: 'utf8' }), wait = (ms) => new Promise((k) => setTimeout(k, ms));
(async () => {
  const all = Object.entries(JSON.parse(sh('xcrun simctl list devices available -j')).devices).flatMap(([os, l]) => l.map((d) => ({ ...d, os: os.split('.').pop() }))).filter((d) => /^iPhone \d+$/.test(d.name)), phone = all[all.length - 1];
  console.log('LOOK phone', phone.name, phone.os); sh(`xcrun simctl boot ${phone.udid} || true`); sh(`xcrun simctl bootstatus ${phone.udid} -b`);
  try { sh('defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false'); sh('open -a Simulator || true'); } catch { /* Only the keyboard is lost. */ }
  const drive = () => { const d = spawn('safaridriver', ['-p', '4444'], { stdio: 'inherit' }); d.on('exit', (code) => console.log('LOOK driver closed', code)); }; drive();
  // A slow machine takes a while to open the driver: it is asked until it answers.
  const awake = async () => { for (let i = 0; i < 45; i++) { try { await fetch('http://localhost:4444/status'); return true; } catch { await wait(1000); } } return false; }; console.log('LOOK driver', await awake());
  const ask = async (m, p, b) => { const r = await fetch(`http://localhost:4444${p}`, { method: m, body: b === undefined ? undefined : JSON.stringify(b) }), j = await r.json(); if (j.value?.error) throw new Error(`${p}: ${j.value.error} ${j.value.message}`); return j.value; };
  let s; for (let i = 0; i < 4 && !s; i++) try { s = (await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': phone.udid } } })).sessionId; } catch (e) { console.log('LOOK session', e.message, e.cause?.code ?? ''); if (e.cause?.code === 'ECONNREFUSED') drive(); await wait(6000); console.log('LOOK driver', await awake()); }
  const js = (f, ...a) => ask('POST', `/session/${s}/execute/sync`, { script: `return (${f})(...arguments)`, args: a }), at = async (css) => Object.values(await ask('POST', `/session/${s}/element`, { using: 'css selector', value: css }))[0];
  const tap = (label) => js((x) => { const e = [...document.querySelectorAll('[role=button],[role=tab],button')].filter((b) => b.offsetParent && b.textContent.trim() === x)[0]; e?.click(); return !!e; }, label);
  const shot = (name) => { sh(`xcrun simctl io ${phone.udid} screenshot /tmp/${name}.png`); sh(`sips -Z 620 -s format jpeg -s formatOptions 45 /tmp/${name}.png --out /tmp/${name}.jpg`); console.log(`PIC ${name} ${readFileSync(`/tmp/${name}.jpg`).toString('base64')}`); };
  // What the box receives, event by event.
  const listen = (box) => js((b) => { const e = document.querySelector(b); window.__seen = []; ['focus', 'keydown', 'beforeinput', 'input', 'change', 'keyup', 'blur'].forEach((k) => e.addEventListener(k, (x) => window.__seen.push(`${k}:${x.key || x.data || ''}:${e.value}`), true)); }, box);
  const type = async (box, how) => {
    const e = await at(box); await listen(box);
    if (how === 'touch') { const r = await js((b) => { const x = document.querySelector(b).getBoundingClientRect(); return [Math.round(x.left + 60), Math.round(x.top + x.height / 2)]; }, box); await ask('POST', `/session/${s}/actions`, { actions: [{ type: 'pointer', id: 'f', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: r[0], y: r[1] }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 80 }, { type: 'pointerUp', button: 0 }] }] }); } else await ask('POST', `/session/${s}/element/${e}/click`, {});
    await wait(1500); if (how === 'touch') await ask('POST', `/session/${s}/actions`, { actions: [{ type: 'key', id: 'k', actions: [...'pud'].flatMap((k) => [{ type: 'keyDown', value: k }, { type: 'keyUp', value: k }]) }] }); else await ask('POST', `/session/${s}/element/${e}/value`, { text: 'pud' }); await wait(1500);
    return js((b) => ({ value: document.querySelector(b).value, focus: document.activeElement?.id, inner: innerHeight, seen: visualViewport.height, top: visualViewport.offsetTop, box: Math.round(document.querySelector(b).getBoundingClientRect().top), events: window.__seen, pudge: [...document.querySelectorAll('[aria-label=Pudge],[dir=auto]')].filter((x) => x.offsetParent && (x.ariaLabel === 'Pudge' || x.textContent === 'Pudge')).map((x) => Math.round(x.getBoundingClientRect().top)) }), box);
  };
  const go = async (name, box, how) => { try { console.log('LOOK', name, how, JSON.stringify(await type(box, how))); } catch (e) { console.log('LOOK', name, how, 'failed', e.message); } shot(`${name}-${how}`); };
  // A plain box first: what fails there too is the tool and not the site.
  createServer((_, r) => r.end('<meta name=viewport content="width=device-width"><p>plain</p><input id=plain style="font-size:20px;width:80%">')).listen(8099);
  await ask('POST', `/session/${s}/url`, { url: 'http://localhost:8099/' }); await wait(2500); await go('plain', '#plain', 'click'); await go('plain', '#plain', 'touch');
  await ask('POST', `/session/${s}/url`, { url: SITE }); await wait(6000); console.log('LOOK skip', await tap('Seguir sin cuenta') || await tap('Continue without an account')); await wait(3000);
  for (const [tab, box] of [['Draft', '#draft-search'], ['Inicio', '#home-search']]) { console.log('LOOK tab', tab, await tap(tab) || await tap('Home')); await wait(3500); shot(`${tab}-0`); await go(tab, box, 'click'); await go(tab, box, 'touch'); }
  process.exit(0);
})().catch((e) => { console.log('LOOK failed', e.message); process.exit(1); });
