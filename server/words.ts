/**
 * Stops profanity and slurs, in Spanish and English, before anything is published.
 * It also sees through the usual tricks: numbers for letters, accents, look-alike letters, symbols, stretched words and spaced-out words.
 */
import { readJson } from '../pipeline/files';

const rot = (s: string) => s.replace(/[a-z]/gi, (ch) => { const x = ch.charCodeAt(0) + 13; return String.fromCharCode(x <= (ch <= 'Z' ? 90 : 122) ? x : x - 26); }).replace(/~/g, '\\w');
const raw = readJson('server/words.json') as Record<'anywhere' | 'word' | 'hold' | 'phrases' | 'fine', string[]>;
/** What people type instead of a letter. */
const LIKE: Record<string, string> = { a: 'a4@', b: 'b8', c: 'ck(', e: 'e3', g: 'g9', i: 'i1!|l', k: 'kc', l: 'l1|', o: 'o0', s: 's5$z', t: 't7+', u: 'uv', z: 'z2' };
const cls = (ch: string, star: boolean) => `[${(LIKE[ch] ?? ch).replace(/[|$(+]/g, '\\$&')}${star ? '*' : ''}]+`;
const body = (w: string, star = false) => [...w].map((ch, i) => cls(ch, star && i > 0)).join('');
const whole = (list: string[], star = false) => new RegExp(`^(?:${list.map((w) => body(w, star)).join('|')})(?:s|z|es)?$`);

const anywhere = raw.anywhere.map(rot), word = raw.word.map(rot), hold = raw.hold.map(rot);
const ANY = new RegExp(anywhere.map((w) => body(w)).join('|')), WORD = whole(word), HOLD = whole(hold), JOINED = whole(anywhere), SPACED = whole([...anywhere, ...word]);
const STARS = whole([...anywhere, ...word], true), FINE = new RegExp(`^(?:${raw.fine.map(rot).join('|')})$`), PHRASE = new RegExp(`(?:^|\\s)(?:${raw.phrases.map(rot).join('|')})(?:\\s|$)`);

/** Game names and set phrases with a word that otherwise waits for a person. */
const NORMAL = /\b(?:agujeros? negros?|(?:vara del )?rey negro|(?:lista|caja|magia|gema) negra|humor negro|en negro)\b/g;

const CYR: Record<string, string> = { а: 'a', в: 'b', с: 'c', е: 'e', ё: 'e', н: 'h', і: 'i', ї: 'i', к: 'k', м: 'm', о: 'o', р: 'p', ѕ: 's', т: 't', у: 'y', х: 'x', α: 'a', β: 'b', ε: 'e', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x', ß: 'ss', ø: 'o', đ: 'd', ł: 'l', '€': 'e', '¡': 'i', '¢': 'c', '£': 'l' };
/** Lower case, plain letters. The ñ stays: "año" and "cono" are normal words without it. */
export const plain = (s: string) => [...s.normalize('NFKC').replace(/[\u00AD\u034F\u061C\u115F-\u1160\u17B4\u17B5\u180B-\u180E\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFE00-\uFE0F\uFEFF]/g, '').toLowerCase()]
  .map((ch) => CYR[ch] ?? ch).join('').normalize('NFD').replace(/n\u0303/g, 'ñ').replace(/[\u0300-\u036f]/g, '');

const letters = (t: string) => t.replace(/[^a-zñ0-9@$!|+(*]/g, '');
const real = (t: string) => (t.match(/[a-zñ@]/g) ?? []).length;
function bad(token: string): boolean {
  const t = letters(token), n = real(t);
  // "-4.5s" is a number with its unit.
  if (!n || t.length < 2 || /^[-+~]?\d+([.,:/]\d+)*[skxm%]?$/.test(token)) return false;
  const bare = t.replace(/[!+(|]+$/, '');
  if (FINE.test(bare)) return false;
  // Starred words: at least as many letters as stars, and it starts with a letter.
  if (t.includes('*') && /^[a-zñ]/.test(t) && n >= 2 && STARS.test(t) && n * 2 >= t.length) return true;
  return [t, bare].some((x) => ANY.test(x) || WORD.test(x));
}
export type Verdict = 'ok' | 'hold' | 'block';
/** 'block' is refused. 'hold' waits for a person, because the word is also a normal one. */
export function judge(text: string, name = false): Verdict {
  const source = name ? text.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').replace(/[_\-.]+/g, ' ').replace(/\d+$/, '') : text;
  const flat = plain(source).replace(NORMAL, ' '), tokens = flat.split(/\s+/).filter(Boolean);
  let held = false;
  for (const tok of tokens) {
    const parts = tok.split(/[^a-zñ0-9@$!|+(*]+/).filter(Boolean);
    if (bad(tok) || (parts.length > 1 && parts.some(bad))) return 'block';
    if ([tok, ...parts].some((x) => HOLD.test(letters(x)))) held = true;
  }
  if (name && bad(plain(text))) return 'block';
  // "p u t a", "p.u ta": runs of very short pieces, joined.
  const short = tokens.map(letters).filter(Boolean);
  for (let i = 0; i < short.length; i++) {
    let joined = '';
    for (let j = i; j < short.length && j < i + 24 && short[j].length <= 3; j++) {
      joined += short[j];
      if (j > i && joined.length > 2 && 2 * real(joined) >= joined.length && SPACED.test(joined) && !FINE.test(joined)) return 'block';
    }
    // One word cut in two.
    const next = short[i + 1];
    if (next && Math.min(short[i].length, next.length) <= 3 && real(short[i] + next) >= 4 && JOINED.test(short[i] + next)) return 'block';
  }
  const words = flat.replace(/[^a-zñ0-9@$!|]+/g, ' ').replace(/[013457@$!|]/g, (ch) => (({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '|': 'i' }) as Record<string, string>)[ch]);
  if (PHRASE.test(words)) return 'block';
  return held ? 'hold' : 'ok';
}
const LINK = new RegExp([
  'https?:', 'www\\.',
  // Endings nobody writes by accident, even spelled out: "site dot com".
  '[a-z0-9-]\\s?(?:\\.|\\(dot\\)|\\[dot\\]|\\(punto\\)|\\bdot\\b|\\bpunto\\b)\\s?(?:com|net|org|gg|xyz|info|ru)\\b',
  '[a-z0-9-]\\.(?:tv|io|ly|app|shop|store|site|link|bet)\\b',
  // These are also words ("carry.Es clave"), so they need something behind them.
  '[a-z0-9-]\\.(?:es|me|mx|ar|be|co|cl|pe|to|cc)/',
].join('|'));
/** Web addresses typed into plain text. */
export const hasLink = (text: string) => LINK.test(plain(text));
