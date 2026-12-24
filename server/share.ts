import { buildFile, hasBuild } from '../src/creators';
import { CDN, picture } from '../src/images';
import { lostOf } from '../src/routes';
import type { StaticData } from '../src/types';
import type { App } from './app';
import type { Share } from './web';

const POS = { es: ['', 'Línea segura', 'Medio', 'Línea difícil', 'Soporte 4', 'Soporte 5'], en: ['', 'Carry', 'Mid', 'Offlane', 'Support 4', 'Support 5'] };
/** An address with nothing behind it. */
const GONE: Share = { title: 'No encontrado / Not found | LastHit', about: 'Aquí no hay nada. / There is nothing here.', image: '/share.png', gone: true };
const FREE = 'Gratis y no oficial, con datos reales de OpenDota. / Free and unofficial, with real OpenDota data.';
/** The sections of the site: what a shared link of each one says. */
const SECTIONS: Record<string, [string, string]> = {
  heroes: ['Héroes', 'Los héroes de Dota 2 con su porcentaje de victorias. / Dota 2 heroes with their win rate.'], creators: ['Creadores', 'Guías de Dota 2 firmadas por jugadores. / Dota 2 guides signed by players.'], draft: ['Selección de héroes', 'Qué elegir contra los héroes rivales y el plan de la partida. / What to pick against the enemy heroes, and the game plan.'],
  map: ['Mapa', 'Dónde ponen los profesionales observadores y centinelas, por lado y minuto. / Where pros place observers and sentries, by side and minute.'], data: ['Datos', 'De dónde sale cada número, de qué parche y de cuántas partidas. / Where each number comes from, which patch and how many games.'], patch: ['Parche', 'Qué cambió en el parche, héroe por héroe. / What changed in the patch, hero by hero.'],
  write: ['Crear guía', 'Escribe tu guía de Dota 2. Puedes probar sin cuenta. / Write your Dota 2 guide. You can try it without an account.'], panel: ['Panel en vivo', 'Reloj de la partida y tiempos de los rivales, a mano. / Match clock and enemy timers, by hand.'], learn: ['Aprende en 1 minuto', 'Lo básico de Dota 2, corto y claro. / The basics of Dota 2, short and clear.'], news: ['Novedades', 'Qué hay de nuevo en LastHit. / What is new on LastHit.'], about: ['Acerca de', 'Quién hace LastHit y de dónde salen sus datos. / Who makes LastHit and where its data comes from.'],
};
const TAB: Record<string, string> = { skills: 'Habilidades', items: 'Objetos', situational: 'Situacional', combos: 'Combos', lane: 'Línea', farm: 'Farmeo', map: 'Mapa', counters: 'Rivales', guides: 'Creadores' };
/** Title and picture of a shared guide, hero or creator. Only what anybody can see. */
export const shares = (app: App, facts: () => StaticData) => async (path: string): Promise<Share | null> => {
  if (lostOf(path, facts().heroes)) return GONE;
  const g = /^\/g\/(\d{1,9})$/.exec(path), u = /^\/u\/([^/]{3,60})$/.exec(path), i = /^\/i\/([^/]{3,60})$/.exec(path), h = /^\/h\/([a-z_]{2,40})(?:\/([a-z]{3,12}))?$/.exec(path), sec = SECTIONS[path.replace(/^\/|\/$/g, '')], w = /^\/(?:write|creators)\/([a-z_]{2,40})$/.exec(path), v = /^\/compare\/([a-z_]{2,40})(?:\/([a-z_]{2,40}))?$/.exec(path);
  if (g) {
    const a = await app.handle({ method: 'GET', path: `/api/guides/${g[1]}` }), x: any = a.body; if (a.status !== 200) return a.status === 404 ? GONE : null;
    const lang: 'es' | 'en' = x.lang, who = facts().heroes.find((h) => h.id === x.hero), hero = who?.name ?? '';
    return { title: `${x.title} | LastHit`, about: lang === 'es' ? `Guía de ${hero} (${POS.es[x.pos]}) de ${x.by.name}, Parche ${x.patch}.` : `${hero} guide (${POS.en[x.pos]}) by ${x.by.name}, Patch ${x.patch}.`, image: x.videos.find((v: any) => v.thumb)?.thumb ?? (who ? CDN + picture.hero(who) : null) };
  }
  if (h) {
    const who = facts().heroes.find((x) => x.key === h[1]); if (!who) return null;
    return { title: `${who.name}${h[2] && TAB[h[2]] ? `: ${TAB[h[2]]}` : ''} | LastHit`, about: `Guía de Dota 2 con datos reales: build, habilidades, rivales y líneas. / Dota 2 guide with real data: build, skills, counters and lanes.`, image: CDN + picture.hero(who) };
  }
  if (sec) return { title: `${sec[0]} | LastHit`, about: `${sec[1]} ${FREE}`, image: '/share.png' };
  if (w) {
    const who = facts().heroes.find((x) => x.key === w[1]), s = SECTIONS[path.startsWith('/write') ? 'write' : 'creators']; if (!who) return null;
    return { title: `${s[0]}: ${who.name} | LastHit`, about: s[1], image: CDN + picture.hero(who) };
  }
  if (v) {
    const [a, b] = [v[1], v[2]].map((k) => facts().heroes.find((x) => x.key === k)); if (!a) return null;
    return { title: `${b ? `${a.name} / ${b.name}` : a.name} | LastHit`, about: 'Compara dos héroes de Dota 2 con datos reales: victorias, rivales y líneas. / Compare two Dota 2 heroes with real data: win rate, counters and lanes.', image: CDN + picture.hero(a) };
  }
  if (u) {
    const a = await app.handle({ method: 'GET', path: `/api/users/${u[1]}` }), x: any = a.body; if (a.status !== 200) return a.status === 404 ? GONE : null;
    return { title: `${x.name} | LastHit`, about: `Dota 2. Guías / guides: ${x.guides}. Likes: ${x.likes}.`, image: x.photo ?? '/share.png' };
  }
  if (i) {
    const a = await app.handle({ method: 'GET', path: `/api/invite/${i[1]}` }), x: any = a.body; if (a.status !== 200) return null;
    return x.lang === 'en' ? { title: `${x.name} invites you to LastHit`, about: 'Free, unofficial Dota 2 guide: builds, counters and patches with real data.', image: '/share.png' } : { title: `${x.name} te invita a LastHit`, about: 'Guía gratis y no oficial de Dota 2: builds, rivales y parches con datos reales.', image: '/share.png' };
  }
  return null;
};
/** The .build file of a guide that anybody can read. */
export const files = (app: App, facts: () => StaticData, origin: string) => async (id: number) => {
  const a = await app.handle({ method: 'GET', path: `/api/guides/${id}` }), x: any = a.body, hero = a.status === 200 ? facts().heroes.find((h) => h.id === x.hero) : null;
  return hero && hasBuild(x.build) ? buildFile({ hero, title: x.title, pos: x.pos, patch: x.patch, by: x.by.name, url: `${origin}/g/${id}`, made: x.at, at: x.upd, build: x.build }) : null;
};
