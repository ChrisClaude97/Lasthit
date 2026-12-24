// The live site on a simulated iPhone: types a hero in the search boxes and prints what is on screen, with a small picture of the whole phone.
const { execSync, spawn } = require('node:child_process'), { readFileSync } = require('node:fs');
const SITE = process.env.SITE || 'https://playlasthit.com', sh = (x) => execSync(x, { encoding: 'utf8' }), wait = (ms) => new Promise((k) => setTimeout(k, ms));
(async () => {
  const all = Object.entries(JSON.parse(sh('xcrun simctl list devices available -j')).devices).flatMap(([os, l]) => l.map((d) => ({ ...d, os: os.split('.').pop() }))).filter((d) => /^iPhone \d+$/.test(d.name)), phone = all[all.length - 1];
  console.log('LOOK phone', phone.name, phone.os); sh(`xcrun simctl boot ${phone.udid} || true`); sh(`xcrun simctl bootstatus ${phone.udid} -b`);
  try { sh('defaults write com.apple.iphonesimulator ConnectHardwareKeyboard -bool false'); sh('open -a Simulator || true'); } catch { /* Only the keyboard is lost. */ }
  spawn('safaridriver', ['-p', '4444'], { stdio: 'inherit' }); await wait(2500);
  const ask = async (m, p, b) => { const r = await fetch(`http://localhost:4444${p}`, { method: m, body: b === undefined ? undefined : JSON.stringify(b) }), j = await r.json(); if (j.value?.error) throw new Error(`${p}: ${j.value.error} ${j.value.message}`); return j.value; };
  let s; for (let i = 0; i < 4 && !s; i++) try { s = (await ask('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': phone.udid } } })).sessionId; } catch (e) { console.log('LOOK session', e.message); await wait(8000); }
  const js = (f, ...a) => ask('POST', `/session/${s}/execute/sync`, { script: `return (${f})(...arguments)`, args: a }), at = async (css) => Object.values(await ask('POST', `/session/${s}/element`, { using: 'css selector', value: css }))[0];
  const tap = (label) => js((x) => { const e = [...document.querySelectorAll('[role=button],[role=tab],button')].filter((b) => b.offsetParent && b.textContent.trim() === x)[0]; e?.click(); return !!e; }, label);
  const shot = (name) => { sh(`xcrun simctl io ${phone.udid} screenshot /tmp/${name}.png`); sh(`sips -Z 620 -s format jpeg -s formatOptions 45 /tmp/${name}.png --out /tmp/${name}.jpg`); console.log(`PIC ${name} ${readFileSync(`/tmp/${name}.jpg`).toString('base64')}`); };
  await ask('POST', `/session/${s}/url`, { url: SITE }); await wait(6000); console.log('LOOK skip', await tap('Seguir sin cuenta') || await tap('Continue without an account')); await wait(3000);
  for (const [tab, box] of [['Draft', '#draft-search'], ['Inicio', '#home-search']]) {
    console.log('LOOK tab', tab, await tap(tab) || await tap('Home')); await wait(3500); shot(`${tab}-0`);
    const e = await at(box); await ask('POST', `/session/${s}/element/${e}/click`, {}); await wait(1500); await ask('POST', `/session/${s}/element/${e}/value`, { text: 'pud' }); await wait(1500);
    console.log('LOOK', tab, JSON.stringify(await js((b) => ({ value: document.querySelector(b).value, focus: document.activeElement?.id, inner: innerHeight, seen: visualViewport.height, top: visualViewport.offsetTop, box: document.querySelector(b).getBoundingClientRect().top, pudge: [...document.querySelectorAll('[dir=auto]')].filter((x) => x.offsetParent && x.textContent === 'Pudge').map((x) => x.getBoundingClientRect().top) }), box))); shot(`${tab}-1`);
  }
  process.exit(0);
})().catch((e) => { console.log('LOOK failed', e.message); process.exit(1); });
