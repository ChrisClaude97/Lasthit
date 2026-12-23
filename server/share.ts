import { buildFile, hasBuild } from '../src/creators';
import { CDN, picture } from '../src/images';
import type { StaticData } from '../src/types';
import type { App } from './app';
import type { Share } from './web';

const POS = { es: ['', 'Carry', 'Medio', 'Offlane', 'Soporte 4', 'Soporte 5'], en: ['', 'Carry', 'Mid', 'Offlane', 'Support 4', 'Support 5'] };
/** Title and picture of a shared guide, hero or creator. Only what anybody can see. */
export const shares = (app: App, facts: () => StaticData) => async (path: string): Promise<Share | null> => {
  const g = /^\/g\/(\d{1,9})$/.exec(path), u = /^\/u\/([^/]{3,60})$/.exec(path), i = /^\/i\/([^/]{3,60})$/.exec(path), h = /^\/h\/([a-z_]{2,40})$/.exec(path), v = /^\/compare\/([a-z_]{2,40})(?:\/([a-z_]{2,40}))?$/.exec(path);
  if (g) {
    const a = await app.handle({ method: 'GET', path: `/api/guides/${g[1]}` }), x: any = a.body; if (a.status !== 200) return null;
    const lang: 'es' | 'en' = x.lang, who = facts().heroes.find((h) => h.id === x.hero), hero = who?.name ?? '';
    return { title: `${x.title} | LastHit`, about: lang === 'es' ? `Guía de ${hero} (${POS.es[x.pos]}) de ${x.by.name}, Parche ${x.patch}.` : `${hero} guide (${POS.en[x.pos]}) by ${x.by.name}, Patch ${x.patch}.`, image: x.videos.find((v: any) => v.thumb)?.thumb ?? (who ? CDN + picture.hero(who) : null) };
  }
  if (h) {
    const who = facts().heroes.find((x) => x.key === h[1]); if (!who) return null;
    return { title: `${who.name} | LastHit`, about: `Guía de Dota 2 con datos reales: build, habilidades, counters y líneas. / Dota 2 guide with real data: build, skills, counters and lanes.`, image: CDN + picture.hero(who) };
  }
  if (v) {
    const [a, b] = [v[1], v[2]].map((k) => facts().heroes.find((x) => x.key === k)); if (!a) return null;
    return { title: `${b ? `${a.name} / ${b.name}` : a.name} | LastHit`, about: 'Compara dos héroes de Dota 2 con datos reales: victorias, counters y líneas. / Compare two Dota 2 heroes with real data: win rate, counters and lanes.', image: CDN + picture.hero(a) };
  }
  if (u) {
    const a = await app.handle({ method: 'GET', path: `/api/users/${u[1]}` }), x: any = a.body; if (a.status !== 200) return null;
    return { title: `${x.name} | LastHit`, about: `Dota 2. Guías / guides: ${x.guides}. Likes: ${x.likes}.`, image: x.photo ?? '/share.png' };
  }
  if (i) {
    const a = await app.handle({ method: 'GET', path: `/api/invite/${i[1]}` }), x: any = a.body; if (a.status !== 200) return null;
    return x.lang === 'en' ? { title: `${x.name} invites you to LastHit`, about: 'Free, unofficial Dota 2 guide: builds, counters and patches with real data.', image: '/share.png' } : { title: `${x.name} te invita a LastHit`, about: 'Guía gratis y no oficial de Dota 2: builds, counters y parches con datos reales.', image: '/share.png' };
  }
  return null;
};
/** The .build file of a guide that anybody can read. */
export const files = (app: App, facts: () => StaticData, origin: string) => async (id: number) => {
  const a = await app.handle({ method: 'GET', path: `/api/guides/${id}` }), x: any = a.body, hero = a.status === 200 ? facts().heroes.find((h) => h.id === x.hero) : null;
  return hero && hasBuild(x.build) ? buildFile({ hero, title: x.title, pos: x.pos, patch: x.patch, by: x.by.name, url: `${origin}/g/${id}`, made: x.at, at: x.upd, build: x.build }) : null;
};
