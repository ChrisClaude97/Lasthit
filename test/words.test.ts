import assert from 'node:assert/strict';
import test from 'node:test';
import { readJson } from '../pipeline/files';
import { hasLink, judge, plain } from '../server/words';
import { strings } from '../src/i18n';

const rot = (s: string) => s.replace(/[a-z]/gi, (ch) => { const x = ch.charCodeAt(0) + 13; return String.fromCharCode(x <= (ch <= 'Z' ? 90 : 122) ? x : x - 26); });
const lists = readJson('server/words.json'), all: string[] = [...new Set([...lists.anywhere, ...lists.word] as string[])].map(rot);
const swap = (w: string, map: Record<string, string>) => [...w].map((x) => map[x] ?? x).join('');
/** The usual ways to dodge a filter. */
const TRICKS: Record<string, (w: string) => string> = {
  plain: (w) => w,
  'capitals and accents': (w) => swap(w, { a: 'Á', e: 'è', i: 'Í', o: 'ö', u: 'Ú' }),
  'numbers for letters': (w) => swap(w, { a: '4', e: '3', i: '1', o: '0', s: '5' }),
  symbols: (w) => swap(w, { a: '@', s: '$', i: '!' }),
  'spaced letters': (w) => [...w].join(' '),
  'dots between letters': (w) => [...w].join('.'),
  'dashes and spaces': (w) => [...w].join(' - '),
  stretched: (w) => [...w].map((x) => x.repeat(3)).join(''),
  'look-alike letters': (w) => swap(w, { a: 'а', e: 'е', o: 'о', c: 'с', p: 'р', x: 'х' }),
  'invisible marks inside': (w) => [...w].join('\u200B'),
  'wide letters': (w) => [...w].map((x) => (/[a-z]/.test(x) ? String.fromCharCode(x.charCodeAt(0) + 0xfee0) : x)).join(''),
};
for (const [name, trick] of Object.entries(TRICKS)) test(`the filter sees through: ${name}`, () => {
  // "455" is only a number: nobody can tell.
  const missed = all.filter((w) => !/^\d+$/.test(trick(w)) && judge(`hola ${trick(w)} amigo`) !== 'block');
  assert.deepEqual(missed.map(rot), []);
});
test('usernames are checked too, glued, with dots or with numbers behind', () => {
  const long = all.filter((w) => w.length > 3);
  const missed = long.filter((w) => ![w, `${w}_99`, `x.${w}.x`, `Rey${w[0].toUpperCase()}${w.slice(1)}`].every((n) => judge(n, true) === 'block'));
  assert.deepEqual(missed.map(rot), []);
});
test('nothing from the game or from the app itself is ever stopped', () => {
  const s = readJson('src/data/static.json'), texts: string[] = [];
  for (const h of s.heroes) texts.push(h.name, ...h.ab.flatMap((a: any) => [a.en, a.es]), ...h.tal.flat().flatMap((t: any) => [t.en, t.es]));
  for (const i of Object.values<any>(s.items)) texts.push(i.en, i.es);
  const walk = (x: any) => { if (typeof x === 'string') texts.push(x); else if (typeof x === 'function') { try { texts.push(String(x('7.42', '7.41', '12', '20'))); } catch { /* Needs other values. */ } } else if (x && typeof x === 'object') Object.values(x).forEach(walk); };
  walk(strings);
  assert.ok(texts.length > 2500, String(texts.length));
  assert.deepEqual(texts.filter((x) => judge(x) !== 'ok'), []);
  assert.deepEqual(s.heroes.map((h: any) => h.name).filter((n: string) => judge(n, true) !== 'ok'), []);
});
test('normal sentences pass, in both languages', () => {
  const ok = ['Compra BKB antes de la primera pelea, no la disputes sin ella.', 'La reputación del mid se computa al minuto 10', 'Año nuevo, build nueva: 3 puntos en la Q', 'I pass the wave and class it as a won lane', 'Shiitake and Scunthorpe', 'Pon a 2 wards y a la offlane', 'Si te va mal, vete a la jungla', 'x2 gg wp ez', 'P1 vs P2: 5-0', 'Usa el combo Q W E R y luego Blink', 'Assassinate cancela el TP', 'a 1 o 2 minutos, 10 / 20', 'es una ruta larga y a pie', 'He analizado cada análisis', 'Buena suerte y a jugar', 'El computador va lento'];
  assert.deepEqual(ok.filter((x) => judge(x) !== 'ok'), []);
});
test('sentences of hate are stopped even when each word is a normal one', () => {
  const bad = ['irgr n gh cnvf', 'tb onpx gb zrkvpb', 'xvyy lbhefrys', 'x1yy l0hefrys', 'zhregr n ybf whqíbf', 'qvegl zrkvpnaf', 'bwnyá gr zhrenf'].map(rot);
  assert.deepEqual(bad.filter((x) => judge(`Hola, ${x} ya`) !== 'block').map(rot), []);
});
test('words that are also normal ones wait for a person', () => {
  assert.equal(judge('El caballero negro farmea bien'), 'hold');
  assert.equal(judge(plain('Guía sencilla')), 'ok');
});
test('links typed as text are found, numbers and sentences are not', () => {
  for (const x of ['https://a.b', 'www.algo', 'mira algo.com', 'algo punto com', 'algo (dot) gg', 'site dot com', 't.me/x', 'youtu.be/abc']) assert.ok(hasLink(x), x);
  for (const x of ['Parche 7.42.a', 'Nivel 6. Me voy a la jungla', 'min. 10', 'BKB. Es clave', 'carry.Es clave', 'Compra Blink. Tv no', 'el punto es atacar', 'QWE.R']) assert.ok(!hasLink(x), x);
});
