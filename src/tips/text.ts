/** Texts of the live tips and of the page where they are set up. */
import type { Tone } from './base';
import type { Kind } from './set';
import type { TipHand } from '../scan/keys';

export const es = {
  title: 'Tips en vivo', only: 'En prueba: solo en tu cuenta. Nadie más los ve hasta que pase tu partida real.',
  what: 'Una línea corta encima de Dota 2 según los 5 rivales de esta partida, tu héroe y tus items. Nunca más de un tip nuevo cada 30 segundos.',
  seen: 'Solo usa lo que tú ves: los héroes de la barra, el reloj, tus items y lo que marcas con tus teclas. No lee la memoria del juego. Si algo no se ve, no hay tip.',
  on: 'Mostrar tips', need: (v: string, has: string) => (has ? `Tienes LastHit para Windows ${has}. Los tips necesitan la versión ${v}: descárgala, cierra esta y abre la nueva.` : `Los tips salen en LastHit para Windows ${v}. Descárgalo, ábrelo y entra ahí con esta misma cuenta.`), get: (v: string) => `Descargar la versión ${v}`,
  kinds: { item: 'Tu item contra un poder', power: 'Poder que hay que respetar', map: 'Falta en el mapa', time: 'Lo que acabas de marcar', buy: 'Qué comprar contra ellos', fight: 'La pelea' } as Record<Kind, string>,
  notes: { item: 'Al comprar un item que responde a un poder rival.', power: 'Los más peligrosos, al empezar y al cambiar de fase.', map: 'Apagado hasta que lo enciendas. Lee tu minimapa y avisa cuando un rival peligroso vivo lleva 12 segundos sin verse. Necesita los iconos de héroe en el minimapa. Es el aviso con más riesgo: Valve no lo ha aprobado.', time: 'Ultis, BKB y recompras rivales que marcas con tus teclas.', buy: 'Con las partidas de 7k o más y pro. Con menos de 30 partidas no sale.', fight: 'A quién mirar primero y qué guardar para después.' } as Record<Kind, string>,
  tones: { red: 'MORTAL', yellow: 'CUIDADO', green: 'OPORTUNIDAD' } as Record<Tone, string>, example: 'EJEMPLO', sample: 'Así se ve un tip encima de Dota 2',
  keys: 'Teclas de los tips', hands: { shut: 'Cerrar el tip', quiet: 'Ocultar o enseñar todos' } as Record<TipHand, string>, pad: 'Usar Insert y Supr', padNote: 'Insert cierra el tip que sale. Supr los oculta todos, y otra vez los enseña. Dota 2 no las usa de fábrica.', close: (k: string) => `${k} cerrar`,
  try: 'Ver un ejemplo encima del juego', tried: 'Sale 10 segundos encima de Dota 2, con la palabra EJEMPLO.', noGame: 'Abre Dota 2 primero: no veo su ventana.',
  hidden: 'Tips ocultos', shown: 'Tips a la vista', shut: 'Tip cerrado', nothing: 'No hay ningún tip ahora',
  state: 'Qué estoy leyendo', items: 'Tus items', map: 'Minimapa', wait: 'Empieza cuando salga el reloj de tu partida.', noItems: 'Todavía no los leo: selecciona tu héroe en el juego.', none: 'Ninguno', mapOff: 'Apagado', mapNo: 'No lo leo con seguridad ahora: no hay avisos de falta en mapa.', mapYes: (n: number) => `Leyendo: ${n} de tus aliados reconocidos.`, few: 'Ninguno de estos 5 rivales está en la primera lista de 20. No saldrán tips de poderes.', known: (l: string) => `Con tips en esta partida: ${l}.`,
  list: 'Los tips de esta partida', listNote: 'Con el minuto en que salieron y por qué.', empty: 'Todavía ninguno.', count: (n: number) => (n === 1 ? '1 tip' : `${n} tips`),
};
export const en: typeof es = {
  title: 'Live tips', only: 'Being tried: only in your account. Nobody else sees them until your real match goes well.',
  what: 'One short line on top of Dota 2 for the 5 enemies of this match, your hero and your items. Never more than one new tip every 30 seconds.',
  seen: "It only uses what you see: the heroes of the bar, the clock, your items and what you mark with your keys. It doesn't read the game's memory. If something isn't in sight, there is no tip.",
  on: 'Show tips', need: (v, has) => (has ? `You have LastHit for Windows ${has}. The tips need version ${v}: download it, close this one and open the new one.` : `The tips come out in LastHit for Windows ${v}. Download it, open it and sign in there with this same account.`), get: (v) => `Download version ${v}`,
  kinds: { item: 'Your item against a skill', power: 'Skill to respect', map: 'Missing from the map', time: 'What you have just marked', buy: 'What to buy against them', fight: 'The fight' },
  notes: { item: 'When you buy an item that answers an enemy skill.', power: 'The most dangerous ones, at the start and when the stage changes.', map: "Off until you turn it on. It reads your minimap and warns when a dangerous enemy who is alive hasn't been in sight for 12 seconds. It needs the hero icons on the minimap. It is the riskiest notice: Valve has not approved it.", time: 'Enemy ultimates, BKBs and buybacks that you mark with your keys.', buy: 'From matches of 7k or more and pro. With fewer than 30 matches it stays quiet.', fight: 'Who to look at first and what to keep for later.' },
  tones: { red: 'DEADLY', yellow: 'CAREFUL', green: 'CHANCE' }, example: 'EXAMPLE', sample: 'This is how a tip looks on top of Dota 2',
  keys: 'Keys for the tips', hands: { shut: 'Close the tip', quiet: 'Hide or show all of them' }, pad: 'Use Insert and Delete', padNote: "Insert closes the tip that is out. Delete hides them all, and shows them again. Dota 2 doesn't use them by default.", close: (k) => `${k} close`,
  try: 'See an example on top of the game', tried: 'It stays 10 seconds on top of Dota 2, with the word EXAMPLE.', noGame: "Open Dota 2 first: I can't see its window.",
  hidden: 'Tips hidden', shown: 'Tips in sight', shut: 'Tip closed', nothing: 'There is no tip right now',
  state: 'What I am reading', items: 'Your items', map: 'Minimap', wait: 'It starts when the clock of your match shows.', noItems: "I can't read them yet: select your hero in the game.", none: 'None', mapOff: 'Off', mapNo: "I can't read it surely right now: no notices about who is missing.", mapYes: (n) => `Reading: ${n} of your allies recognised.`, few: 'None of these 5 enemies is on the first list of 20. No tips about skills will come out.', known: (l) => `With tips in this match: ${l}.`,
  list: 'The tips of this match', listNote: 'With the minute they came out and why.', empty: 'None yet.', count: (n) => (n === 1 ? '1 tip' : `${n} tips`),
};
export const tipText = { es, en };
