/**
 * Every line of the voice, for `record.py`: node --import tsx scripts/voice/lines.ts > lines.json
 * The warnings are the app's own sentences. {…} is a name of the game, read in English: heroes have no other name in the game in Spanish.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { en, es } from '../../src/growth';
import { joined, LEADS, OF_HERO, PLAIN, TOGETHER, type Plain } from '../../src/lines';

type L = 'es' | 'en';
const heroes: { id: number; name: string }[] = Object.values(JSON.parse(readFileSync(fileURLToPath(new URL('../../src/data/static.json', import.meta.url).href), 'utf8')).heroes);
/** Said with care, in the sounds of the voice: what its dictionary gets wrong. */
const SOUND: Record<string, string> = { Lich: '/lˈɪʧ', Io: '/ˈIO', Muerta: '/mwˈɛɹtə', 'Treant Protector': '/tɹˈiənt pɹətˈɛktəɹ', Mirana: '/mɪɹˈɑnə', Necrophos: '/nˈɛkɹəfˌOs', Omniknight: '/ˈɑmninˌIt', Pangolier: '/pˌæŋɡəlˈɪɹ', Marci: '/mˈɑɹsi', Leshrac: '/lˈɛʃɹæk' };
/** Names that are Spanish words. */
const OWN = ['Muerta', 'Largo'];
const name = (n: string, l: L) => (l === 'es' && OWN.includes(n) ? n : `{${SOUND[n] ?? n}}`), roshan = { es: '{/roʃˈan}', en: '{/ɹˈOʃæn}' };
const BKB = { es: 'Be, ka, be', en: 'B K B' }, WHAT = { es: { ult: 'Ulti', bkb: BKB.es, back: 'Recompra' }, en: { ult: 'ultimate', bkb: BKB.en, back: 'buyback' } };
const hero = (n: string, k: (typeof OF_HERO)[number], l: L) => {
  const [what, how] = k.split('-') as ['ult' | 'bkb' | 'back', 'ready' | 'may' | undefined], h = name(n, l);
  return l === 'es' ? `${WHAT.es[what]} de ${h}${how === 'ready' ? ', lista' : how === 'may' ? ': puede volver' : ''}.` : `${h}'s ${WHAT.en[what]}${how === 'ready' ? ' is ready' : how === 'may' ? ' may be back' : ''}.`;
};
const plain: Record<L, Record<Plain, string>> = {
  es: { test: 'Así suenan los avisos.', undone: 'Deshecho.', roshan: `Murió ${roshan.es}.`, tormentor: 'Cayó el Torturador.', 'is-power': 'Runa de poder.', 'is-bounty': 'Runas de recompensa.', 'is-wisdom': 'Sabiduría.', 'is-water': 'Runas de agua.', 'is-roshan': `${roshan.es}.`, 'is-tormentor': 'Torturador.', none: 'Ninguno elegido.', removed: 'Quitado.', less: 'Cinco segundos menos.', more: 'Cinco segundos más.', 'level-0': 'Nivel sin marcar.', 'level-1': 'Nivel uno.', 'level-2': 'Nivel dos.', 'level-3': 'Nivel tres.', clock: 'Las runas van con el reloj: no se corrigen.', 'no-ult': 'Marca primero una ulti.', 'one-level': 'Esa ulti tarda lo mismo en todos los niveles.', nothing: 'No hay nada marcado.', hidden: 'Oculto.', shown: 'A la vista.' },
  en: { test: 'This is how alerts sound.', undone: 'Undone.', roshan: `${roshan.en} died.`, tormentor: 'Tormentor fell.', 'is-power': 'Power rune.', 'is-bounty': 'Bounty runes.', 'is-wisdom': 'Wisdom.', 'is-water': 'Water runes.', 'is-roshan': `${roshan.en}.`, 'is-tormentor': 'Tormentor.', none: 'None chosen.', removed: 'Removed.', less: 'Five seconds less.', more: 'Five seconds more.', 'level-0': 'Level not marked.', 'level-1': 'Level one.', 'level-2': 'Level two.', 'level-3': 'Level three.', clock: "Runes go by the clock: they can't be corrected.", 'no-ult': 'Mark an ultimate first.', 'one-level': 'That ultimate takes the same at every level.', nothing: 'Nothing is marked.', hidden: 'Hidden.', shown: 'Shown.' },
};
/** The same sentence the app writes on the screen, with Roshan's name in its own sounds. */
const together = (l: L, parts: string[], lead: number) => {
  const g = l === 'es' ? es : en, w = parts.map((x, i) => { const s = x === 'may' ? g.sayMay : x === 'sure' ? g.saySure : g.say[x as 'power']; return i && x !== 'tormentor' ? s[0].toLowerCase() + s.slice(1) : s; });
  return `${g.sayIn(joined(w, g.sayAnd), lead)}.`.replace(/Roshan/g, roshan[l]);
};
/** pack -> piece -> what is said */
export const lines = (l: L): Record<string, Record<string, string>> => ({
  base: Object.fromEntries(PLAIN.map((k) => [k, plain[l][k]])),
  ...Object.fromEntries(LEADS.map((n) => [String(n), Object.fromEntries(TOGETHER.map((p) => [p.join('+'), together(l, p, n)]))])),
  ...Object.fromEntries(heroes.map((h) => [`h${h.id}`, Object.fromEntries(OF_HERO.map((k) => [k, hero(h.name, k, l)]))])),
});
/** Changes with any word that isn't about a hero, so a changed text can't keep its old recording. */
export const print = () => createHash('sha256').update(JSON.stringify((['es', 'en'] as const).map((l) => { const { ...x } = lines(l); for (const k of Object.keys(x)) if (k.startsWith('h') && k !== 'h8') delete x[k]; return x; }))).digest('hex').slice(0, 12);
if (process.argv[1]?.endsWith('lines.ts')) console.log(JSON.stringify({ print: print(), es: lines('es'), en: lines('en') }));
