import { json, PAGE, text } from './net';

/** Video links: only YouTube, Twitch and TikTok, rebuilt from their id so nothing else in the address survives. */
export type Platform = 'youtube' | 'twitch' | 'tiktok';
export interface Video { p: Platform; id: string; url: string; title: string; thumb: string | null; at?: number }
/** `ok`: a person at LastHit looked and it is theirs. Without it anybody can name any channel. */
export interface Channel { p: Platform; name: string; url: string; ok?: true }

const host = (u: URL) => u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
const parse = (s: string) => { try { const u = new URL(/^https?:\/\//i.test(s.trim()) ? s.trim() : `https://${s.trim()}`); return u.protocol === 'https:' || u.protocol === 'http:' ? u : null; } catch { return null; } };

export function video(link: string): { p: Platform; id: string; url: string } | { short: string } | null {
  const u = parse(link); if (!u || u.username || u.port) return null;
  const h = host(u), path = u.pathname.split('/').filter(Boolean);
  if (h === 'youtube.com' || h === 'youtu.be' || h === 'youtube-nocookie.com') {
    const id = h === 'youtu.be' ? path[0] : ['shorts', 'live', 'embed'].includes(path[0]) ? path[1] : path[0] === 'watch' ? u.searchParams.get('v') : null;
    return id && /^[\w-]{11}$/.test(id) ? { p: 'youtube', id, url: `https://www.youtube.com/watch?v=${id}` } : null;
  }
  if (h === 'twitch.tv' || h === 'clips.twitch.tv') {
    if (h === 'twitch.tv' && path[0] === 'videos' && /^\d{5,14}$/.test(path[1] ?? '')) return { p: 'twitch', id: path[1], url: `https://www.twitch.tv/videos/${path[1]}` };
    const clip = h === 'clips.twitch.tv' ? path[0] : path[1] === 'clip' ? path[2] : null;
    return clip && /^[\w-]{5,100}$/.test(clip) ? { p: 'twitch', id: clip, url: `https://clips.twitch.tv/${clip}` } : null;
  }
  if (h === 'tiktok.com' && /^@[\w.]{2,24}$/.test(path[0] ?? '') && path[1] === 'video' && /^\d{8,22}$/.test(path[2] ?? '')) return { p: 'tiktok', id: path[2], url: `https://www.tiktok.com/${path[0]}/video/${path[2]}` };
  if (h === 'vm.tiktok.com' || h === 'vt.tiktok.com' || (h === 'tiktok.com' && path[0] === 't')) return /^\w{6,14}$/.test(path[path.length - 1] ?? '') ? { short: `https://${u.hostname}/${path.join('/')}/` } : null;
  return null;
}
export function channel(link: string): Channel | null {
  const u = parse(link); if (!u || u.username || u.port) return null;
  const h = host(u), path = u.pathname.split('/').filter(Boolean);
  if (h === 'youtube.com' && /^@[\w.-]{3,30}$/.test(path[0] ?? '')) return { p: 'youtube', name: path[0], url: `https://www.youtube.com/${path[0]}` };
  if (h === 'youtube.com' && path[0] === 'channel' && /^UC[\w-]{22}$/.test(path[1] ?? '')) return { p: 'youtube', name: 'YouTube', url: `https://www.youtube.com/channel/${path[1]}` };
  if (h === 'twitch.tv' && path.length === 1 && /^\w{4,25}$/.test(path[0])) return { p: 'twitch', name: path[0], url: `https://www.twitch.tv/${path[0]}` };
  if (h === 'tiktok.com' && path.length === 1 && /^@[\w.]{2,24}$/.test(path[0])) return { p: 'tiktok', name: path[0], url: `https://www.tiktok.com/${path[0]}` };
  return null;
}

/** Pictures may only come from the platforms' own servers. */
const PICTURES = /(^|\.)(ytimg\.com|ggpht\.com|googleusercontent\.com|jtvnw\.net|tiktokcdn\.com|tiktokcdn-us\.com|tiktokcdn-eu\.com|clips-media-assets2\.twitch\.tv)$/;
export const picture = (s: unknown): string | null => { if (typeof s !== 'string') return null; const u = parse(s); return u && u.protocol === 'https:' && PICTURES.test(u.hostname) ? u.href : null; };
/** TikTok's picture addresses stop working after a day or two; the date is written in them. */
export const runsOut = (v: Video, now: number) => { const x = Number(/[?&]x-expires=(\d{9,11})/.exec(v.thumb ?? '')?.[1] ?? 0); return !v.thumb || (x ? x * 1000 < now + 3_600_000 : v.p === 'tiktok' && now - (v.at ?? 0) > 12 * 3_600_000); };
const clean = (s: unknown) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, 120) : '');
const og = (html: string, what: string) => {
  const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']og:${what}["'][^>]*>`, 'i'))?.[0], v = tag?.match(/content=["']([^"']*)["']/i)?.[1];
  return v?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'") ?? null;
};
type Get = typeof fetch;
const ask = (get: Get, url: string, o: RequestInit = {}) => get(url, { signal: AbortSignal.timeout(6000), headers: { 'user-agent': 'LastHit/1.0', 'accept-language': 'en' }, ...o });

/** What TikTok's public page says about a video: 0 when anyone can see it, 10204 when it doesn't exist or only its author sees it,
    10216 and 10222 when it or its account is private. Null when the page says nothing. Its address for links answers the same for all of them. */
const HIDDEN = [10204, 10216, 10222];
export function tiktokState(page: string): number | null {
  const x = /<script[^>]*id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([^<]*)<\/script>/.exec(page); if (!x) return null;
  try { const d = JSON.parse(x[1]).__DEFAULT_SCOPE__, n = (d['webapp.video-detail'] ?? d['webapp.reflow.video.detail'])?.statusCode; return typeof n === 'number' ? n : null; } catch { return null; }
}

/** Title and picture, asked to the platform itself. Throws 'gone' when the platform says the video isn't there. */
export async function describe(link: string, get: Get, twitch?: () => Promise<Record<string, string> | null>, now = Date.now()): Promise<Video | null> {
  let v = video(link);
  if (v && 'short' in v) {
    const to = await ask(get, v.short, { redirect: 'manual' }).then((r) => r.headers.get('location')).catch(() => null);
    v = to ? video(to) : null;
  }
  if (!v || 'short' in v) return null;
  const out: Video = { ...v, title: '', thumb: v.p === 'youtube' ? `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg` : null, at: now };
  /** What the platform answered when there is no picture, for the server's log. Never an address. */
  let said = '';
  const heard = (r: Response) => { said = `${r.status} ${(r.headers.get('content-type') ?? '').slice(0, 40)}`; return r; };
  try {
    if (v.p === 'tiktok') {
      // No answer, or a page that says nothing, never refuses a video.
      const state = await ask(get, v.url).then((r) => (r.ok ? text(r, PAGE, true) : '')).then(tiktokState).catch(() => null);
      if (state !== null && HIDDEN.includes(state)) { said = `its page says ${state}`; throw new Error('gone'); }
      if (state === null) console.log('TikTok did not say if the video can be seen.');
    }
    if (v.p !== 'twitch') {
      const r = heard(await ask(get, `https://www.${v.p}.com/oembed?${v.p === 'tiktok' ? '' : 'format=json&'}url=${encodeURIComponent(v.url)}`));
      if ([400, 401, 403, 404].includes(r.status)) throw new Error('gone');
      if (r.ok) { const x: any = await json(r); out.title = clean(x.title); if (v.p === 'tiktok') { out.thumb = picture(x.thumbnail_url); said += ` ${typeof x.thumbnail_url === 'string' ? `picture on ${parse(x.thumbnail_url)?.hostname ?? 'nothing'}` : `only ${Object.keys(x).slice(0, 12).join(', ')}`}`; } }
    } else {
      const keys = await twitch?.(), isVod = /^\d+$/.test(v.id);
      if (keys) {
        const r = heard(await ask(get, `https://api.twitch.tv/helix/${isVod ? 'videos' : 'clips'}?id=${v.id}`, { headers: keys }));
        const x: any = r.ok ? (await json(r)).data?.[0] : null; said += ` with key, picture on ${parse(String(x?.thumbnail_url))?.hostname ?? 'nothing'}`;
        if (r.status === 404 || (r.ok && !x)) throw new Error('gone');
        if (x) { out.title = clean(x.title); out.thumb = picture(String(x.thumbnail_url).replace('%{width}', '480').replace('%{height}', '272')); }
      } else {
        // Without the two Twitch settings only its public page is left. When it doesn't name the video it shows Twitch's logo, which is not the video's picture.
        const r = heard(await ask(get, v.url)); if (r.ok) { const html = await text(r, PAGE, true), pic = picture(og(html, 'image')); said += pic ? ` ${new URL(pic).pathname.slice(0, 60)}` : ' no picture'; if (pic && !/twitch_logo/i.test(pic)) { out.title = clean(og(html, 'title')); out.thumb = pic; } }
      }
    }
  } catch (e) { if (e instanceof Error && e.message === 'gone') { console.log(`Video on ${v.p} not found: ${said}`); throw e; } said += ` ${e instanceof Error ? e.name : 'error'}`; }
  if (!out.thumb) console.log(`No picture from ${v.p}: ${said.trim()}`);
  return out;
}
/** The creator's own channel picture. No uploads: it comes from the channel or there is none. */
export async function avatar(list: Channel[], get: Get, twitch?: () => Promise<Record<string, string> | null>): Promise<string | null> {
  for (const ch of list.filter((x) => x.p !== 'tiktok')) {
    try {
      const keys = ch.p === 'twitch' ? await twitch?.() : null;
      if (keys) {
        const r = await ask(get, `https://api.twitch.tv/helix/users?login=${ch.name}`, { headers: keys }), pic = r.ok ? picture((await json(r)).data?.[0]?.profile_image_url) : null;
        if (pic) return pic; continue;
      }
      const r = await ask(get, ch.url), pic = r.ok ? picture(og(await text(r, PAGE, true), 'image')) : null;
      if (pic) return pic;
    } catch { /* The next channel, or none. */ }
  }
  return null;
}
