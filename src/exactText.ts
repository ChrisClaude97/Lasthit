/** Eighth look at the site (December 25, 2026): every sum says all its parts, every difference its margin, and every date what it is the date of. */
const es = {
  /** How the games of a role split by their first big item. The three parts add up to all of them. */
  big: (item: string, n: string, other: string, none: string, all: string, who: string) =>
    `De ${all} ${who}: ${item} fue el primero en ${n}${other === '0' && none === '0' ? '' : `${none === '0' ? ' y' : ','} otro objeto grande en ${other}`}${none === '0' ? '' : ` y ninguno en ${none}`}. Cuenta como grande desde 2.000 de oro.`,
  /** The newest match read whole, next to the newest one with only its result: two dates of the same data. */
  last: (m: string, r: string) => `Última partida leída entera: ${m}. Las que solo traen el resultado llegan al ${r}: leer una entera tarda más, por eso estos números van unas horas por detrás`,
  lastShort: (r: string) => `Leer una entera tarda más: las que solo traen el resultado llegan ya al ${r}.`, upTo: (p: string, d: string) => `Parche ${p}, partidas leídas hasta el ${d}`,
  /** The two buttons of a hero with a position chosen. */
  of: (n: string, all: string) => `${n} de ${all}`,
  counted: (h: string, p: string, seen: string) => `En cada botón: sus partidas de ${p}, de todas las que tiene en cualquier posición. Las de 7k+ son las leídas enteras; con resultado hay ${seen} de ${h}.`,
  pros: (n: string, l: string) => (n === '0' ? 'Ningún profesional lo jugó en este parche.' : n === '1' ? `Su única partida profesional: ${l}.` : `Sus ${n} profesionales: ${l}.`),
  lane: {
    face: (a: string, b: string) => `Cara a cara: ${a} contra ${b} en la misma línea`, faceNot: 'Es SIN DATO solo de este cruce. La tabla de abajo es otra cosa: cada uno en su línea contra cualquier rival.',
    own: 'Cada uno en su línea, contra cualquier rival', ownNote: 'No es un cara a cara: cuenta todas sus líneas, sea quien sea el rival.',
    pm: (g: string, off: string) => `${g} ±${off}`, off: (o: string) => `±${o} de oro`,
    vsNote: 'Diferencia media de oro al minuto 10 frente a ese rival. El ± es cuánto puede moverse por azar con esas partidas.',
    good: 'De la mejor a la menos buena. Solo salen las que superan su margen.', bad: 'De la peor a la menos mala. Solo salen las que superan su margen.', none: (n: number) => (n === 1 ? 'Hay 1 rival medido, y ninguno supera aquí su margen.' : `Hay ${n} rivales medidos, y ninguno supera aquí su margen.`),
    maybe: 'Sin confirmar', maybeNote: 'O hay menos de 30 partidas, o con su margen todavía no se sabe si la línea es favorable, difícil o pareja. Con más partidas se decide: úsalo como pista.',
    even: 'Líneas parejas', evenNote: (g: string) => `Parejas también con su margen: ni en el peor caso ni en el mejor la diferencia pasa de ${g} de oro al minuto 10.`,
    maybeAim: (h: string) => `Línea sin confirmar contra ${h}`, maybeWhy: 'Con ese margen todavía no se sabe si es favorable, difícil o pareja.', fewWhy: (min: number) => `Son menos de ${min} partidas: tómalo solo como pista.`,
  },
  plan: {
    /** The goal when only one of the two stretches is good. */ mid: 'Cierra entre el minuto 25 y el 35', soon: 'Cierra antes del minuto 25', lateMid: 'Llega al tramo de 45 a 55', last: 'Pasa del minuto 55', slow: 'Frena su farmeo', long: 'Compra minutos, sin alargarla',
    not25: (v: string) => `Antes del 25 todavía no: ahí tu equipo va ${v}. Usa ese rato para torres y mapa, no para forzar el final.`, not35: (v: string) => `Del 25 al 35 ya no: ahí tu equipo va ${v}.`,
    not45: (v: string) => `Del 45 al 55 todavía no: ahí tu equipo va ${v}.`, not55: (v: string) => `Más allá del 55 ya no: ahí tu equipo va ${v}.`,
    noEarly: (a: string, b: string) => `Es por su farmeo, no por la duración: antes del 25 tu equipo va ${a}, y del 25 al 35 va ${b}. Quítale campamentos y torres en vez de forzar el final.`, noLate: (a: string, b: string) => `Solo hasta ahí: del 45 al 55 tu equipo va ${a}, y más allá va ${b}.`,
    best: (c: string, v: string) => ` Por duración, el mejor tramo de tu equipo es «${c}»: ${v}.`, luck: ', que puede ser casualidad',
    bars: 'El ± es el margen de cada tramo. En gris, los que caben en él: pueden ser casualidad.',
  },
  goods: { same: 'Se llama igual en Dota 2 en español', sameNote: (l: string) => `Los nombres son los del juego en español. Valve deja algunos sin traducir, como ${l}: no son un error de la lista.` },
};
export type Exact = typeof es;
const en: Exact = {
  big: (item, n, other, none, all, who) =>
    `Of ${all} ${who}: ${item} came first in ${n}${other === '0' && none === '0' ? '' : `${none === '0' ? ' and' : ','} another big item in ${other}`}${none === '0' ? '' : ` and none in ${none}`}. An item counts as big from 2,000 gold.`,
  last: (m, r) => `Newest match read whole: ${m}. The ones with only a result reach ${r}: reading one whole takes longer, so these numbers run some hours behind`,
  lastShort: (r) => `Reading one whole takes longer: the ones with only a result already reach ${r}.`, upTo: (p, d) => `Patch ${p}, matches read up to ${d}`,
  of: (n, all) => `${n} of ${all}`,
  counted: (h, p, seen) => `On each button: its games as ${p}, out of all it has in any position. The 7k+ ones are those read whole; with a result there are ${seen} of ${h}.`,
  pros: (n, l) => (n === '0' ? 'No pro played it on this patch.' : n === '1' ? `Its only pro game: ${l}.` : `Its ${n} pro games: ${l}.`),
  lane: {
    face: (a, b) => `Head to head: ${a} against ${b} in the same lane`, faceNot: 'NO DATA only for this pair. The table below is something else: each one in its lane against any enemy.',
    own: 'Each one in its lane, against any enemy', ownNote: 'It is not a head to head: it counts all its lanes, whoever the enemy is.',
    pm: (g, off) => `${g} ±${off}`, off: (o) => `±${o} gold`,
    vsNote: 'Mean gold gap at minute 10 against that enemy. The ± is how far it can move by chance with those games.',
    good: 'From the best one down. Only the ones beyond their margin.', bad: 'From the worst one up. Only the ones beyond their margin.', none: (n) => (n === 1 ? 'There is 1 enemy measured, and it is not beyond its margin here.' : `There are ${n} enemies measured, and none is beyond its margin here.`),
    maybe: 'Unconfirmed', maybeNote: 'Either there are fewer than 30 games, or with its margin nobody can tell yet if the lane is good, hard or even. More games will settle it: use it as a hint.',
    even: 'Even lanes', evenNote: (g) => `Even with their margin too: neither at worst nor at best does the gap go past ${g} gold at minute 10.`,
    maybeAim: (h) => `Unconfirmed lane against ${h}`, maybeWhy: 'With that margin nobody can tell yet if it is good, hard or even.', fewWhy: (min) => `Those are fewer than ${min} games: take it only as a hint.`,
  },
  plan: {
    mid: 'Close it between minute 25 and 35', soon: 'Close it before minute 25', lateMid: 'Reach the stretch from 45 to 55', last: 'Go past minute 55', slow: 'Slow down their farm', long: 'Buy time, not a long game',
    not25: (v) => `Not before 25 yet: there your team is at ${v}. Use that time for towers and the map, not to force the end.`, not35: (v) => `From 25 to 35 no longer: there your team is at ${v}.`,
    not45: (v) => `From 45 to 55 not yet: there your team is at ${v}.`, not55: (v) => `Past 55 no longer: there your team is at ${v}.`,
    noEarly: (a, b) => `It is because of their farm, not of the length: before 25 your team is at ${a}, and from 25 to 35 at ${b}. Take camps and towers from them instead of forcing the end.`, noLate: (a, b) => `Only until then: from 45 to 55 your team is at ${a}, and past that at ${b}.`,
    best: (c, v) => ` By length, the best stretch of your team is "${c}": ${v}.`, luck: ', which can be chance',
    bars: 'The ± is the margin of each stretch. In gray, the ones that fit inside it: they can be chance.',
  },
  goods: { same: 'Same name in the Spanish game', sameNote: (l) => `Some names, like ${l}, are the same in the Spanish game.` },
};
export const exact = { es, en };
