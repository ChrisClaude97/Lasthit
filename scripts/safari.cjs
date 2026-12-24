// Types a hero in the search boxes of the live site with WebKit, the engine of every browser on an iPhone.
const { webkit, devices } = require('playwright');
const SITE = 'https://playlasthit.com', text = async (p) => (await p.innerText('body')).replace(/\n+/g, ' | ');
(async () => {
  const b = await webkit.launch();
  for (const [name, opts] of [['iPhone', devices['iPhone 14']], ['Mac', { viewport: { width: 1440, height: 900 } }]]) {
    const cx = await b.newContext({ ...opts, locale: 'es-MX' }), p = await cx.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
    await p.goto(SITE); await p.getByRole('button', { name: 'Seguir sin cuenta' }).click({ timeout: 60000 }); await p.waitForTimeout(2500);
    for (const [tab, box] of [['Inicio', '#home-search'], ['Héroes', '#list-search'], ['Creadores', '#creator-search'], ['Draft', '#draft-search']]) {
      await p.getByRole('tab', { name: tab, exact: true }).click(); await p.waitForTimeout(2500); const x = p.locator(box); if (!(await x.count())) { console.log(name, tab, 'NO BOX', (await text(p)).slice(0, 300)); continue; }
      if (opts.hasTouch) await x.tap(); else await x.click(); await p.keyboard.type('pud', { delay: 150 }); await p.waitForTimeout(900);
      const seen = await p.evaluate(() => [...document.querySelectorAll('[dir="auto"]')].filter((e) => e.offsetParent && e.textContent === 'Pudge').map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}`; }));
      console.log(name, tab, 'box:', await x.inputValue(), 'Pudge at:', JSON.stringify(seen), seen.length ? '' : (await text(p)).slice(0, 400));
    }
    console.log(name, 'errors', JSON.stringify(errs.slice(0, 6))); await cx.close();
  }
  await b.close();
})();
