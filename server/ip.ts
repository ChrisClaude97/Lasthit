/**
 * Who is really asking. The limits on signing in, signing up and codes count per address, so it must not be possible to invent one.
 * Render writes the address that reached it at the end of X-Forwarded-For. When that one belongs to Cloudflare, the visitor is in
 * cf-connecting-ip; from anybody else that header is worth nothing.
 */
import { BlockList, isIP } from 'node:net';
import type { IncomingHttpHeaders } from 'node:http';

const list = (...nets: string[]) => { const b = new BlockList(); for (const n of nets) { const [a, bits] = n.split('/'); b.addSubnet(a, Number(bits), a.includes(':') ? 'ipv6' : 'ipv4'); } return b; };
// https://www.cloudflare.com/ips/
const CLOUDFLARE = list('173.245.48.0/20', '103.21.244.0/22', '103.22.200.0/22', '103.31.4.0/22', '141.101.64.0/18', '108.162.192.0/18', '190.93.240.0/20', '188.114.96.0/20', '197.234.240.0/22', '198.41.128.0/17', '162.158.0.0/15', '104.16.0.0/13', '104.24.0.0/14', '172.64.0.0/13', '131.0.72.0/22',
  '2400:cb00::/32', '2606:4700::/32', '2803:f800::/32', '2405:b500::/32', '2405:8100::/32', '2a06:98c0::/29', '2c0f:f248::/32');
const INSIDE = list('10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.0/8', '169.254.0.0/16', '100.64.0.0/10', '::1/128', 'fc00::/7', 'fe80::/10');
const tidy = (x: unknown) => { const s = String(x ?? '').trim().replace(/^\[|\]$/g, '').replace(/^::ffff:(?=\d+\.)/i, ''); return isIP(s) ? s : null; };
const has = (b: BlockList, ip: string) => b.check(ip, ip.includes(':') ? 'ipv6' : 'ipv4');

export function visitor(h: IncomingHttpHeaders, peer?: string): string {
  const hops = String(h['x-forwarded-for'] ?? '').split(',').map(tidy).filter((x): x is string => !!x), hop = hops.reverse().find((x) => !has(INSIDE, x)) ?? tidy(peer) ?? '?';
  return (hop !== '?' && has(CLOUDFLARE, hop) && tidy(h['cf-connecting-ip'])) || hop;
}
