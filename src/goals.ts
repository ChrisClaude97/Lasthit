/**
 * What every objective of the map gives and when it comes back. The numbers are Valve's, from its patch notes up to the patch in `timings.ts`
 * (`PATCH`), and the times are the ones the match clock uses, checked with pro matches every day. When a newer patch comes the screen says these are old.
 */
import { FIXED, roshanBack, TORMENTOR } from './timings';

export const BUYBACK_COST = (worth: number) => 200 + Math.floor(worth / 13);
/** Net worths of the example table. */
export const WORTHS = [5000, 10000, 15000, 20000, 30000];
/** Gold of each building: for the one who lands the last hit, and for each player of the team. `null`: Valve's notes don't say it now. */
export const BUILDINGS: [k: 't1' | 't2' | 't3' | 't4' | 'melee' | 'ranged', last: number, each: number | null][] = [['t1', 100, 75], ['t2', 125, 100], ['t3', 150, null], ['t4', 175, 150], ['melee', 100, 125], ['ranged', 100, 100]];
export const POWER = ['doubledamage', 'haste', 'illusion', 'invisibility', 'regeneration', 'arcane', 'shield'];
const m = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, mins = (s: number) => s / 60;
const [r1, r1b] = roshanBack(1).map(mins), [rn, rnb] = roshanBack(9).map(mins);

const es = {
  title: 'Qué da cada objetivo', note: (p: string) => `Premios y tiempos de las notas de parche de Valve, hasta el ${p}. Textos de runas y objetos, de los archivos del juego.`,
  gives: 'Qué da', when: 'Cuándo', where: 'Dónde', care: 'Ojo', how: 'Cómo', cost: 'Cuánto cuesta', after: 'Después',
  roshan: {
    t: 'Roshan', gives: '125 de oro para cada uno del equipo y siempre la Égida. Desde su segunda muerte, también el Estandarte de Roshan. Desde la tercera, además Esquirla Revigorizante y Queso: las notas de Valve lo escriben para cuando cae de día.',
    when: `Está desde el principio. Vuelve entre ${r1} y ${r1b} minutos después de su primera muerte. Cada muerte quita 1 minuto, hasta quedar entre ${rn} y ${rnb}.`,
    where: 'Empieza en el foso de arriba. Desde el minuto 15:00 cambia de foso con el día y la noche. El icono junto al minimapa dice en cuál está y cuánto falta.', care: 'La Égida dura 5 minutos. Si no la usas en ese tiempo, desaparece y te cura.',
  },
  tormentor: {
    t: 'Torturador', gives: '125 de oro para cada uno del equipo la primera vez, y 50 más por cada vez que ya había caído. Siempre suelta el Gran Cuerno de Batalla. Desde su segunda caída, también un Fragmento de Aghanim para alguien del equipo que no lo tenga; si todos lo tienen, da oro.',
    when: `Sale en el minuto ${m(TORMENTOR.first)} y vuelve ${mins(TORMENTOR.again)} minutos después de cada caída.`, where: 'En una esquina del mapa, siempre en el lado contrario a Roshan. Solo hay uno a la vez.',
    care: 'Devuelve parte del daño que recibe: empieza en un 15 %, sube 5 puntos por cada caída hasta un 30 %, y crece con los minutos. Al caer deja 15 segundos una zona que cura.',
  },
  runes: {
    t: 'Runas', bounty: `Recompensa: 4 en el ${m(FIXED.bounty![0])}. Después, 2 cada ${mins(FIXED.bounty![1])} minutos, una en cada jungla. Dan oro a todo el equipo: 40 más 6 por cada 4 minutos de partida.`,
    water: `Agua: en el ${m(FIXED.water![0])} y el ${m(FIXED.water![0] + FIXED.water![1])}, en el río.`, power: `Poder: una cada ${mins(FIXED.power![1])} minutos desde el ${m(FIXED.power![0])}, en el río. No se repite ninguna hasta que salieron todas.`, each: 'Qué hace cada runa de poder',
  },
  wisdom: { t: 'Santuario de sabiduría', gives: '200 de experiencia la primera vez y 200 más en cada una siguiente: 200, 400, 600. La reciben el héroe que lo activa y el de menor nivel de su equipo.', when: `Cada ${mins(FIXED.wisdom![1])} minutos, desde el ${m(FIXED.wisdom![0])}.`, how: 'Hay uno en cada lado. Quédate dentro del círculo 3 segundos. Si entra un rival, la cuenta va hacia atrás.' },
  lotus: { t: 'Estanques de lotos', when: 'Cada estanque da 1 loto cada 3 minutos y guarda 6 como mucho.', how: 'Quédate cerca del centro y los recoges solo. Si entra un rival, la cuenta va hacia atrás. Más tarde en la partida salen ya más grandes.' },
  buyback: { t: 'Recompra', cost: '200 de oro más la decimotercera parte de tu patrimonio: tu oro y el valor de tus objetos.', table: ['Patrimonio', 'Recomprar cuesta'], after: 'Tienes que esperar 8 minutos para recomprar otra vez, y tu siguiente muerte dura 25 segundos más.' },
  glyph: { t: 'Glifo de fortificación', gives: 'Tus torres, cuarteles y demás edificios no reciben daño durante 6 segundos. Las unidades de tus oleadas, durante 3.', when: 'Se guardan 2 usos. Cada uno tarda 6 minutos en volver, y entre uno y otro pasan 7 segundos.', care: 'Perder una torre ya no lo recarga: Valve lo quitó en el 7.42.' },
  buildings: { t: 'Torres y cuarteles', head: ['Edificio', 'Quien lo remata', 'Cada uno'], k: { t1: 'Torre de nivel 1', t2: 'Torre de nivel 2', t3: 'Torre de nivel 3', t4: 'Torre de nivel 4', melee: 'Cuartel cuerpo a cuerpo', ranged: 'Cuartel a distancia' }, none: 'SIN DATO', noneWhy: 'SIN DATO: las notas de Valve no dan la cifra actual de esa torre.' },
  sees: 'Ver', learn: 'Qué da cada objetivo',
};
type Strings = typeof es;
const en: Strings = {
  title: 'What every objective gives', note: (p) => `Rewards and times from Valve's patch notes, up to ${p}. Texts of runes and items from the game's files.`,
  gives: 'What it gives', when: 'When', where: 'Where', care: 'Careful', how: 'How', cost: 'What it costs', after: 'Afterwards',
  roshan: {
    t: 'Roshan', gives: "125 gold for each player of the team and always the Aegis. From his second death on, Roshan's Banner too. From the third, also Refresher Shard and Cheese: Valve's notes write it for when he falls by day.",
    when: `He is there from the start. He is back ${r1} to ${r1b} minutes after his first death. Every death takes 1 minute off, down to ${rn} to ${rnb}.`,
    where: 'He starts in the top pit. From minute 15:00 he changes pits with day and night. The icon by the minimap says which one he is in and how long is left.', care: "The Aegis lasts 5 minutes. If you don't use it by then, it disappears and heals you.",
  },
  tormentor: {
    t: 'Tormentor', gives: "125 gold for each player of the team the first time, and 50 more for every time it had fallen before. It always drops the Greater Horn of Battle. From its second fall on, also an Aghanim's Shard for a teammate without one; if everybody has it, it gives gold.",
    when: `It appears at minute ${m(TORMENTOR.first)} and is back ${mins(TORMENTOR.again)} minutes after every fall.`, where: 'In a corner of the map, always on the opposite side from Roshan. There is only one at a time.',
    care: 'It sends back part of the damage it takes: it starts at 15%, goes up 5 points with every fall up to 30%, and grows with the minutes. When it falls it leaves an area that heals for 15 seconds.',
  },
  runes: {
    t: 'Runes', bounty: `Bounty: 4 at ${m(FIXED.bounty![0])}. After that, 2 every ${mins(FIXED.bounty![1])} minutes, one in each jungle. They give gold to the whole team: 40 plus 6 for every 4 minutes of the match.`,
    water: `Water: at ${m(FIXED.water![0])} and ${m(FIXED.water![0] + FIXED.water![1])}, in the river.`, power: `Power: one every ${mins(FIXED.power![1])} minutes from ${m(FIXED.power![0])}, in the river. None repeats until all of them have appeared.`, each: 'What each power rune does',
  },
  wisdom: { t: 'Shrine of Wisdom', gives: '200 experience the first time and 200 more each time after: 200, 400, 600. The hero who activates it and the lowest-level hero of their team get it.', when: `Every ${mins(FIXED.wisdom![1])} minutes, from ${m(FIXED.wisdom![0])}.`, how: 'There is one on each side. Stay inside the circle for 3 seconds. If an enemy walks in, the count goes backwards.' },
  lotus: { t: 'Lotus pools', when: 'Each pool gives 1 lotus every 3 minutes and keeps 6 at most.', how: 'Stay near the centre and you pick them up by yourself. If an enemy walks in, the count goes backwards. Later in the match they come out bigger.' },
  buyback: { t: 'Buyback', cost: '200 gold plus one thirteenth of your net worth: your gold and the value of your items.', table: ['Net worth', 'Buyback costs'], after: 'You wait 8 minutes before you can buy back again, and your next death lasts 25 seconds longer.' },
  glyph: { t: 'Glyph of Fortification', gives: 'Your towers, barracks and other buildings take no damage for 6 seconds. The creeps of your waves, for 3.', when: '2 uses are kept. Each one takes 6 minutes to come back, with 7 seconds between one and the next.', care: 'Losing a tower no longer refreshes it: Valve removed that in 7.42.' },
  buildings: { t: 'Towers and barracks', head: ['Building', 'Last hit', 'Each player'], k: { t1: 'Tier 1 tower', t2: 'Tier 2 tower', t3: 'Tier 3 tower', t4: 'Tier 4 tower', melee: 'Melee barracks', ranged: 'Ranged barracks' }, none: 'NO DATA', noneWhy: "NO DATA: Valve's notes don't give the current figure of that tower." },
  sees: 'See', learn: 'What every objective gives',
};
export const goalText = { es, en };
