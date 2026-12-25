/** Words of the neutral items on a hero's page, on the map, in Learn and in a creator's guide. What each item does is always Valve's own text. */
const es = {
  title: 'Objetos neutrales', of: (h: string, pos: string) => `Objetos neutrales de ${h}, ${pos}`,
  what: (n: number) => `Son un equipo aparte: no se compran con oro. Los fabricas con Neutralita, que cae al limpiar campamentos de la jungla. Solo llevas uno a la vez, y hay ${n} niveles que se abren con los minutos.`,
  from: (p: string) => `Niveles, minutos y textos de los archivos del juego, parche ${p}.`,
  head: ['Nivel', 'Desde el', 'Neutralita'], tier: (n: number) => `Nivel ${n}`, since: (m: string) => `desde el minuto ${m}`, cost: (n: number) => `${n} de Neutralita`,
  order: 'Son niveles seguidos: sin fabricar el 1 no puedes hacer el 2.',
  offer: (a: number, b: number) => `Al fabricar no salen los ${b}: el juego te ofrece ${a} opciones. Por eso ni el más elegido llega a casi todas las partidas.`, take: 'Toma el que esté más arriba de esta lista.',
  made: (k: string, n: string) => `En ${k} de ${n} partidas fabricó uno de este nivel. Lo que eligió:`, share: (p: string, k: string, n: string) => `${p}: ${k} de ${n} partidas`, won: (p: string, w: string, k: string) => `Con él ganó el ${p} (${w} de ${k}).`,
  kept: (k: string, n: string) => `En ${k} de ${n} se quedó el objeto del nivel anterior y solo cambió la mejora.`, extra: 'Mejora que más le pone:',
  few: (n: string, min: number) => `SIN DATO: en ${n === '1' ? '1 partida' : `${n} partidas`} fabricó uno de este nivel y hacen falta ${min}.`,
  no: 'SIN DATO.', soon: (who: string) => `SIN DATO todavía de qué neutrales eligen: LastHit empezó a leerlos el 25 de diciembre de 2026 y aún no tiene ${who} con ese detalle. Lo que hace cada uno sí está completo.`,
  sample: (n: string, who: string, all: string) => `${n} de ${all} ${who} traen este detalle: se lee desde el 25 de diciembre de 2026.`,
  other: (who: string, item: string, share: string) => `En ${who} sí hay dato: el que más elige es ${item}, ${share}.`,
  all: (n: number) => `Qué hace cada uno de los ${n}`, shut: 'Cerrar la lista', every: 'Todos los de este nivel', see: 'Todos los objetos neutrales y sus mejoras', does: 'Qué hace cada uno', short: 'Neutrales',
  map: 'Objetos neutrales: para qué sirve limpiar campamentos', mapNote: 'Al limpiar entero un campamento de la jungla cae Neutralita: 2 para quien la recoge y 1 para un compañero. En los ancestrales, 3 y 2.', hero: 'En la guía de cada héroe, en Objetos, está cuáles elige más en cada posición.',
  mine: {
    title: 'Objetos neutrales (opcional)', note: (max: number) => `Marca hasta ${max} por nivel, del que más te gusta al que menos: en la partida solo salen unos cuantos. El porcentaje es lo que se fabrica en esta posición.`, why: 'Por qué o cuándo (opcional)', hint: 'Ejemplo: el primero si vas ganando la línea',
    none: 'De esta posición aún no hay porcentajes en este nivel: SIN DATO.', of: (n: string) => `Porcentaje de las ${n} partidas de esta posición que fabricaron uno de este nivel.`, shown: 'Objetos neutrales recomendados', shownNote: (p: string) => `El orden lo pone su autor: toma el primero que te ofrezca el juego. Lo que hace cada uno es texto de Valve, parche ${p}.`, gone: 'Ya no está en este parche.', empty: 'No has marcado objetos neutrales. Si lo dejas así, tu guía sale sin esa parte.',
  },
};
export type NeutralStrings = typeof es;
const en: NeutralStrings = {
  title: 'Neutral items', of: (h, pos) => `Neutral items of ${h}, ${pos}`,
  what: (n) => `They are a separate piece of gear: gold doesn't buy them. You craft them with Madstone, which drops when you clear jungle camps. You carry one at a time, and there are ${n} tiers that open as the minutes go by.`,
  from: (p) => `Tiers, minutes and texts from the game's files, patch ${p}.`,
  head: ['Tier', 'From', 'Madstone'], tier: (n) => `Tier ${n}`, since: (m) => `from minute ${m}`, cost: (n) => `${n} Madstone`,
  order: "The tiers go one after another: without crafting tier 1 you can't make tier 2.",
  offer: (a, b) => `Crafting doesn't offer all ${b}: the game gives you ${a} options. That is why not even the favourite gets into nearly every match.`, take: 'Take the one highest on this list.',
  made: (k, n) => `In ${k} of ${n} matches it crafted one of this tier. What it chose:`, share: (p, k, n) => `${p}: ${k} of ${n} matches`, won: (p, w, k) => `It won ${p} with it (${w} of ${k}).`,
  kept: (k, n) => `In ${k} of ${n} it kept the item of the tier before and only changed the enchantment.`, extra: 'Enchantment it takes most:',
  few: (n, min) => `NO DATA: it crafted one of this tier in ${n === '1' ? '1 match' : `${n} matches`} and ${min} are needed.`,
  no: 'NO DATA.', soon: (who) => `NO DATA yet on which neutral items are chosen: LastHit started reading them on December 25, 2026 and has no ${who} with that detail so far. What each one does is complete.`,
  sample: (n, who, all) => `${n} of ${all} ${who} have this detail: it is read since December 25, 2026.`,
  other: (who, item, share) => `In ${who} there is data: it takes ${item} most, ${share}.`,
  all: (n) => `What each of the ${n} does`, shut: 'Close the list', every: 'All of this tier', see: 'Every neutral item and its enchantments', does: 'What each one does', short: 'Neutral items',
  map: 'Neutral items: what clearing camps is for', mapNote: 'Clearing a whole jungle camp drops Madstone: 2 for whoever picks it up and 1 for a teammate. In ancient camps, 3 and 2.', hero: 'The guide of each hero, under Items, has which ones it takes most in every position.',
  mine: {
    title: 'Neutral items (optional)', note: (max) => `Mark up to ${max} per tier, from the one you like most to the least: a match only offers a few. The percentage is what this position crafts.`, why: 'Why or when (optional)', hint: 'Example: the first one if you are winning the lane',
    none: 'No percentages for this position in this tier yet: NO DATA.', of: (n) => `Share of the ${n} games of this position that crafted one of this tier.`, shown: 'Recommended neutral items', shownNote: (p) => `The order is the author's: take the first one the game offers you. What each one does is Valve's text, patch ${p}.`, gone: 'It is no longer in this patch.', empty: "You haven't marked neutral items. If you leave it like this, your guide goes out without that part.",
  },
};
export const neutralText = { es, en };
