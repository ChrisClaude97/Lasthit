import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { frontText } from '../src/frontText';
import { doorText } from '../src/doorText';
import { addressOf, linkOf, lostOf, PANEL, pageOf, type PanelTab } from '../src/routes';
import { findParts, PARTS } from '../src/sections';
import type { StaticData } from '../src/types';

const read = (f: string) => readFileSync(f, 'utf8'), { heroes } = JSON.parse(read('src/data/static.json')) as StaticData, LANGS = ['es', 'en'] as const;
test('every tab of the live panel has its own link, and an unknown one says that it leads nowhere', () => {
  for (const k of Object.keys(PANEL) as PanelTab[]) { const link = linkOf({ k: 'panel', tab: k }, heroes); assert.equal(link, `/panel/${PANEL[k]}`); assert.deepEqual(pageOf(link, heroes), { k: 'panel', tab: k }); assert.equal(lostOf(link, heroes), null); }
  assert.equal(addressOf({ k: 'panel', tab: 'over' }, heroes), '/panel', 'the page writes its tab after it, like the map'); assert.equal(lostOf('/panel/nada', heroes)?.k, 'lost');
  assert.match(read('App.tsx'), /<Panel tab=\{p\.tab\} \/>/);
});
test('the search opens what it promises: Steam goes to its own page, that says it needs an account', () => {
  for (const l of LANGS) {
    const [steam] = findParts('steam', l).list; assert.equal(steam.id, 'steam'); assert.deepEqual(steam.to, { k: 'summary' }); assert.match(steam.what[l], l === 'es' ? /hace falta tu cuenta/ : /needs your LastHit account/);
    assert.equal(findParts('overlay', l).list[0].id, 'overlay'); assert.equal(findParts(l === 'es' ? 'voz' : 'voice', l).list[0].id, 'voice'); assert.equal(findParts(l === 'es' ? 'conectar steam' : 'connect steam', l).list[0].id, 'steam');
  }
  const own = PARTS.find((x) => x.id === 'account')!; assert.doesNotMatch(own.what.es + own.what.en + own.words, /steam/i);
  // Without an account that page shows the way whole, and the page to sign in says where the button is.
  assert.match(read('src/screens/Summary.tsx'), /!me \? <Guest open=\{steam\}/); assert.match(read('src/screens/Summary.tsx'), /testID="steam-guest"/); assert.match(read('src/creators/Account.tsx'), /testID="steam-door"/);
  for (const l of LANGS) { assert.match(doorText[l].steam.inside, l === 'es' ? /contraseña de Steam no se pide nunca/ : /password is never asked for/); assert.match(doorText[l].steam.guest, l === 'es' ? /^Sin cuenta no/ : /without an account/); }
});
test('whoever comes to the overlay by its link without an account sees what it is, and that it needs one', () => {
  assert.match(read('src/overlay/OverPage.tsx'), /testID="over-door"/); assert.match(read('src/screens/Panel.tsx'), /const TABS: Tab\[\] = \[.*'over'/);
});
test('the test of the alert: with the voice off it is off too, and with it on it says what sounded', () => {
  const f = read('src/screens/Panel.tsx'), at = f.indexOf('function Test()'), box = f.slice(at, f.indexOf('function Alerts()')); assert.ok(at > 0);
  assert.match(box, /if \(!setup\.voice\) return <View testID="test-off".*<Button tone="plain" disabled label=\{g\.test\}/); assert.match(box, /change\(\{ voice: true \}\); run\(true\)/); assert.match(box, /testID="test-said" role="status"/); assert.match(box, /testID="test-shown"/);
  const v = read('src/voice.ts'); assert.match(v, /export function speak\([^)]*\): Promise<Heard>/); assert.match(v, /u\.onstart = \(\) => k\('device'\)/);
  for (const l of LANGS) { const w = doorText[l].test; assert.match(w.off, l === 'es' ? /apagada/ : /off/); assert.match(w.none, l === 'es' ? /^No sonó/ : /didn't sound/); assert.ok(w.own('X').includes('X') && w.device('X').includes('X')); }
});
test('nothing opens without an account but the terms, the privacy and the rules, and the way in says what LastHit is and what it keeps (owner, Dec 28 2026)', () => {
  const app = read('App.tsx'), f = read('src/creators/Front.tsx'); assert.match(read('src/nav.tsx'), /OPEN: readonly Page\['k'\]\[\] = \['legal', 'verify', 'reset', 'feedback'\]/); /* The links of the emails are for whoever is not in yet. */ assert.match(read('server/accounts.ts'), /\/reset#token=/); assert.match(read('server/accounts.ts'), /\/verify#token=/); assert.match(app, /gate && !OPEN\.includes\(p\.k\) \? null/); assert.match(app, /\{wide && !gate \? <Menu/); assert.match(app, /\{gate \|\| wide \? null : <NoKeyboard>/);
  for (const k of ['front-numbers', 'front-legal', 'LangSwitch', "'terms'", "'privacy'", "'rules'"]) assert.ok(f.includes(k), k); assert.doesNotMatch(read('src/creators/text.ts'), /gateSkip|Seguir sin cuenta/);
  for (const l of LANGS) { const w = frontText[l]; assert.match(w.legal, /Valve/); assert.match(w.legal, /Steam/); assert.equal(w.list.length, 4); assert.doesNotMatch(JSON.stringify(w), /[—–!]|\$|7\.99/); }
});
