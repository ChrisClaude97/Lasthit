import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from 'node:crypto';

const derive = (password: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(password.normalize('NFKC'), salt, 32, { N: 16384, r: 8, p: 2 }, (e, key) => (e ? no(e) : ok(key))));
export const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export const same = (a: string, b: string) => timingSafeEqual(Buffer.from(hash(a)), Buffer.from(hash(b)));
export async function seal(password: string) { const salt = randomBytes(16); return `${salt.toString('hex')}:${(await derive(password, salt)).toString('hex')}`; }
export async function fits(password: string, sealed: string) {
  const [salt, key] = sealed.split(':');
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'hex')), Buffer.from(key, 'hex'));
}
export const token = () => randomBytes(32).toString('base64url');
/** No letters or numbers that look alike. 80 bits. */
const SIGNS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const recoveryCode = () => Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => SIGNS[randomInt(32)]).join('')).join('-');
export const tidyCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
