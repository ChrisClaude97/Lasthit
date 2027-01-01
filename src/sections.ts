/** The parts of LastHit that the search of the front page finds by name, besides heroes and items: what each one is called and the other words people type for it. No React here, so tests can open them all. */
import { midwayOn } from './midway';
import { far } from './near';
import type { Page } from './routes';
import type { Lang, Say } from './types';
import { fold } from './ui-text';

export interface Part { id: string; n: Say; what: Say; /** Other words for it, in both languages. */ words: string; /** A page, or a section of the menu by its place. */ to: Page | number }
const part = (id: string, to: Page | number, es: string, en: string, whatEs: string, whatEn: string, words = ''): Part => ({ id, to, n: { es, en }, what: { es: whatEs, en: whatEn }, words });
const ALL_PARTS: Part[] = [
  part('heroes', 1, 'Héroes', 'Heroes', 'Los 128 héroes por posición, victorias o elección.', 'The 128 heroes by position, wins or picks.', 'meta lista tier list posiciones roles carry mid offlane support soporte central'),
  part('creators', 2, 'Creadores', 'Creators', 'Guías escritas por personas y quién las escribe.', 'Guides written by people, and who writes them.', 'guias guides autores streamers'),
  part('draft', 3, 'Selección', 'Draft', 'A quién elegir contra el equipo rival y con el tuyo.', 'Who to pick against the enemy team and with yours.', 'draft pick picks counter counters bans equipo'),
  part('tiers', { k: 'tiers' }, 'Tier list', 'Tier list', 'Qué héroes ganan más en cada posición, por grupos.', 'Which heroes win the most in each position, in groups.', 'tierlist tiers niveles mejores best meta posicion position'),
  part('compare', { k: 'draft', a: 74 }, 'Comparar', 'Compare', 'Dentro de Selección: dos héroes, uno al lado del otro.', 'Inside Draft: two heroes, side by side.', 'versus vs cara a cara'),
  part('vision', { k: 'map', tab: 0 }, 'Mapa: visión', 'Map: wards', 'Dónde se ponen observadores y centinelas.', 'Where observers and sentries go.', 'wards ward guardianes observador centinela sentry observer vision'),
  part('blocks', { k: 'map', tab: 1 }, 'Mapa: bloqueos', 'Map: blocks', 'Dónde se bloquean campamentos al principio.', 'Where camps are blocked early on.', 'bloquear campamentos camps block'),
  part('farm', { k: 'map', tab: 2 }, 'Mapa: farmeo', 'Map: farm', 'Rutas de farmeo por la jungla y las líneas.', 'Farm routes through the jungle and the lanes.', 'jungla jungle stack apilar oro gold rutas'),
  part('objectives', { k: 'map', tab: 3 }, 'Mapa: objetivos', 'Map: objectives', 'Roshan, Tormentor, runas, torres y cuándo aparecen.', 'Roshan, Tormentor, runes, towers and when they appear.', 'roshan rosh torturador tormentor runas runes runa rune sabiduria wisdom rio river lotos lotus glifo glyph recompra buyback torres towers'),
  part('neutral', { k: 'items', of: 'neutral' }, 'Objetos neutrales', 'Neutral items', 'Los cuatro niveles, qué hace cada uno y desde qué minuto sale.', 'The four tiers, what each one does and from which minute.', 'neutral neutrales neutralita madstone nivel tier jungla'),
  part('items', { k: 'items' }, 'Objetos', 'Items', 'Precio, componentes y qué hace cada objeto.', 'Price, components and what each item does.', 'tienda shop precios componentes'),
  part('panel', { k: 'panel' }, 'Panel en vivo', 'Live panel', 'Reloj de la partida, runas, Roshan y definitivas del rival.', 'Match clock, runes, Roshan and enemy ultimates.', 'panel vivo live reloj clock timer timers temporizador detectar partida teclas keys'),
  part('overlay', { k: 'panel', tab: 'over' }, 'Overlay encima de Dota 2', 'Overlay on top of Dota 2', 'Los tiempos sobre el juego, con LastHit para Windows. Con tu cuenta de LastHit.', 'The times over the game, with LastHit for Windows. With your LastHit account.', 'windows programa program encima sobre juego exe descargar download'),
  part('voice', { k: 'panel', tab: 'alerts' }, 'Avisos con voz', 'Voice alerts', 'Qué se avisa durante la partida, cuánto antes, y cómo suena.', 'What is warned about during the match, how long before, and how it sounds.', 'avisos alertas alerts voz voice sonido sound probar test'),
  part('patch', { k: 'patch' }, 'Parche', 'Patch', 'Qué cambió en cada héroe.', 'What changed on each hero.', 'cambios notas notes 7.42 actualizacion update'),
  part('midway', { k: 'midway' }, 'Midway of Madness (evento)', 'Midway of Madness (event)', 'Guía temporal del evento, basada en Puppet King (nivel 5) e Insanity: los 31 héroes, builds, souvenirs, mejoras y Cogliacci.', 'Temporary event guide, based on Puppet King (level 5) and Insanity: all 31 heroes, builds, souvenirs, upgrades and Cogliacci.', 'midway madness evento event carnaval carnival cogliacci souvenirs cogs pve cooperativo coop'),
  part('learn', { k: 'learn' }, 'Aprende', 'Learn', 'Consejos de un minuto.', 'One-minute tips.', 'consejos tips tarjetas principiantes nuevo beginner'),
  part('words', { k: 'learn', card: 'words' }, 'Glosario', 'Glossary', 'Las palabras del juego, explicadas.', 'The words of the game, explained.', 'palabras significado words meaning'),
  part('data', 5, 'Cómo calculamos', 'How we count', 'De dónde salen los números y cuántas partidas hay.', 'Where the numbers come from and how many matches there are.', 'datos data fuente source opendota muestra sample numeros'),
  part('write', { k: 'write' }, 'Escribir una guía', 'Write a guide', 'Tu propia guía de un héroe.', 'Your own guide of a hero.', 'crear guia create publicar publish'),
  part('news', { k: 'news' }, 'Novedades', "What's new", 'Lo último que cambió en LastHit.', 'The latest changes in LastHit.', 'novedades changelog version'),
  part('install', { k: 'install' }, 'Añadir a pantalla de inicio', 'Add to home screen', 'Un icono de LastHit en la pantalla de inicio del teléfono.', "A LastHit icon on your phone's home screen.", 'instalar app aplicacion iphone android descargar download'),
  part('account', { k: 'account' }, 'Tu cuenta', 'Your account', 'Entrar o crear tu cuenta, y tu perfil.', 'Sign in or create your account, and your profile.', 'cuenta login entrar perfil profile registro sign up'),
  part('steam', { k: 'summary' }, 'Conectar Steam', 'Connect Steam', 'Cómo se conecta y qué se guarda. Para conectarla hace falta tu cuenta de LastHit.', 'How it is connected and what is kept. Connecting it needs your LastHit account.', 'steam vincular enlazar link resumen summary mis partidas my games dota id'),
  part('settings', { k: 'settings' }, 'Ajustes', 'Settings', 'Idioma, notificaciones y favoritos.', 'Language, notifications and favorites.', 'idioma language notificaciones notifications avisos favoritos'),
  part('feedback', { k: 'feedback', kind: 'idea' }, 'Sugerencias', 'Suggestions', 'Dinos qué falta o qué está mal.', 'Tell us what is missing or wrong.', 'error idea ayuda help contacto contact soporte tecnico'),
];
/** The Midway part only while the event runs (src/midway.ts MIDWAY_UNTIL). */
export const PARTS: Part[] = ALL_PARTS.filter((p) => p.id !== 'midway' || midwayOn());
/** The sections of what somebody typed: by the start of any word of the name or of its other words, both languages. With three letters or more and nothing found, one mistake is forgiven. */
export function findParts(q: string, lang: Lang, most = 4): { list: Part[]; close: boolean } {
  const t = fold(q); if (t.length < 2) return { list: [], close: false };
  const words = (x: string) => x.split(/[\s:]+/).map(fold).filter(Boolean), at = (p: Part) => {
    const names = [p.n[lang], p.n[lang === 'es' ? 'en' : 'es']];
    if (names.some((n) => fold(n) === t)) return 0; if (names.some((n) => fold(n).startsWith(t) || words(n).some((w) => w.startsWith(t)))) return 1;
    return t.length > 2 && (words(p.words).some((w) => w.startsWith(t)) || fold(p.words).includes(t) && q.trim().includes(' ')) ? 2 : 9;
  };
  const list = PARTS.map((p, i) => ({ p, i, a: at(p) })).filter((r) => r.a < 9).sort((a, b) => a.a - b.a || a.i - b.i).slice(0, most).map((r) => r.p); if (list.length) return { list, close: false };
  return { list: t.length < 5 ? [] : PARTS.filter((p) => [p.n.es, p.n.en, ...p.words.split(' ')].some((n) => far(q, n) <= 1)).slice(0, most), close: true };
}
