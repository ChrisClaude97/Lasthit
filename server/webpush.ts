/** Notifications for browsers: Web Push (RFC 8291 and 8188) signed with this server's own key (VAPID, RFC 8292). Nothing to pay and no account anywhere. */
import { createCipheriv, createECDH, createHmac, createPrivateKey, randomBytes, sign, type KeyObject } from 'node:crypto';

export interface Keys { p256dh: string; auth: string }
export interface Vapid { pub: string; priv: string }
const b64 = (b: Buffer) => b.toString('base64url'), un = (s: string) => Buffer.from(s, 'base64url');
const hkdf = (salt: Buffer, key: Buffer, info: Buffer, size: number) => createHmac('sha256', createHmac('sha256', salt).update(key).digest()).update(info).update(Buffer.from([1])).digest().subarray(0, size);

export function newKeys(): Vapid { const e = createECDH('prime256v1'); e.generateKeys(); return { pub: b64(e.getPublicKey()), priv: b64(Buffer.concat([Buffer.alloc(32), e.getPrivateKey()]).subarray(-32)) }; }
/** `fixed` is only for checking against the example in the standard. */
export function encrypt(text: string, k: Keys, fixed?: { salt: Buffer; priv: Buffer }): Buffer {
  const theirs = un(k.p256dh), e = createECDH('prime256v1'); if (fixed) e.setPrivateKey(fixed.priv); else e.generateKeys();
  const ours = e.getPublicKey(), salt = fixed?.salt ?? randomBytes(16), key = hkdf(un(k.auth), e.computeSecret(theirs), Buffer.concat([Buffer.from('WebPush: info\0'), theirs, ours]), 32);
  const c = createCipheriv('aes-128-gcm', hkdf(salt, key, Buffer.from('Content-Encoding: aes128gcm\0'), 16), hkdf(salt, key, Buffer.from('Content-Encoding: nonce\0'), 12));
  const size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([ours.length]), ours, c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}
/** Only the browsers' own services. Without this list anybody could make the server call any address. */
const HOSTS = /^(fcm\.googleapis\.com|web\.push\.apple\.com|[\w-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[\w.-]+\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com)$/;
export function subscription(s: unknown): { token: string; keys: Keys } | null {
  try {
    const x = JSON.parse(String(s)), u = new URL(x.endpoint);
    if (u.protocol !== 'https:' || u.port || u.username || !HOSTS.test(u.hostname) || u.href.length > 1000) return null;
    const p = un(String(x.keys.p256dh)), a = un(String(x.keys.auth)); if (p.length !== 65 || p[0] !== 4 || a.length !== 16) return null;
    { const e = createECDH('prime256v1'); e.generateKeys(); e.computeSecret(p); } // A point that is not on the curve is refused now, not when sending.
    return { token: u.href, keys: { p256dh: b64(p), auth: b64(a) } };
  } catch { return null; }
}
const secret = (v: Vapid): KeyObject => { const p = un(v.pub); return createPrivateKey({ key: { kty: 'EC', crv: 'P-256', x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)), d: v.priv }, format: 'jwk' }); };
export function signed(v: Vapid, endpoint: string, subject: string, at: number) {
  const part = (x: unknown) => b64(Buffer.from(JSON.stringify(x))), body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(at / 1000) + 12 * 3600, sub: subject })}`;
  return `vapid t=${body}.${b64(sign('sha256', Buffer.from(body), { key: secret(v), dsaEncoding: 'ieee-p1363' }))}, k=${v.pub}`;
}
export interface Note { title: string; body: string; url: string; tag: string }
/** The browser service's answer: 201 is taken; 404 and 410 mean that browser is gone. */
export async function toBrowser(o: { v: Vapid; subject: string; token: string; keys: Keys; note: Note; ttl: number; urgent: boolean; now: number; get: typeof fetch }): Promise<number> {
  const r = await o.get(o.token, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(15_000), body: new Uint8Array(encrypt(JSON.stringify(o.note), o.keys)),
    headers: { ttl: String(Math.round(o.ttl)), urgency: o.urgent ? 'high' : 'normal', 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', authorization: signed(o.v, o.token, o.subject, o.now) } });
  return r.status;
}
