/**
 * Knows our own jobs on GitHub without any shared password: GitHub signs a short-lived note that says which repository and which branch
 * is running, and here the signature is checked with GitHub's public keys.
 */
import { createPublicKey, verify } from 'node:crypto';
import { json } from './net';

const FROM = 'https://token.actions.githubusercontent.com', REPO = 'ChrisClaude97/Lasthit';
export type Robot = (token?: string) => Promise<boolean>;
const part = (s: string) => JSON.parse(Buffer.from(s, 'base64url').toString('utf8'));
export function github(audience: string, get: typeof fetch = fetch, now: () => number = Date.now): Robot {
  let kept: { at: number; keys: any[] } | null = null;
  const keys = async () => { if (!kept || now() - kept.at > 3_600_000) { const r = await get(`${FROM}/.well-known/jwks`, { signal: AbortSignal.timeout(10_000) }), x = await json<{ keys: any[] }>(r); if (!r.ok || !Array.isArray(x.keys)) throw new Error('github keys'); kept = { at: now(), keys: x.keys }; } return kept.keys; };
  return async (token) => {
    try {
      const [head, body, sign, more] = (token ?? '').split('.'); if (!sign || more !== undefined || token!.length > 5000) return false;
      const h = part(head), b = part(body), s = now() / 1000; if (h.alg !== 'RS256' || b.iss !== FROM || b.aud !== audience || b.repository !== REPO || b.ref !== 'refs/heads/main' || !(b.exp > s) || !((b.nbf ?? 0) <= s + 60)) return false;
      const key = (await keys()).find((k) => k.kid === h.kid && k.kty === 'RSA'); return !!key && verify('RSA-SHA256', Buffer.from(`${head}.${body}`), createPublicKey({ key, format: 'jwk' }), Buffer.from(sign, 'base64url'));
    } catch { return false; }
  };
}
