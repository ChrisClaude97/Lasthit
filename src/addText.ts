/** Numbers next to each other that look as if they should add up: which games each one counts, from which day to which day, and why a sum isn't 100. */
import type { Purpose } from './types';
const es = {
  /** The hero of the week and the trend: two stretches of days that don't share a single game. */
  days: (a: string, b: string) => `Del ${a} al ${b}`, before: (a: string, b: string) => `Antes, del ${a} al ${b}`, apart: 'Son dos tramos distintos: ninguna partida cuenta en los dos.',
  lately: (p: string, a: string, b: string, from: string, to: string) => `Parche ${p}, partidas de 7k+. Compara del ${a} al ${b} con los días de antes, del ${from} al ${to}: ninguna partida cuenta en los dos.`,
  was: (a: string, n: string) => `Antes ganaba el ${a} (${n}).`, now: (b: string, n: string) => `Ahora gana el ${b} (${n}).`,
  whole: (n: string, all: string, left: string) => `Se compara por días: entran ${n} de sus ${all} partidas. ${left === '1' ? 'La otra es' : `Las otras ${left} son`} de un día que todavía tiene pocas.`,
  round: (x: number) => `Suman ${x} % porque cada número está redondeado.`, roundGold: (x: number) => `Suman ${x} %: cada número está redondeado y no salen las fuentes de menos del 1 %.`,
  /** Under a list of one position. `n`: hero games in it. `read`: matches read whole, of everybody. */
  role: (p: string, n: string, read: string) => `Aquí cuentan solo ${p}: ${n} veces que alguien jugó de eso en esas ${read} partidas. Son unas dos por partida, y no justo dos, porque la posición se calcula por la línea y el oro.`,
  /** The list has only the heroes really played there, so its numbers add up to less than the total above. */
  tagged: (k: number, p: string, theirs: string, n: string, rest: string, more: number) => `La lista enseña solo ${k === 1 ? 'el héroe que se juega' : `los ${k} héroes que se juegan`} a menudo de ${p}: en 1 de cada 10 de sus partidas o más, o en 1 de cada 20 si son 30 al menos. Suman ${theirs} de esas ${n}.${more ? ` Las otras ${rest} son de ${more === 1 ? 'un héroe que casi nunca va' : `${more} héroes que casi nunca van`} ahí.` : ''}`,
  total: 'Es el total de partidas de 7k+, en todas las posiciones. Cada cruce cuenta muchas menos: el número va en su tarjeta.',
  atStart: 'al empezar', start: 'salida',
  lenTitle: 'Victorias según la duración, en todas sus posiciones',
  lenNote: (all: string, h: string, n: string, p: string, min: string) => `Es lo único de esta pestaña que no separa por rol: cuenta las ${all} partidas de 7k+ de ${h}, no solo las ${n} de ${p}. Separadas por rol, pocas duraciones llegan a ${min} partidas. La línea marca el 50 %.`,
  lenPro: (all: string, h: string) => `Cuenta las ${all} partidas de 7k+ de ${h} en todas sus posiciones, no las profesionales: de esas hay muy pocas para separarlas por duración. La línea marca el 50 %.`,
  won: (w: string, n: string, p: string) => `Ganó ${w} de ${n} (${p})`, wonFew: (n: string) => `Con ${n} no se puede decir cuánto gana`,
  /** The page shows pro games and there are too few for a percentage. */
  pro: { few: (n: string, min: number) => `Solo ${n === '1' ? '1 partida profesional' : `${n} partidas profesionales`}. Hacen falta ${min}.`, low: (min: number) => `La línea y el farmeo se enseñan desde ${min}, marcados como muestra pequeña. Con menos de 30 no damos objetivos.`,
    title: 'Victorias profesionales', won: (w: string, n: string, p: string) => `Ganó ${w} de ${n} partidas profesionales del Parche ${p}.`, pick: 'Elegido por profesionales', picked: (a: string, b: string, p: string) => `Parche ${p}. ${a} de ${b} partidas profesionales.` },
  aimsFew: (n: string, p: string) => `Hay ${n === '1' ? '1 partida' : `${n} partidas`} de ${p} aquí. Con menos de 30 no damos objetivos.`,
  /** The picks whose order chance alone could change. */
  near: 'El ± es el margen de cada uno. Si dos se llevan menos que eso, trátalos como iguales.', plus: (m: string) => `±${m} puntos`,
  dmg: { title: 'Tipo de daño de sus habilidades', kinds: { Magical: 'Mágico', Physical: 'Físico', Pure: 'Puro' }, none: 'ninguna', note: 'Cuenta habilidades, no lo que pegan. Los ataques normales son siempre daño físico, así que ese lo hace cualquier héroe.', pure: 'El daño puro no lo reduce ni la armadura ni la resistencia mágica.' },
  /** The page of the data. */
  window: (d: number, h: number, m: number, a: string, b: string, most: number) => `Son ${d === 1 ? '1 día' : `${d} días`}${h || m ? `, ${h} h y ${m} min` : ''}, de la primera partida a la última: del ${a} al ${b}. Lo más viejo que guardamos es de hace ${most} días. El primer día y el último están a medias.`,
  often: (days: number) => `Los números se rehacen varias veces al día, cada vez que se leen partidas nuevas. Entran esas y salen las de hace más de ${days} días, así que el total sube y baja. Hasta la siguiente vez, el total es el mismo en toda la web.`,
  results: (n: number, all: number) => (n === all ? `Los ${all} héroes` : `${n === 1 ? '1 héroe' : `${n} héroes`} de ${all}`), end: (n: number, all: number) => (n === all ? `Fin de la lista: los ${all} héroes.` : `Fin de la lista: ${n === 1 ? '1 héroe' : `${n} héroes`} de ${all}.`),
  /** What each filter that is on says, and the way to take them all off. */
  clear: 'Quitar filtros',
  /** Learn: the cards have an end, and the minute is of one card. */
  cardEnd: 'Es la última tarjeta.', restart: 'Volver a la primera',
  /** Compare: where the hero that is already there comes from. */
  mine: (h: string, here: boolean) => `De Mis héroes${here ? ', guardados en este dispositivo' : ''}: ${h}. Toca una imagen para cambiar de héroe.`, firstOne: (h: string) => `Empezamos con ${h}. Toca su imagen para cambiarlo.`,
  /** Where the comparison starts and who it offers, always said: a hero of theirs in the middle of a filtered list looked like part of it. */
  listOne: (h: string) => `${h} es el primero de la lista filtrada que tenías en Héroes. Toca su imagen para cambiarlo.`, ofList: 'De la lista que tenías en Héroes', ofMine: 'Mis héroes', ofRecent: 'Vistos hace poco',
  as: (p: string) => `Comparas de ${p}, la posición que tenías elegida. Cambian la línea, el oro y el primer objeto grande. Lo demás cuenta todas sus posiciones.`, asOwn: 'Ver a cada uno en su posición más jugada', bothAs: (p: string) => `Los dos de ${p}`, eachAs: 'Cada uno en la posición que ves', notAs: (h: string, p: string, own: string) => `${h} casi no se juega de ${p}: aquí ves sus números de ${own}.`,
  /** Panel, before anything is chosen. */
  order: 'Primero elige tu héroe. El reloj empieza cuando la partida llegue a 0:00.',
  /** What the item does about the skills under it, in Valve's sense. One line for the reason; Linken's Sphere and Lotus Orb do different things, so each says its own. */
  reply: {
    why: { immune: 'Actívala antes de que te llegue el hechizo. Mientras dura, sus efectos no te hacen nada.', dispel: 'Úsalo con el efecto ya puesto y te lo quita.', strongDispel: 'Te lo quita cuando el daño de un jugador te baja mucho la vida.', reflect: 'Solo sirve contra hechizos que te apuntan a ti, uno a uno.', sight: 'Te deja ver a los invisibles.', pierce: 'Tus ataques pueden darle aunque esquive.' } as Partial<Record<Purpose, string>>,
    each: { sphere: 'Bloquea un hechizo que te apunta y luego tarda en recargarse', lotus_orb: 'Mientras dura el escudo, devuelve el hechizo a quien te apunta. El daño lo recibes igual' } as Partial<Record<string, string>>,
  },
  /** Creators: a whole example, how long a guide is, and what nobody told them before publishing. */
  maker: {
    text: 'La explicación', long: (n: string, w: string) => `Este ejemplo tiene ${n} letras (${w} palabras). Una guía admite de 40 a 6.000 letras, contando los espacios.`, more: 'Ver también sus habilidades, objetos, Aghanim y cambios', less: 'Cerrar el resto del ejemplo', source: 'Las habilidades y los objetos del ejemplo salen de los datos de Axe en Línea difícil. El texto lo escribió LastHit como muestra.',
    good: 'Qué tiene una buena guía', goodList: ['Dice para quién es y cuándo no conviene.', 'Explica el porqué de cada objeto, no solo la lista.', 'Dice qué cambias según el rival.', 'Se revisa cuando sale un parche.'],
    needs: 'Puedes escribirla y verla sin cuenta. Para publicarla hace falta una cuenta gratis.',
    copy: 'Guarda una copia', copyNote: 'Tu guía entera en texto: explicación, habilidades, objetos y cambios. Los comentarios y los me gusta no van.', copyAll: 'Copiar todo el texto', copyGet: 'Descargar (.txt)',
  },
  here: 'Es la guía de esta página. Ver el Resumen', openIt: 'Ver la guía',
  /** 7k+, said where it is first read. */
  sevenK: '7k+: partidas donde los diez jugadores promedian 7.000 de MMR o más.',
};
export type Strings = typeof es;
const en: Strings = {
  days: (a, b) => `${a} to ${b}`, before: (a, b) => `Before, ${a} to ${b}`, apart: 'They are two separate stretches: no game counts in both.',
  lately: (p, a, b, from, to) => `Patch ${p}, 7k+ games. Compares ${a} to ${b} with the days before, ${from} to ${to}: no game counts in both.`,
  was: (a, n) => `Before, it won ${a} (${n}).`, now: (b, n) => `Now it wins ${b} (${n}).`,
  whole: (n, all, left) => `It compares day by day: ${n} of its ${all} games are in. ${left === '1' ? 'The other one is' : `The other ${left} are`} from a day that still has few.`,
  round: (x) => `They add up to ${x}% because every number is rounded.`, roundGold: (x) => `They add up to ${x}%: every number is rounded and sources under 1% are not listed.`,
  role: (p, n, read) => `Only ${p} counts here: ${n} times somebody played it in those ${read} matches. That is about two per match, and not exactly two, because the position is worked out from lane and gold.`,
  tagged: (k, p, theirs, n, rest, more) => `The list shows only the ${k === 1 ? 'hero' : `${k} heroes`} often played as ${p}: in 1 of every 10 of their games or more, or in 1 of every 20 if those are at least 30. They add up to ${theirs} of those ${n}.${more ? ` The other ${rest} are of ${more === 1 ? 'one hero that almost never goes' : `${more} heroes that almost never go`} there.` : ''}`,
  total: 'It is the total of 7k+ games, in every position. Each matchup counts far fewer: the number is on its card.',
  atStart: 'at the start', start: 'start',
  lenTitle: 'Win rate by match length, in all its positions',
  lenNote: (all, h, n, p, min) => `This is the only part of this tab that is not split by role: it counts the ${all} 7k+ games of ${h}, not only the ${n} as ${p}. Split by role, few lengths reach ${min} games. The line marks 50%.`,
  lenPro: (all, h) => `It counts the ${all} 7k+ games of ${h} in all its positions, not the pro ones: there are too few of those to split by length. The line marks 50%.`,
  won: (w, n, p) => `Won ${w} of ${n} (${p})`, wonFew: (n) => `${n} games can't say how often it wins`,
  pro: { few: (n, min) => `Only ${n === '1' ? '1 pro game' : `${n} pro games`}. It takes ${min}.`, low: (min) => `Lane and farm show from ${min}, marked as a small sample. Below 30 we give no goals.`,
    title: 'Pro win rate', won: (w, n, p) => `Won ${w} of ${n} pro games of Patch ${p}.`, pick: 'Picked by pros', picked: (a, b, p) => `Patch ${p}. ${a} of ${b} pro games.` },
  aimsFew: (n, p) => `There ${n === '1' ? 'is 1 game' : `are ${n} games`} as ${p} here. Below 30 we give no goals.`,
  near: 'The ± is the margin of each one. If two are closer than that, treat them as equal.', plus: (m) => `±${m} points`,
  dmg: { title: 'Damage type of their skills', kinds: { Magical: 'Magical', Physical: 'Physical', Pure: 'Pure' }, none: 'none', note: 'It counts skills, not how much they hit. Plain attacks are always physical damage, so every hero deals that.', pure: 'Neither armor nor magic resistance reduces pure damage.' },
  window: (d, h, m, a, b, most) => `That is ${d === 1 ? '1 day' : `${d} days`}${h || m ? `, ${h} h and ${m} min` : ''}, from the first match to the last: from ${a} to ${b}. The oldest we keep is from ${most} days ago. The first and the last day are not complete.`,
  often: (days) => `The numbers are made again several times a day, every time new matches are read. Those come in and the ones older than ${days} days go out, so the total goes up and down. Until the next time, the total is the same on the whole site.`,
  results: (n, all) => (n === all ? `All ${all} heroes` : `${n === 1 ? '1 hero' : `${n} heroes`} of ${all}`),
  clear: 'Clear filters', cardEnd: 'This is the last card.', restart: 'Back to the first one',
  mine: (h, here) => `From My heroes${here ? ', saved on this device' : ''}: ${h}. Tap a picture to change the hero.`, firstOne: (h) => `We start with ${h}. Tap the picture to change it.`,
  listOne: (h) => `${h} is the first one of the filtered list you had in Heroes. Tap the picture to change it.`, ofList: 'From the list you had in Heroes', ofMine: 'My heroes', ofRecent: 'Seen recently',
  as: (p) => `You are comparing as ${p}, the position you had chosen. The lane, the gold and the first big item change. The rest counts all their positions.`, asOwn: 'See each one in their most played position', bothAs: (p) => `Both as ${p}`, eachAs: 'Each one in the position you see', notAs: (h, p, own) => `${h} is hardly ever played as ${p}: these are the numbers as ${own}.`,
  order: 'Choose your hero first. The clock starts when the match reaches 0:00.',
  reply: {
    why: { immune: 'Turn it on before the spell reaches you. While it lasts, its effects do nothing to you.', dispel: 'Use it with the effect already on you and it takes it off.', strongDispel: 'It takes it off when damage from a player drops your health a lot.', reflect: 'It only works against spells aimed at you, one by one.', sight: 'It lets you see invisible heroes.', pierce: 'Your attacks can hit even when they would be evaded.' },
    each: { sphere: 'Blocks one spell aimed at you, then takes a while to come back', lotus_orb: 'While the shield lasts, it sends the spell back to whoever aims at you. You still take the damage' },
  },
  maker: {
    text: 'The explanation', long: (n, w) => `This example has ${n} letters (${w} words). A guide takes from 40 to 6,000 letters, spaces included.`, more: 'See its skills, items, Aghanim and changes too', less: 'Close the rest of the example', source: 'The skills and items of the example come from the data of Axe in the off lane. LastHit wrote the text as a sample.',
    good: 'What a good guide has', goodList: ['It says who it is for and when not to use it.', 'It explains the reason for each item, not only the list.', 'It says what you change against each enemy.', 'It is checked again when a patch comes out.'],
    needs: 'You can write it and see it without an account. To publish it you need a free account.',
    copy: 'Keep a copy', copyNote: 'Your whole guide as text: explanation, skills, items and changes. Comments and likes are not in it.', copyAll: 'Copy all the text', copyGet: 'Download (.txt)',
  },
  here: 'It is the guide of this page. See the Overview', openIt: 'See the guide',
  sevenK: '7k+: games where the ten players average 7,000 MMR or more.',
  end: (n, all) => (n === all ? `End of the list: all ${all} heroes.` : `End of the list: ${n === 1 ? '1 hero' : `${n} heroes`} of ${all}.`),
};
export const adds = { es, en };
/** What an item does for a reason. Linken's Sphere and Lotus Orb share theirs and do different things about it. */
export const doing = (t: { does: Record<Purpose, string>; au: typeof es }, p: Purpose, k: string) => (p === 'reflect' && t.au.reply.each[k]) || t.does[p];
