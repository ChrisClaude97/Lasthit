/** Where every number comes from, in one place: until when we counted, which games a tab uses, how the points of a pick add up and how sure a matchup is. */
const es = {
  /** The first page's title, for who listens to it. */ homeTitle: 'LastHit, guía de Dota 2 con datos reales',
  /** How fresh the numbers are: when the newest match in them was played. The same words on the first page, on every block that counts all the games and on the data page. */
  last: (m: string) => `Última partida: ${m}`, clock: 'hora de tu reloj',
  /** When the sums were made, which is always some hours after. Only on the data page. */
  made: (m: string, h: string) => `Números hechos: ${m}, ${h} después de esa última partida. Una partida tarda unas horas en entrar porque se leen por tandas.`, hours: (h: number) => (h < 1 ? 'menos de una hora' : h === 1 ? '1 hora' : `${h} horas`),
  cuts: 'Por qué cambia el total', cutsList: 'Las últimas veces que se rehicieron', cutsRow: (n: string, pro: string) => `${n} de 7k+ y ${pro} profesionales`, now: 'el que ves ahora',
  /** Two different counts of the same hero side by side: what each one is. */
  whole: 'leídas enteras', withResult: 'con resultado',
  tal: (l: number, n: string, of: string) => `Nivel ${l}: en ${n} de ${of} partidas eligieron uno de estos dos.`, talRest: 'Los porcentajes de cada nivel salen solo de esas. En las demás, la partida acabó antes o no lo cogieron.',
  talFew: (l: number, n: number, of: string, min: number) => `Nivel ${l}: SIN DATO, ${n === 0 ? 'en ninguna' : n === 1 ? 'solo en 1' : `solo en ${n}`} de ${of} partidas llegaron a elegir aquí. Hacen falta ${min} para decir cuál va mejor, por eso no hay porcentajes.`,
  /** The sum behind the points of a pick. */
  sum: { base: 'en general', rest: 'con los que pusiste', total: (p: string) => `= ${p} puntos`, wins: (p: string, n: string) => `gana el ${p} en ${n} partidas`, none: 'SIN DATO: no suma ni resta', steps: (usual: string, d: string, k: number, p: string) => `Lo normal era el ${usual}: ${d}. Por sus partidas cuenta el ${k} %: ${d} × ${k} % = ${p}` },
  sumShort: 'Puntos: lo que gana en general más lo que suma o resta con los que pusiste.',
  sumHow: [
    'Los puntos son una suma. Primero, lo que ese héroe gana en general por encima del 50 %: si gana el 55,8 %, son +5,8. Después, lo que gana de más o de menos en cada cruce con los héroes que pusiste.',
    '«De más o de menos» es frente a lo normal: si contra ese rival lo normal era ganar el 54 % y gana el 53 %, ese cruce va 1 punto por debajo. Un cruce con pocas partidas pesa menos: con 300 cuenta el 33 %, con 600 la mitad y con 1.800 el 75 %. Así cada cruce se acerca a cero, nunca crece.',
    'Los cruces se suman uno a uno. Por eso, con varios rivales, la suma puede ser mayor que lo que gana de más por partida, que es una media. En «Ver partidas por héroe» está la cuenta entera, con los mismos números que ves.',
    'Por eso los puntos no coinciden con su porcentaje contra este equipo. El porcentaje también baja o sube según lo fuertes que son los rivales, y eso es igual para todos los héroes que puedas elegir.',
    'Sirven para comparar héroes entre sí. No son la probabilidad de ganar la partida.',
  ],
  edge: {
    clear: 'Claro', noClear: 'Ninguno claro todavía', maybe: 'Sin confirmar', maybeNote: 'La diferencia cabe dentro del margen: puede ser casualidad. Úsalo como pista.', margin: (p: string) => `±${p}`,
    legend: 'El número grande son los puntos de victoria de más o de menos. El ± es cuánto puede moverse por azar. Si el ± es igual o más grande que el número, no está confirmado: un empate, como +2,4 ±2,4, tampoco.',
    luck: 'De cada 20 cruces sin diferencia real, 1 puede salir «Claro» por pura casualidad.',
    all: (n: number) => `Ver los ${n} rivales medidos`, allTitle: 'Todos los rivales medidos', allNote: 'De lo que más le cuesta a lo que mejor le va.',
    more: 'Más contra cada rival', moreNote: 'Esto cuenta la partida entera. Para la línea y para los objetos hay otras dos pestañas.', lane: 'Su línea contra cada rival', change: 'Qué cambia según el rival',
  },
  /** What the install button really does, said before it does it. */
  put: {
    title: 'Instalar LastHit', short: 'Instalar', hint: 'Un icono para abrir LastHit. Gratis y sin tienda.', whatTitle: 'Qué se instala',
    what: ['Un icono de LastHit que abre esta misma web en su propia ventana.', 'Es gratis. No pasa por ninguna tienda y no descarga ningún programa.', 'La guía se abre también sin conexión, con los últimos datos que viste.'], go: 'Instalar ahora',
    offPhone: 'Para quitarlo, mantén pulsado el icono y elige quitarlo o desinstalarlo.', offComputer: 'Para quitarlo, ábrelo y elige Desinstalar en su menú de tres puntos.',
  },
};
export type Strings = typeof es;
const en: Strings = {
  homeTitle: 'LastHit, a Dota 2 guide with real data',
  last: (m) => `Newest match: ${m}`, clock: 'your clock',
  made: (m, h) => `Numbers made: ${m}, ${h} after that newest match. A match takes some hours to get in because they are read in batches.`, hours: (h) => (h < 1 ? 'less than an hour' : h === 1 ? '1 hour' : `${h} hours`),
  cuts: 'Why the total changes', cutsList: 'The latest times they were made again', cutsRow: (n, pro) => `${n} of 7k+ and ${pro} pro`, now: 'the one you see now',
  whole: 'read whole', withResult: 'with a result',
  tal: (l, n, of) => `Level ${l}: in ${n} of ${of} games they took one of these two.`, talRest: 'The percentages of each level come only from those. In the others the game ended before, or nobody took it.',
  talFew: (l, n, of, min) => `Level ${l}: NO DATA, ${n === 0 ? 'in none' : `only in ${n}`} of ${of} games they got to choose here. We need ${min} to say which one does better, so there are no percentages.`,
  sum: { base: 'overall', rest: 'with the ones you put in', total: (p) => `= ${p} points`, wins: (p, n) => `wins ${p} in ${n} games`, none: 'NO DATA: adds nothing', steps: (usual, d, k, p) => `Normal was ${usual}: ${d}. For its games it counts ${k}%: ${d} × ${k}% = ${p}` },
  sumShort: 'Points: what it wins overall plus what it adds or loses with the ones you put in.',
  sumHow: [
    'The points are a sum. First, what that hero wins overall above 50%: if it wins 55.8%, that is +5.8. Then, what it wins above or below that in each pairing with the heroes you put in.',
    '"Above or below" is against what is normal: if against that enemy the normal was to win 54% and it wins 53%, that pairing is 1 point below. A pairing with few games counts less: with 300 it counts 33%, with 600 half and with 1,800 75%. So each pairing moves towards zero and never grows.',
    'The pairings are added one by one. That is why, with several enemies, the sum can be bigger than what it wins above normal per game, which is an average. "See games per hero" has the whole sum, with the same numbers you see.',
    'That is why the points are not its win rate against this team. That rate also goes down or up with how strong the enemies are, and that is the same for every hero you could pick.',
    'They are for comparing heroes with each other. They are not the chance of winning the match.',
  ],
  edge: {
    clear: 'Clear', noClear: 'None is clear yet', maybe: 'Not confirmed', maybeNote: 'The difference fits inside the margin: it can be luck. Take it as a hint.', margin: (p) => `±${p}`,
    legend: 'The big number is the win points above or below what is normal. The ± is how far luck can move it. If the ± is the same as the number or bigger, it is not confirmed: a tie, like +2.4 ±2.4, isn\'t either.',
    luck: 'Of every 20 matchups with no real difference, 1 can come out "Clear" by pure luck.',
    all: (n) => `See the ${n} measured enemies`, allTitle: 'Every measured enemy', allNote: 'From the hardest to the best one.',
    more: 'More against each enemy', moreNote: 'This counts the whole match. For the lane and for the items there are two other tabs.', lane: 'Its lane against each enemy', change: 'What changes with the enemy',
  },
  put: {
    title: 'Install LastHit', short: 'Install', hint: 'An icon to open LastHit. Free, no store.', whatTitle: 'What gets installed',
    what: ['A LastHit icon that opens this same website in its own window.', 'It is free. It goes through no store and downloads no program.', 'The guide also opens offline, with the last data you saw.'], go: 'Install now',
    offPhone: 'To remove it, hold the icon and choose remove or uninstall.', offComputer: 'To remove it, open it and choose Uninstall in its three-dot menu.',
  },
};
export const counts = { es, en };
