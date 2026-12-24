/** Where every number comes from, in one place: until when we counted, which games a tab uses, how the points of a pick add up and how sure a matchup is. */
const es = {
  /** The first page's title, for who listens to it. */ homeTitle: 'LastHit, guía de Dota 2 con datos reales',
  /** The same sentence on the first page, on every block that counts all the games and on the data page. */
  cut: (m: string) => `Corte: ${m}`, clock: 'hora de tu reloj',
  cuts: 'Por qué cambia el total', cutsWhy: (days: number) => `Los números se rehacen cada día. Entran las partidas nuevas y salen las de hace más de ${days} días, así que el total sube y baja. Mientras el corte sea el mismo, el total es el mismo en toda la web.`, cutsList: 'Los últimos cortes', cutsRow: (n: string, pro: string) => `${n} de 7k+ y ${pro} profesionales`, now: 'el que ves ahora',
  /** Two different counts of the same hero side by side: what each one is. */
  whole: 'leídas enteras', withResult: 'con resultado',
  bases: (r: string, a: string) => `Son sus partidas leídas enteras en este rol: traen habilidades, talentos y compras. Victorias, elección y rivales salen de más, ${a} en todas sus posiciones: de esas sabemos quién jugó y quién ganó, pero no siempre de qué. Las ${r} están dentro de las ${a}.`,
  basesVs: (r: string, a: string) => `Son todas sus partidas con resultado (${a}). Para un cruce basta con saber quién jugó y quién ganó. Las ${r} leídas enteras son parte de ellas. Aquí el rol no cambia nada: cuentan todas sus posiciones.`,
  tal: (l: number, n: string, of: string) => `Nivel ${l}: en ${n} de ${of} partidas eligieron uno de estos dos.`, talRest: 'Los porcentajes de cada nivel salen solo de esas. En las demás, la partida acabó antes o no lo cogieron.',
  talFew: (l: number, n: number, of: string, min: number) => `Nivel ${l}: ${n === 0 ? 'en ninguna' : n === 1 ? 'solo en 1' : `solo en ${n}`} de ${of} partidas llegaron a elegir aquí. Hacen falta ${min} para decir cuál va mejor, por eso no hay porcentajes.`,
  /** The sum behind the points of a pick. */
  sum: { base: 'en general', rest: 'con los que pusiste', total: (p: string) => `= ${p} puntos`, wins: (p: string, n: string) => `gana el ${p} en ${n} partidas`, none: 'sin datos: no suma ni resta', few: 'pocas partidas, pesa menos' },
  /** Between the picks with enough games and the ones with few: why a lower number can be above a higher one. */ below: 'Con muestra pequeña. Van debajo aunque sumen más puntos, porque pueden cambiar mucho.',
  fewAfter: (n: number) => (n === 1 ? 'El primero tiene muestra de sobra. Los demás tienen pocas partidas y van después aunque sumen más.' : `Los ${n} primeros tienen muestra de sobra. Los demás tienen pocas partidas y van después aunque sumen más.`),
  sumShort: 'Puntos: lo que gana en general más lo que suma o resta con los que pusiste.',
  sumHow: [
    'Los puntos son una suma. Primero, lo que ese héroe gana en general por encima del 50 %: si gana el 55,8 %, son +5,8. Después, lo que gana de más o de menos en cada cruce con los héroes que pusiste.',
    '«De más o de menos» es frente a lo normal: si contra ese rival lo normal era ganar el 54 % y gana el 53 %, ese cruce va 1 punto por debajo. Un cruce con pocas partidas pesa menos: con 600 cuenta la mitad.',
    'Por eso los puntos no coinciden con su porcentaje contra este equipo. El porcentaje también baja o sube según lo fuertes que son los rivales, y eso es igual para todos los héroes que puedas elegir.',
    'Sirven para comparar héroes entre sí. No son la probabilidad de ganar la partida.',
  ],
  edge: {
    clear: 'Claro', noClear: 'Ninguno claro todavía', maybe: 'Sin confirmar', maybeNote: 'La diferencia cabe dentro del margen: puede ser casualidad. Úsalo como pista.', margin: (p: string) => `±${p}`,
    legend: 'El número grande son los puntos de victoria de más o de menos. El ± es cuánto puede moverse por azar. Si el ± es más grande que el número, no está confirmado.',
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
  cut: (m) => `Cut: ${m}`, clock: 'your clock',
  cuts: 'Why the total changes', cutsWhy: (days) => `The numbers are made again every day. New games come in and the ones older than ${days} days go out, so the total goes up and down. While the cut is the same, the total is the same on the whole site.`, cutsList: 'The latest cuts', cutsRow: (n, pro) => `${n} of 7k+ and ${pro} pro`, now: 'the one you see now',
  whole: 'read whole', withResult: 'with a result',
  bases: (r, a) => `These are its games read whole in this role: they bring skills, talents and purchases. Win rate, pick rate and counters come from more, ${a} in all its positions: for those we know who played and who won, but not always as what. The ${r} are part of the ${a}.`,
  basesVs: (r, a) => `These are all its games with a result (${a}). For a matchup it is enough to know who played and who won. The ${r} read whole are part of them. The role changes nothing here: every position counts.`,
  tal: (l, n, of) => `Level ${l}: in ${n} of ${of} games they took one of these two.`, talRest: 'The percentages of each level come only from those. In the others the game ended before, or nobody took it.',
  talFew: (l, n, of, min) => `Level ${l}: ${n === 0 ? 'in none' : `only in ${n}`} of ${of} games they got to choose here. We need ${min} to say which one does better, so there are no percentages.`,
  sum: { base: 'overall', rest: 'with the ones you put in', total: (p) => `= ${p} points`, wins: (p, n) => `wins ${p} in ${n} games`, none: 'no data: adds nothing', few: 'few games, counts less' },
  below: 'Small samples. They go below even with more points, because they can change a lot.',
  fewAfter: (n) => (n === 1 ? 'The first one has plenty of games. The rest have few and come after even with more points.' : `The first ${n} have plenty of games. The rest have few and come after even with more points.`),
  sumShort: 'Points: what it wins overall plus what it adds or loses with the ones you put in.',
  sumHow: [
    'The points are a sum. First, what that hero wins overall above 50%: if it wins 55.8%, that is +5.8. Then, what it wins above or below that in each pairing with the heroes you put in.',
    '"Above or below" is against what is normal: if against that enemy the normal was to win 54% and it wins 53%, that pairing is 1 point below. A pairing with few games counts less: with 600 it counts half.',
    'That is why the points are not its win rate against this team. That rate also goes down or up with how strong the enemies are, and that is the same for every hero you could pick.',
    'They are for comparing heroes with each other. They are not the chance of winning the match.',
  ],
  edge: {
    clear: 'Clear', noClear: 'None is clear yet', maybe: 'Not confirmed', maybeNote: 'The difference fits inside the margin: it can be luck. Take it as a hint.', margin: (p) => `±${p}`,
    legend: 'The big number is the win points above or below what is normal. The ± is how far luck can move it. If the ± is bigger than the number, it is not confirmed.',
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
