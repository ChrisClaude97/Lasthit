/** Routes of big items, the pieces on the way and what changed this week. Short lines: the number goes first. */
const es = {
  title: 'Rutas más usadas', one: 'Ruta más usada', size: (k: number): string => (k === 3 ? 'Los 3 primeros objetos grandes que más van juntos en una misma partida' : 'Los 2 primeros objetos grandes que más van juntos en una misma partida'),
  used: (n: string, of: string, p: string) => `${n} de ${of} partidas (${p})`, wins: (p: string) => `gana ${p}`, most: 'La más usada', best: 'Gana más',
  first: (i: string, m: string) => `antes, ${i} al min ${m}`, min: (m: string) => `min ${m}`,
  note: (of: string, n: string, k: number, gold: string) => `${of} de ${n} partidas terminaron ${k} objetos de ${gold} de oro o más. El orden es el minuto mediano. Quien llega a ${k} suele ir bien: compara las rutas entre sí, no con el total del héroe.`,
  none: 'SIN DATO de rutas', noneWhy: (n: string, min: number) => `En ${n} partidas, ninguna pareja de objetos grandes se repite ${min} veces.`, all: 'Ver las rutas y todos los objetos',
  piece: (to: string, done: string, n: string) => `Se usa antes de ${to}: acabó en él en ${done} de ${n} partidas.`, into: (to: string) => `va a ${to}`,
  week: 'Qué cambió esta semana', fresh: (b: string, n: string, d: string) => `${b} de sus ${n} partidas son de los últimos 7 días, desde el ${d}.`,
  same: 'Compra lo mismo que antes: ningún objeto sube o baja claramente.', few: (b: string, a: string, min: number) => `SIN DATO para comparar: ${b} partidas esta semana y ${a} antes, y pedimos ${min} en cada lado.`,
  move: (a: string, b: string) => `${a} → ${b}`, up: 'sube', down: 'baja', rowNote: (b: string, nb: string, a: string, na: string) => `${b} de ${nb} partidas esta semana. Antes, ${a} de ${na}.`, won: (p: string) => `Gana ${p} esta semana.`,
  weekNote: 'Solo sale lo que pasa del margen: lo demás puede ser suerte.',
  hard: 'Líneas difíciles', easy: 'Líneas favorables', gold: 'Oro contra el rival al min 10. En blanco, puede ser suerte.', pair: (n: string, min: number) => `Partida entera: SIN DATO, ${n} de ${min} con el más jugado.`, also: (i: string, n: string) => `Casi igual: ${i}, en ${n}.`,
};
const en: typeof es = {
  title: 'Most used builds', one: 'Most used build', size: (k) => (k === 3 ? 'The first 3 big items that most often go together in one game' : 'The first 2 big items that most often go together in one game'),
  used: (n, of, p) => `${n} of ${of} games (${p})`, wins: (p) => `wins ${p}`, most: 'Most used', best: 'Wins more',
  first: (i, m) => `first, ${i} at min ${m}`, min: (m) => `minute ${m}`,
  note: (of, n, k, gold) => `${of} of ${n} games finished ${k} items of ${gold} gold or more. The order is the median minute. Whoever gets to ${k} is usually doing well: compare the builds with each other, not with the hero's total.`,
  none: 'NO DATA on builds', noneWhy: (n, min) => `In ${n} games, no pair of big items comes up ${min} times.`, all: 'See the builds and every item',
  piece: (to, done, n) => `Used before ${to}: it became one in ${done} of ${n} games.`, into: (to) => `goes into ${to}`,
  week: 'What changed this week', fresh: (b, n, d) => `${b} of its ${n} games are from the last 7 days, since ${d}.`,
  same: 'It buys the same as before: no item clearly goes up or down.', few: (b, a, min) => `NO DATA to compare: ${b} games this week and ${a} before, and we ask for ${min} on each side.`,
  move: (a, b) => `${a} \u2192 ${b}`, up: 'going up', down: 'going down', rowNote: (b, nb, a, na) => `${b} of ${nb} games this week. Before, ${a} of ${na}.`, won: (p) => `Wins ${p} this week.`,
  weekNote: 'Only what goes beyond the margin is here: the rest can be luck.',
  hard: 'Hard lanes', easy: 'Good lanes', gold: 'Gold against the rival at min 10. In white, it can be luck.', pair: (n, min) => `Whole game: NO DATA, ${n} of ${min} with the most played.`, also: (i, n) => `Nearly the same: ${i}, in ${n}.`,
};
export const stepText = { es, en };
