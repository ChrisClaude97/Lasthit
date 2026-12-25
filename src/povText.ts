/** What a page says when somebody could not tell what it counts: the position kept when the side changes, a page with one side only, and where each number of a comparison comes from. */
const es = {
  /** Under the two buttons of a hero: they count one position, and the rest of its games is said apart. */
  counted: (h: string, p: string, all: string, pro: string, seen: string) => `Los botones cuentan solo sus partidas de ${p}. En todas sus posiciones, ${h} tiene ${all} de 7k+ leídas enteras, de ${seen} con resultado, y ${pro} ${pro === '1' ? 'profesional' : 'profesionales'}.`,
  /** No position has enough pro games. */
  noSide: { title: (h: string, n: string) => (n === '0' ? `SIN DATO: ningún profesional jugó ${h} en este parche` : `SIN DATO: ${h} tiene ${n === '1' ? 'solo 1 partida profesional' : `solo ${n} partidas profesionales`} entre todos los roles`), why: (n: string, list: string, min: number) => (n === '0' ? 'No hay nada que contar, en ningún rol.' : `Son: ${list}. Con menos de ${min} en total no decimos en qué rol lo juegan ni qué objetos llevan. Cambiar de rol no ayuda: ninguno tiene suficientes.`), unseen: (n: string) => `sin posición clara ${n}`, go: (h: string, p: string, n: string) => `Ver la guía de 7k+ de ${h} ${p} (${n})`, picked: (a: string, b: string, r: string, ban: string) => `Elegido en ${a} de ${b} partidas profesionales (${r}). Baneado en ${ban}.` },
  /** Matchups only have 7k+ games. */
  only: { title: 'Elegiste Pro, pero los rivales solo tienen datos de 7k+', why: (min: number, all: string) => `Para hablar de un cruce hacen falta ${min} partidas entre los dos mismos héroes, y en todo el parche hay ${all} partidas profesionales. Cruces profesionales: SIN DATO. Lo de abajo es todo de 7k+. Tu elección de Pro sigue puesta en las otras pestañas.`, guides: 'Elegiste Pro. Eso cambia los números de las otras pestañas, no estas guías: las escriben creadores.', back: 'Pasar todo a 7k+' },
  proRate: (p: string, n: string) => `En 7k+ gana el ${p} contando todas sus posiciones (${n} partidas con resultado).`,
  draft: {
    small: 'Con muestra pequeña, por nombre', smallNote: (m: string) => `Aquí no hay un orden: con menos partidas, los puntos de cada uno todavía pueden moverse hasta ${m} arriba o abajo. Por eso van por nombre y no compiten con los de muestra grande.`, smallOnly: 'Ninguno de los que suman tiene todavía muestra grande contra este draft, así que hoy no hay un «mejor».',
    order: 'De más a menos puntos.',
    out: (total: number, k: number, all: number, shown: number, min: number, pos: string, known: number, lose: boolean) => `Hay ${total} héroes. ${k === 1 ? 'Quitamos el que ya pusiste' : `Quitamos los ${k} que ya pusiste`} y quedan ${total - k}. De esos ${total - k}, ${all} ${pos ? `se juegan de ${pos} y tienen` : 'tienen'} ${min} partidas de 7k+ o más ${k === 1 ? 'con el que pusiste' : known === k ? `con cada uno de los ${k} que pusiste` : `con ${known} de los ${k} que pusiste, que es lo máximo que llega a tener alguien hoy`}. Arriba ${shown === 1 ? 'sale 1' : `salen ${shown}`}: ${lose ? 'como menos de tres suman puntos, van también los que menos pierden' : 'los que suman puntos, 8 como mucho'}.`,
  },
  compare: {
    from: 'De qué partidas sale cada número', all: 'Victorias, rivales difíciles y duración', allWhy: 'Todas las de 7k+ con resultado, en cualquier posición. Para esto basta con saber quién jugó y quién ganó.', read: (w: string) => `Línea y primer objeto grande (${w})`, readWhy: 'Solo las leídas enteras, porque ahí se ven la posición, el oro y las compras. Por eso son menos. En la tabla, además, cuenta un solo rol de cada uno.', readPro: 'Elegiste Pro: estas dos partes cuentan solo partidas profesionales. Victorias, rivales y duración siguen siendo de 7k+.',
    dates: (a: string, b: string) => `Del ${a} al ${b}.`, same: (p: string) => `Las dos cuentas son del Parche ${p} y de las mismas fechas. Cambia cuántas partidas se pudieron leer enteras, no la época.`,
    generalNote: 'Todas las partidas de 7k+ con resultado, en cualquier posición. Debajo, las de cada uno.', laneNote: (w: string) => `Solo ${w} leídas enteras, por eso son menos que en Victorias. Oro y experiencia al minuto 10.`, powerNote: 'Victorias según cuánto duró la partida, con todas las de 7k+ con resultado. Debajo, las partidas de cada uno.',
    peak: (h: string, m: string, p: string, rest: string) => `Mejor tramo de ${h}: ${m} min. Ahí gana el ${p}; en el resto, el ${rest}.`, flat: (h: string, lo: string, hi: string) => `${h} no tiene un tramo claramente mejor: gana entre el ${lo} y el ${hi} dure lo que dure, y esa diferencia cabe en el margen.`, peakNote: 'Cada héroe se compara consigo mismo en sus otras duraciones, no con el otro.', both: (m: string) => `Los dos tienen su mejor tramo en ${m} min. No se contradice: cada uno se compara consigo mismo.`, there: (h: string, m: string, a: string, b: string) => `Entre ellos dos, en ${m} min gana más ${h}: ${a} contra ${b}.`, even: (m: string, a: string, b: string) => `Entre ellos dos, en ${m} min están parejos: ${a} y ${b}. La diferencia cabe en el margen.`,
  },
  nothing: (q: string) => `Ningún héroe ni objeto coincide con «${q}». Prueba con otra palabra.`,
  clock: { secs: (n: number) => `Los segundos llegan hasta 59 y pusiste ${n}. Por ejemplo: 12:30.`, mins: (most: number) => `El minuto llega hasta ${most}. Pon el del reloj del juego, por ejemplo 12:30.` },
  /** The panel's own way to the rest of the app. */ menu: 'Menú',
  /** Pictures that take a while. */ loading: 'Cargando imágenes…',
  /** A search in the creators section: its results go above the page, never instead of it. */
  find: {
    title: (q: string) => `Resultados de «${q}»`, none: (q: string) => `Ningún héroe ni creador coincide con «${q}». Prueba con otra palabra.`, noHero: (q: string) => `Ningún héroe coincide con «${q}». Prueba con otra palabra.`, noPerson: (q: string) => `Ningún creador coincide con «${q}».`,
    early: 'De momento aquí solo se encuentran héroes: ningún creador ha publicado todavía.', heroes: 'Abre las guías de ese héroe.',
  },
  /** Why a number counts fewer games than its role has. The reason goes next to the number, not somewhere else. */
  less: {
    lane: (n: string, all: string) => `${n} de sus ${all} partidas: las que tienen un rival claro en su línea al minuto 10`,
    big: (left: string) => ` En ${left === '1' ? 'la otra' : `las otras ${left}`} no compró ninguno: cuenta como grande desde 2.000 de oro.`,
    own: (h: string, all: string, w: string, n: string, p: string, lane: string, left: string) => `${h}: de sus ${all} ${w} leídas enteras, ${n} son de ${p}. La tabla cuenta ${left === '0' ? `esas ${n}.` : `${lane} de esas ${n}: en ${left === '1' ? 'la otra' : `las otras ${left}`} no hay un rival claro en su línea al minuto 10, y sin él no se puede decir quién la ganó.`}`,
    clear: 'Rival claro: uno solo del rol contrario, en la misma línea y con su oro anotado. Falta, por ejemplo, cuando los soportes se cambian de línea.',
    learn: (n: string, all: string) => `${n} de sus ${all}`, learnWhy: 'las que tienen un rival claro en su línea',
  },
  plays: (l: string) => `se juega de ${l}`, noPos: 'SIN DATO de posición',
  /** A long list shows its first ones and the rest on demand. */
  list: { first: (n: number, all: number) => `Salen los ${n} primeros de ${all}, por nombre. Para ir directo a uno, escríbelo en el buscador de arriba.`, more: (n: number) => `+ Ver más (${n})`, less: '− Ver menos' },
};
export type Words = typeof es;
const en: Words = {
  counted: (h, p, all, pro, seen) => `The buttons count only its games as ${p}. In all its positions, ${h} has ${all} 7k+ games read whole, out of ${seen} with a result, and ${pro} pro ${pro === '1' ? 'game' : 'games'}.`,
  noSide: { title: (h, n) => (n === '0' ? `NO DATA: no pro has played ${h} on this patch` : `NO DATA: ${h} has ${n === '1' ? 'only 1 pro game' : `only ${n} pro games`} in all the roles together`), why: (n, list, min) => (n === '0' ? 'There is nothing to count, in any role.' : `They are: ${list}. With fewer than ${min} in total we don't say which role they play it in or which items they buy. Changing role doesn't help: none has enough.`), unseen: (n) => `no clear position ${n}`, go: (h, p, n) => `See the 7k+ guide of ${h} ${p} (${n})`, picked: (a, b, r, ban) => `Picked in ${a} of ${b} pro games (${r}). Banned in ${ban}.` },
  only: { title: 'You chose Pro, but matchups only have 7k+ data', why: (min, all) => `To talk about a matchup it takes ${min} games between the same two heroes, and the whole patch has ${all} pro games. Pro matchups: NO DATA. Everything below is 7k+. Your choice of Pro stays on in the other tabs.`, guides: 'You chose Pro. That changes the numbers of the other tabs, not these guides: creators write them.', back: 'Switch everything to 7k+' },
  proRate: (p, n) => `In 7k+ it wins ${p} counting all its positions (${n} games with a result).`,
  draft: {
    small: 'Small samples, by name', smallNote: (m) => `There is no order here: with fewer games, the points of each one can still move up to ${m} up or down. That is why they go by name and don't compete with the ones with a big sample.`, smallOnly: 'None of the ones that add points has a big sample against this draft yet, so today there is no "best".',
    order: 'From most to fewest points.',
    out: (total, k, all, shown, min, pos, known, lose) => `There are ${total} heroes. We take out the ${k === 1 ? 'one' : k} you already put in, and ${total - k} are left. Of those ${total - k}, ${all} ${pos ? `are played as ${pos} and have` : 'have'} ${min} 7k+ games or more ${k === 1 ? 'with the one you put in' : known === k ? `with each of the ${k} you put in` : `with ${known} of the ${k} you put in, the most anybody has today`}. ${shown === 1 ? '1 shows' : `${shown} show`} above: ${lose ? 'fewer than three add points, so the ones that lose least go too' : 'the ones that add points, 8 at most'}.`,
  },
  compare: {
    from: 'Which games each number comes from', all: 'Wins, bad matchups and length', allWhy: 'All the 7k+ games with a result, in any position. For this it is enough to know who played and who won.', read: (w) => `Lane and first big item (${w})`, readWhy: 'Only the ones read whole, because those show the position, the gold and the purchases. That is why they are fewer. The table also counts a single role of each one.', readPro: 'You chose Pro: these two parts count only pro games. Wins, matchups and length are still 7k+.',
    dates: (a, b) => `From ${a} to ${b}.`, same: (p) => `Both counts are from Patch ${p} and the same dates. What changes is how many games could be read whole, not the period.`,
    generalNote: 'All the 7k+ games with a result, in any position. Below, how many of each one.', laneNote: (w) => `Only ${w} read whole, that is why they are fewer than in Win rate. Gold and experience at minute 10.`, powerNote: 'Win rate by how long the match lasted, with all the 7k+ games with a result. Below, the games of each one.',
    peak: (h, m, p, rest) => `Best stretch of ${h}: ${m} min. There it wins ${p}; in the rest, ${rest}.`, flat: (h, lo, hi) => `${h} has no clearly better stretch: it wins between ${lo} and ${hi} however long the game is, and that difference fits inside the margin.`, peakNote: 'Each hero is compared with itself at its other lengths, not with the other one.', both: (m) => `Both have their best stretch at ${m} min. It is no contradiction: each one is compared with itself.`, there: (h, m, a, b) => `Between the two of them, at ${m} min ${h} wins more: ${a} against ${b}.`, even: (m, a, b) => `Between the two of them, at ${m} min it is even: ${a} and ${b}. The difference fits inside the margin.`,
  },
  nothing: (q) => `No hero or item matches “${q}”. Try another word.`,
  clock: { secs: (n) => `Seconds go up to 59 and you typed ${n}. For example: 12:30.`, mins: (most) => `Minutes go up to ${most}. Type the game clock, for example 12:30.` },
  menu: 'Menu', loading: 'Loading pictures…',
  find: {
    title: (q) => `Results for “${q}”`, none: (q) => `No hero or creator matches “${q}”. Try another word.`, noHero: (q) => `No hero matches “${q}”. Try another word.`, noPerson: (q) => `No creator matches “${q}”.`,
    early: 'For now you can only find heroes here: no creator has published yet.', heroes: "Opens that hero's guides.",
  },
  less: {
    lane: (n, all) => `${n} of its ${all} games: the ones with a clear rival in the lane at minute 10`,
    big: (left) => ` In the other ${left === '1' ? 'one' : left} it bought none: an item counts as big from 2,000 gold.`,
    own: (h, all, w, n, p, lane, left) => `${h}: of its ${all} ${w} read whole, ${n} are as ${p}. The table counts ${left === '0' ? `those ${n}.` : `${lane} of those ${n}: in the other ${left === '1' ? 'one' : left} there is no clear rival in the lane at minute 10, and without one nobody can say who won it.`}`,
    clear: 'A clear rival: exactly one enemy of the opposite role, in the same lane and with their gold recorded. There is none, for example, when supports swap lanes.',
    learn: (n, all) => `${n} of its ${all}`, learnWhy: 'the ones with a clear rival in the lane',
  },
  plays: (l) => `played as ${l}`, noPos: 'NO DATA on position',
  list: { first: (n, all) => `The first ${n} of ${all}, by name. To go straight to one, type it in the search box above.`, more: (n) => `+ See more (${n})`, less: '− See fewer' },
};
export const pov = { es, en };
