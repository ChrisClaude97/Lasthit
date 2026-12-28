/** The first screen of Home, of a hero, of Selection and of the list of heroes: few words, always after or next to the number. */
const es = {
  key: 'Color de las victorias: verde, 51,0 % o más; rojo, 49,0 % o menos; sin color, entre los dos o con muestra pequeña.',
  quick: 'En 5 segundos', main: 'rol principal', other: 'rol elegido', of: (n: string, all: string) => `${n} de ${all} partidas`, wins: (n: string) => `gana, en ${n} partidas`, noWr: (n: string, min: number) => `${n} de ${min} partidas`,
  every: (p: string, n: string) => `En todos sus roles: ${p} en ${n}`, big: 'Primer objeto grande', at: (m: string) => `min ${m}`, bigIn: (n: string, of: string) => `en ${n} de ${of} partidas`, noBig: (n: string, min: number) => `Van ${n} partidas de las ${min} que pedimos.`,
  of7k: (x: string) => `${x} (7k+)`, worst: 'Le cuesta contra', best: 'Mejores aliados', games: (n: string) => `${n} part.`, none: 'SIN DATO', few: (n: string, min: number) => `La pareja con más partidas tiene ${n} de ${min}.`, only: (k: number) => (k === 1 ? 'Solo 1 pasa del mínimo.' : `Solo ${k} pasan del mínimo.`),
  foot: (p: string) => `Parche ${p}, 7k+. Rivales y aliados: puntos sobre lo esperado; sin color, puede ser suerte.`, footPro: (p: string) => `Rol, victorias y objeto: partidas pro, parche ${p}. Rivales y aliados: 7k+, en puntos; sin color, puede ser suerte.`, rest: 'Cargando el resto de la guía…',
  week: 'Cambio de la semana', weekWhy: (d: string) => `Puntos de victoria de los últimos 7 días contra antes, desde el ${d}. Sin color, puede ser suerte.`, weekNo: 'SIN DATO', all: (n: number) => `Ver los ${n}`, less: 'Ver menos', edit: 'Cambiar', choose: 'Elige tus héroes y aquí verás cómo cambian cada semana.', chooseGo: 'Elegir mis héroes',
  top: (pos: string) => `Ganan más: ${pos}`, topAll: 'Ganan más: todos los roles', myPos: 'Elegir mi posición', pick: 'Selección', pickWhat: 'Pon a los rivales y te digo a quién elegir',
  first: 'Elige a', least: 'El que menos pierde', then: 'O también', why: 'Por qué', against: (p: string, k: number, n: string) => `Gana ${p} contra ${k === 1 ? 'él' : 'ellos'}, en ${n} partidas`, withTeam: (n: string) => `${n} partidas con tus aliados`, small: 'muestra chica', loading: 'Cargando los cruces…', noPick: 'Pon un rival y sale aquí.',
  from: (p: string, a: string, b: string) => `7k+, parche ${p}, del ${a} al ${b}.`, how: 'Cómo se cuenta', mine: (pos: string) => `Tu posición: ${pos}`, sources: 'De dónde sale y cómo se cuenta',
};
const en: typeof es = {
  key: 'Color of the win rate: green, 51.0% or more; red, 49.0% or less; no color, in between or with a small sample.',
  quick: 'In 5 seconds', main: 'main role', other: 'chosen role', of: (n, all) => `${n} of ${all} games`, wins: (n) => `wins, in ${n} games`, noWr: (n, min) => `${n} of ${min} games`,
  every: (p, n) => `In all its roles: ${p} in ${n}`, big: 'First big item', at: (m) => `minute ${m}`, bigIn: (n, of) => `in ${n} of ${of} games`, noBig: (n, min) => `${n} games so far, of the ${min} we ask for.`,
  of7k: (x) => `${x} (7k+)`, worst: 'Struggles against', best: 'Best allies', games: (n) => `${n} games`, none: 'NO DATA', few: (n, min) => `The pair with the most games has ${n} of ${min}.`, only: (k) => `Only ${k} pass${k === 1 ? 'es' : ''} the minimum.`,
  foot: (p) => `Patch ${p}, 7k+. Rivals and allies: points above the expected; without color, it can be luck.`, footPro: (p) => `Role, wins and item: pro games, patch ${p}. Rivals and allies: 7k+, in points; without color, it can be luck.`, rest: 'Loading the rest of the guide…',
  week: 'Change of the week', weekWhy: (d) => `Win points of the last 7 days against before, since ${d}. Without color, it can be luck.`, weekNo: 'NO DATA', all: (n) => `See all ${n}`, less: 'See fewer', edit: 'Change', choose: 'Choose your heroes and see here how they change every week.', chooseGo: 'Choose my heroes',
  top: (pos) => `Winning the most: ${pos}`, topAll: 'Winning the most: every role', myPos: 'Choose my position', pick: 'Draft', pickWhat: 'Enter the enemies and I tell you who to pick',
  first: 'Pick', least: 'Loses the least', then: 'Or also', why: 'Why', against: (p, k, n) => `Wins ${p} against ${k === 1 ? 'it' : 'them'}, in ${n} games`, withTeam: (n) => `${n} games with your allies`, small: 'small sample', loading: 'Loading the matchups…', noPick: 'Enter an enemy and it shows here.',
  from: (p, a, b) => `7k+, patch ${p}, ${a} to ${b}.`, how: 'How it is counted', mine: (pos) => `Your position: ${pos}`, sources: 'Where it comes from and how it is counted',
};
export const fastText = { es, en };
