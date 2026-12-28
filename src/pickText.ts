/** Words of what comes before and after a match: five heroes to pick, what the team lacks, the most dangerous enemy, the tier list and the last game. */
const es = {
  five: {
    title: '5 para ti', open: 'Ver los 5', shut: 'Cerrar', note: 'Tres tuyos y dos de los que más ganan en el parche, con sus puntos en esta selección.', empty: 'Tres tuyos y dos de los que más ganan en el parche. Pon a un rival y verás cómo van contra él.',
    mine: 'De los tuyos', patch: 'Fuertes del parche',
    own: (p: string, w: number, n: number) => `Ganas ${p} con este héroe: ${w} de tus ${n} clasificatorias del parche.`, some: (w: number, n: number) => `Tu favorito. ${n === 1 ? 'Llevas 1 clasificatoria con él en el parche' : `Llevas ${n} clasificatorias con él en el parche`}, ${w === 1 ? '1 ganada' : `${w} ganadas`}.`, fav: 'Tu favorito.',
    rate: (p: string, n: string, pos: string) => `En 7k+ gana ${p}, en ${n} partidas${pos ? ` de ${pos}` : ''}.`, small: 'Muestra chica.', noRate: 'SIN DATO de victorias en 7k+: muy pocas partidas.', noDraft: 'SIN DATO contra esta selección.',
    none: 'Marca los héroes que juegas o conecta Steam, y aquí salen tres tuyos.', away: (pos: string) => `Ninguno de tus héroes se juega de ${pos} en 7k+.`, never: 'Tus héroes ya están en la selección.', choose: 'Elegir mis héroes', steam: 'Conectar Steam',
    noPatch: 'Ninguno de los que más ganan suma puntos en esta selección.', points: 'puntos', where: 'Tus partidas salen de la lista pública de OpenDota y se quedan en este dispositivo.',
  },
  has: {
    title: 'Qué le falta a tu equipo', full: 'A tu equipo no le falta nada básico', note: (n: number) => `Con ${n} héroes, por los roles que Valve da a cada uno en el juego.`, k: { stop: 'Control: frenar al rival', start: 'Empezar la pelea', hold: 'Aguantar golpes', push: 'Tumbar torres' },
    lack: 'Falta', bit: 'Poco', ok: 'Bien', cover: (l: string) => `Lo cubre ${l}.`, noCover: 'Ninguno de los que suman puntos aquí lo cubre.',
    phys: 'Todo el daño es físico: si el rival compra armadura, frena a tu equipo entero.', magic: 'Todo el daño es mágico: si el rival compra BKB, frena a tu equipo entero.', dmg: (p: number, m: number) => `Daño: ${p === 1 ? '1 físico' : `${p} físicos`} y ${m === 1 ? '1 mágico' : `${m} mágicos`}, según sus partidas de 7k+.`,
  },
  danger: {
    title: 'Rival más peligroso', team: (p: string, n: string, k: number, of: number) => `Gana ${p} contra tu equipo, en ${n} partidas ${k === of ? (of === 1 ? 'contra tu héroe' : `contra tus ${of} héroes`) : `contra ${k} de tus ${of} héroes`}.`, all: (p: string, n: string) => `Es el rival que más gana en el parche: ${p} en ${n} partidas. Con tu equipo puesto te digo a quién le gana más.`,
    luck: 'La ventaja es pequeña: con esta muestra puede ser suerte.', prey: (h: string, p: string, n: string) => `A quien más le gana es a ${h}: ${p} en ${n} partidas.`, thru: 'Atraviesa BKB.', stop: 'BKB lo frena.', upto: (s: string) => `hasta ${s} s`, none: (min: number) => `SIN DATO: ningún rival llega a ${min} partidas contra tus héroes.`,
  },
  tier: {
    title: 'Tier list', link: 'Tier list por posición', note: (p: string) => `Partidas de 7k+, parche ${p}. Sin notas ni opiniones: solo cuántas gana cada héroe en esa posición y en cuántas partidas.`, up: 'Ganan más', even: 'Parejos', down: 'Pierden más', few: 'Muestra chica',
    why: { up: 'Pasan de 50 % incluso restando el margen de error.', even: 'Su margen de error toca el 50 %: pueden estar a un lado o al otro.', down: 'No llegan a 50 % ni sumando el margen de error.', few: (n: string) => `Menos de ${n} partidas en esta posición. No los ponemos en ningún grupo; van por número de partidas.` },
    none: 'Ninguno por ahora.', games: (n: string) => `${n} part.`, all: (n: number) => `Ver los ${n}`, less: 'Ver menos', out: (n: number, min: number) => `${n === 1 ? 'Falta 1 héroe' : `Faltan ${n} héroes`}: no ${n === 1 ? 'llega' : 'llegan'} a ${min} partidas en esta posición.`,
  },
  last: {
    title: 'Tu última partida', another: 'Una partida anterior', note: (m: string) => `Al lado de jugadores ${m} en tu misma posición. Tus números y los suyos, sin nota.`, noMedal: 'SIN DATO de tu medalla en esta posición: todavía no hay partidas suficientes para decir qué es lo normal.', won: 'Ganada', lost: 'Perdida', min: (m: string) => `${m} min`,
    k: { lh: 'Últimos golpes al 10', gpm: 'Oro por minuto', dead: 'Muertes', key: 'Primer objeto caro', wards: 'Observadores y centinelas' }, you: 'Tú', usual: 'Lo normal', at: (m: string) => `min ${m}`,
    place: { top: 'Mejor que 3 de cada 4', over: 'Mejor que la mitad', same: 'Como la mitad', under: 'Por debajo de la mitad', low: 'Por debajo de 3 de cada 4' }, mean: { top: 'Mejor que lo normal', over: 'Mejor que lo normal', same: 'Lo normal', under: 'Peor que lo normal', low: 'Peor que lo normal' },
    any: 'Con cualquier objeto, solo de referencia', best: 'Lo mejor', worst: 'Lo primero a mejorar', n: (n: string) => `${n} partidas`, half: (a: string, b: string) => `La mitad: ${a} a ${b}`,
    items: 'Contra esos rivales', one: 'Una partida sola no dice cómo juegas: mira también la tendencia de abajo.', only: 'Una partida sola no dice cómo juegas. Con 5 leídas sale tu tendencia.', others: 'Otras partidas', wait: 'Tu partida más nueva todavía se está leyendo en OpenDota. Suele tardar unos minutos.', home: (h: string, won: boolean) => `Última: ${h}, ${won ? 'ganada' : 'perdida'}.`, see: 'Verla contra mi medalla',
  },
};
const en: typeof es = {
  five: {
    title: '5 for you', open: 'See the 5', shut: 'Close', note: 'Three of yours and two of the biggest winners of the patch, with their points in this draft.', empty: 'Three of yours and two of the biggest winners of the patch. Add an enemy to see how they do against it.',
    mine: 'Yours', patch: 'Strong this patch',
    own: (p, w, n) => `You win ${p} with this hero: ${w} of your ${n} ranked games of the patch.`, some: (w, n) => `Your favorite. ${n === 1 ? '1 ranked game with it this patch' : `${n} ranked games with it this patch`}, ${w} won.`, fav: 'Your favorite.',
    rate: (p, n, pos) => `At 7k+ it wins ${p}, in ${n} games${pos ? ` as ${pos}` : ''}.`, small: 'Small sample.', noRate: 'NO DATA of wins at 7k+: very few games.', noDraft: 'NO DATA against this draft.',
    none: 'Mark the heroes you play or connect Steam, and three of yours show here.', away: (pos) => `None of your heroes is played as ${pos} at 7k+.`, never: 'Your heroes are already in the draft.', choose: 'Choose my heroes', steam: 'Connect Steam',
    noPatch: 'None of the biggest winners adds points in this draft.', points: 'points', where: "Your games come from OpenDota's public list and stay on this device.",
  },
  has: {
    title: 'What your team lacks', full: 'Your team has all the basics', note: (n) => `With ${n} heroes, by the roles Valve gives each one in the game.`, k: { stop: 'Control: stopping enemies', start: 'Starting the fight', hold: 'Taking the hits', push: 'Taking towers' },
    lack: 'Missing', bit: 'A little', ok: 'Good', cover: (l) => `${l} would cover it.`, noCover: 'None of the ones that add points here covers it.',
    phys: 'All the damage is physical: armor lets the enemy stop all of you.', magic: 'All the damage is magical: BKB lets the enemy stop all of you.', dmg: (p, m) => `Damage: ${p} physical and ${m} magical, from their 7k+ games.`,
  },
  danger: {
    title: 'Most dangerous enemy', team: (p, n, k, of) => `Wins ${p} against your team, in ${n} games ${k === of ? (of === 1 ? 'against your hero' : `against your ${of} heroes`) : `against ${k} of your ${of} heroes`}.`, all: (p, n) => `It is the enemy that wins the most this patch: ${p} in ${n} games. Add your team and I tell you who it beats the most.`,
    luck: 'The edge is small: with this sample it can be luck.', prey: (h, p, n) => `It beats ${h} the most: ${p} in ${n} games.`, thru: 'It goes through BKB.', stop: 'BKB stops it.', upto: (s) => `up to ${s} s`, none: (min) => `NO DATA: no enemy has ${min} games against your heroes.`,
  },
  tier: {
    title: 'Tier list', link: 'Tier list by position', note: (p) => `7k+ games, patch ${p}. No grades and no opinions: only how often each hero wins in that position and in how many games.`, up: 'Win more', even: 'Even', down: 'Lose more', few: 'Small sample',
    why: { up: 'Over 50% even after taking away the margin of error.', even: 'Their margin of error touches 50%: they can be on either side.', down: 'Under 50% even after adding the margin of error.', few: (n) => `Fewer than ${n} games in this position. They are in no group; they go by number of games.` },
    none: 'None for now.', games: (n) => `${n} games`, all: (n) => `See all ${n}`, less: 'See fewer', out: (n, min) => `${n === 1 ? '1 hero is' : `${n} heroes are`} missing: fewer than ${min} games in this position.`,
  },
  last: {
    title: 'Your last game', another: 'An earlier game', note: (m) => `Next to ${m} players in your same position. Your numbers and theirs, no grade.`, noMedal: 'NO DATA of your medal in this position: not enough games yet to say what is normal.', won: 'Won', lost: 'Lost', min: (m) => `${m} min`,
    k: { lh: 'Last hits at 10', gpm: 'Gold per minute', dead: 'Deaths', key: 'First expensive item', wards: 'Observers and sentries' }, you: 'You', usual: 'Normal', at: (m) => `min ${m}`,
    place: { top: 'Better than 3 of 4', over: 'Better than half', same: 'Like half of them', under: 'Below half of them', low: 'Below 3 of 4' }, mean: { top: 'Better than normal', over: 'Better than normal', same: 'Normal', under: 'Worse than normal', low: 'Worse than normal' },
    any: 'With any item, only as a reference', best: 'The best part', worst: 'First thing to improve', n: (n) => `${n} games`, half: (a, b) => `Half of them: ${a} to ${b}`,
    items: 'Against those enemies', one: 'One game alone does not say how you play: look at the trend below too.', only: 'One game alone does not say how you play. With 5 read, your trend shows.', others: 'Other games', wait: 'Your newest game is still being read by OpenDota. It usually takes a few minutes.', home: (h, won) => `Last one: ${h}, ${won ? 'won' : 'lost'}.`, see: 'See it against my medal',
  },
};
export const pickText = { es, en };
