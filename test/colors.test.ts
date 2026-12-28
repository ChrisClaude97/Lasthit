import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

/** The colors live in a file that needs the app to run, so they are read from its text. */
const file = readFileSync('src/look.ts', 'utf8'), page = readFileSync('public/index.html', 'utf8');
const shades = (name: string) => Object.fromEntries([...new RegExp(`${name}: Shades = \\{([\\s\\S]*?)\\n\\};`).exec(file)![1].matchAll(/(\w+): '(#[0-9A-F]{6})'/g)].map((x) => [x[1], x[2]])) as Record<string, string>;
const light = (hex: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

test('every letter can be read over what is behind it, in the dark colors and in the light ones', () => {
  for (const name of ['DARK', 'LIGHT']) {
    const c = shades(name), low = (ink: string, back: string, least: number) => { const x = contrast(c[ink], c[back]); assert.ok(x >= least, `${name}: ${ink} on ${back} is ${x.toFixed(2)}`); };
    for (const back of ['bg', 'card', 'raised']) { low('ink', back, 7); low('dim', back, 4.5); for (const k of ['hot', 'good', 'bad', 'warn', 'all']) low(k, back, 4.5); } low('dim', 'card', 7);
    for (const [a, b] of [['onHot', 'hot'], ['onWarn', 'warn'], ['onAlarm', 'alarm'], ['onFresh', 'fresh'], ['onPick', 'pick'], ['onAll', 'all'], ['onOld', 'old']]) low(a, b, 4.5);
  }
});
test('the page that shows while the app loads has the same colors as the app, in both themes', () => {
  for (const [name, at] of [['DARK', ':root{'], ['LIGHT', 'html[data-look=light]{']]) { const c = shades(name), set = page.split(at)[1].split('}')[0], here = [...set.matchAll(/--(\w+):(#[0-9A-F]{6})/g)]; assert.equal(here.length, 7); for (const [, k, v] of here) assert.equal(v, c[k], `${name} ${k}`); }
  const dark = shades('DARK').bg, m = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')); assert.deepEqual([m.background_color, m.theme_color], [dark, dark]); assert.ok(page.includes(`name="theme-color" content="${dark}"`));
  assert.ok(!/082226|FF6B4A/i.test(page + file), 'nothing of the colors of before');
});
