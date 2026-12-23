import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

/** Checking a password is slow on purpose. Two at once and a short line behind them; with more, the server says so instead of stopping for everybody. */
export class Busy extends Error {}
const AT_ONCE = 2, LINE = 24; let working = 0; const line: (() => void)[] = [];
async function derive(password: string, salt: Buffer) {
  if (working >= AT_ONCE) { if (line.length >= LINE) throw new Busy('busy'); await new Promise<void>((go) => line.push(go)); } else working++;
  try { return await slow(password, salt); } finally { const next = line.shift(); if (next) next(); else working--; }
}
const slow = (password: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(password.normalize('NFKC'), salt, 32, { N: 16384, r: 8, p: 2 }, (e, key) => (e ? no(e) : ok(key))));
export const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export const same = (a: string, b: string) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
export async function seal(password: string) { const salt = randomBytes(16); return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`; }
export async function fits(password: string, sealed: string) {
  const [salt, key] = sealed.split(':');
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'hex')), Buffer.from(key, 'hex'));
}
export const token = () => randomBytes(32).toString('base64url');
/** Six digits, for the email. */
export const sixDigits = () => String(randomInt(1_000_000)).padStart(6, '0');
export const tidyEmail = (v: unknown) => { const e = (typeof v === 'string' ? v.slice(0, 300) : '').trim().toLowerCase(); return e.length <= 254 && /^[^@\s<>"',;:\\()[\]]+@[^@\s<>"',;:\\()[\]]+\.[a-z0-9-]{2,}$/.test(e) && !/\.\.|^\.|\.@/.test(e) ? e : null; };
