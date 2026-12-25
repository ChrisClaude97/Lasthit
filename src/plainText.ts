/** What each number counts, said beside it: the position behind a win rate, how the percentage against a team comes out, and how one count of games fits inside another. */
const es = {
  pick: {
    bestTitle: 'Mejores opciones, en todas sus posiciones', worstTitle: 'Mejor evitar, en todas sus posiciones',
    bestNote: 'Los números de estas tarjetas cuentan a cada héroe en todas sus posiciones.',
    bestRole: (p: string, min: number) => `Tu rol decide quién sale: solo héroes que se juegan de ${p}. Los números contra este draft cuentan todas sus posiciones, así que son los mismos si cambias de rol: separados por rol, casi ningún cruce llega a ${min} partidas. Lo que gana cada uno de ${p} va en su tarjeta.`,
    strong: (p: string) => (p ? `Los que más ganan de ${p}` : 'Los que más ganan, en todas sus posiciones'), strongRole: (p: string, min: string) => `Solo cuentan sus partidas de ${p}, contra cualquier rival. Si cambias de rol, cambian los héroes y los números. Arriba van los que tienen ${min} partidas o más en ese rol.`, strongAll: 'Contra cualquier rival. Si eliges arriba tu posición, salen los que más ganan en ella, con sus partidas de esa posición.',
    everywhere: (w: string, n: string) => `En todas sus posiciones: ${w} (${n})`, wins: (p: string) => `Gana el ${p} contra este equipo, en todas sus posiciones`,
    each: (n: string) => ` (${n} por rival)`, thin: (n: string, one: boolean, min: string) => `Muestra pequeña: ${n} partidas ${one ? 'contra ese héroe' : 'de media por cada héroe que pusiste'}. Hacen falta ${min}.`, thinRate: (min: string) => `Muestra pequeña: menos de ${min}`, noRate: (n: string, p: string, min: number) => `${n} ${n === '1' ? 'partida' : 'partidas'} de ${p}. Hacen falta ${min}.`, which: (p: string) => `Solo de ${p}.`,
    thinHow: (min: string, k: number, all: string) => `Muestra pequeña: menos de ${min} partidas de media por cada héroe que pusiste.${k > 1 ? ` Con los ${k} que pusiste son ${all} entre todos.` : ''} Van debajo de los que tienen más.`,
    /** The percentage against these enemies, as the sum it is. */
    how: 'De dónde sale:', base: 'en general', weak: (n: number): string => (n === 1 ? 'porque este rival gana menos de lo normal' : 'porque estos rivales ganan menos de lo normal'), strongFoes: (n: number): string => (n === 1 ? 'porque este rival gana más de lo normal' : 'porque estos rivales ganan más de lo normal'), /** The points add one matchup after another. */ cross: (n: number): string => (n > 1 ? 'por los cruces, sumados' : 'por el cruce'), /** The percentage is of all those games together, so it has the average. */ mean: (n: number): string => (n > 1 ? 'de media por partida en los cruces' : 'por el cruce'), allies: 'con tus aliados',
    free: (p: string) => (p.startsWith('+') ? `El ${p} ayuda igual a cualquier héroe: no da puntos.` : `El ${p} le pesa igual a cualquier héroe: no quita puntos.`), one: (raw: string, k: number, p: string) => ` En los puntos, el ${raw} del cruce cuenta el ${k} % por su número de partidas: ${p}.`,
    apiece: (raw: string, l: string[], p: string) => ` El ${raw} es la media de todas esas partidas juntas. Los puntos no usan la media: van rival por rival y se suman, ${l.slice(0, -1).join(', ')} y ${l[l.length - 1]} = ${p}.`,
  },
  /** One count of games inside another. */
  count: {
    line: (all: string, read: string, list: string, n: string, p: string) => `De sus ${all} partidas de 7k+ con resultado, ${read} están leídas enteras: ${list}. Esta guía cuenta las ${n} de ${p}, porque solo en una partida leída entera se ven la posición, las compras y las habilidades.`,
    versus: (all: string, read: string, list: string) => `Esta página cuenta sus ${all} partidas de 7k+ con resultado, en todas sus posiciones: para un cruce basta con saber quién jugó y quién ganó. Por eso aquí el rol no cambia nada. De esas ${all}, ${read} están leídas enteras: ${list}.`,
    unseen: (n: string) => `sin posición clara ${n}`, others: 'Otras posiciones', othersWhy: (l: string) => `${l}. Son muy pocas para una guía propia.`,
  },
  small: 'Muestra pequeña', big: 'Primer objeto grande', bigNote: (k: string, n: string, core: boolean) => `Es su primer objeto grande en ${k} de ${n} partidas de este rol.${core ? ' Es el mismo dato que sale en los objetivos.' : ''}`,
  picked: (n: string) => `Elección: en cuántas de las ${n} partidas de 7k+ alguien jugó con ese héroe. Las dos cuentan todas sus posiciones.`, pickedShort: 'Elección: en cuántas partidas de 7k+ alguien lo jugó.',
  jump: { note: (p: string) => `Aquí están ${p ? `los objetivos de ${p}` : 'sus objetivos'}, qué mejoran el Fragmento y el Cetro de Aghanim, los objetos neutrales que más fabrica, los talentos, lo que cambia según el rival, el plan por minuto y con qué empieza.`, aims: 'Objetivos', aghs: 'Aghanim', neutral: 'Neutrales', talents: 'Talentos', situ: 'Según el rival', plan: 'Plan por minuto', base: 'Con qué empieza' },
  /** What a button is called for whoever hears the page instead of seeing it: whole, and short. */
  name: { hero: (h: string, p: string, w: string, n: string, plays = '') => `${h}${p ? ` de ${p}` : ''}${plays ? `, ${plays}` : ''}${w ? `, gana el ${w}` : ''}, ${n} ${n === '1' ? 'partida' : 'partidas'}`, pick: (h: string, w: string, n: string, plays = '') => `${h}${plays ? `, ${plays}` : ''}, elección ${w}, ${n} partidas`, points: (h: string, p: string, m = '') => `${h}, ${p} puntos${m ? `, margen ±${m}` : ''}`, spot: (i: number, p: string) => `Zona ${i}: ${p}`, learn: (x: string) => `Aprende: ${x}`, changes: (h: string, n: number) => `${h}: ${n === 1 ? '1 cambio' : `${n} cambios`}` },
  /** The buttons of the example guide. */
  ex: { note: 'Es un ejemplo: aquí los botones solo enseñan cómo funcionan. Nada se guarda ni se cuenta.', off: '(ejemplo)', reported: 'En una guía real, tu reporte llega a una persona que decide. Como esto es un ejemplo, no se envía.', needs: 'En una guía real, estos dos botones piden una cuenta gratis antes de contar.' },
};
export type Strings = typeof es;
const en: Strings = {
  pick: {
    bestTitle: 'Best options, in all their positions', worstTitle: 'Better avoided, in all their positions',
    bestNote: 'The numbers on these cards count each hero in all its positions.',
    bestRole: (p, min) => `Your role decides who shows up: only heroes played as ${p}. The numbers against this draft count all their positions, so they stay the same if you change role: split by role, almost no matchup reaches ${min} games. What each one wins as ${p} is on its card.`,
    strong: (p) => (p ? `The ones that win most as ${p}` : 'The ones that win most, in all their positions'), strongRole: (p, min) => `Only their games as ${p} count, against any enemy. Change the role and the heroes and numbers change. The ones with ${min} games or more in that role go first.`, strongAll: 'Against any enemy. Choose your position above and you get the ones that win most in it, with their games in that position.',
    everywhere: (w, n) => `In all its positions: ${w} (${n})`, wins: (p) => `Wins ${p} against this team, in all its positions`,
    each: (n) => ` (${n} per enemy)`, thin: (n, one, min) => `Small sample: ${n} games ${one ? 'with that hero' : 'on average for each hero you put in'}. It takes ${min}.`, thinRate: (min) => `Small sample: under ${min}`, noRate: (n, p, min) => `${n} ${n === '1' ? 'game' : 'games'} as ${p}. It takes ${min}.`, which: (p) => `Only as ${p}.`,
    thinHow: (min, k, all) => `Small sample: fewer than ${min} games on average for each hero you put in.${k > 1 ? ` With the ${k} you put in, that is ${all} in total.` : ''} They go below the ones with more.`,
    how: 'Where it comes from:', base: 'overall', weak: (n) => (n === 1 ? 'because this enemy wins less than normal' : 'because these enemies win less than normal'), strongFoes: (n) => (n === 1 ? 'because this enemy wins more than normal' : 'because these enemies win more than normal'), cross: (n) => (n > 1 ? 'from the matchups, added up' : 'from the matchup'), mean: (n) => (n > 1 ? 'on average per game in the matchups' : 'from the matchup'), allies: 'with your allies',
    free: (p) => (p.startsWith('+') ? `The ${p} helps any hero just the same: it gives no points.` : `The ${p} weighs on any hero just the same: it takes no points away.`), one: (raw, k, p) => ` In the points, the ${raw} of the matchup counts ${k}% for its number of games: ${p}.`,
    apiece: (raw, l, p) => ` The ${raw} is the average of all those games together. The points don't use the average: they go enemy by enemy and are added up, ${l.slice(0, -1).join(', ')} and ${l[l.length - 1]} = ${p}.`,
  },
  count: {
    line: (all, read, list, n, p) => `Of its ${all} 7k+ games with a result, ${read} are read whole: ${list}. This guide counts the ${n} as ${p}, because only a game read whole shows the position, the purchases and the skills.`,
    versus: (all, read, list) => `This page counts its ${all} 7k+ games with a result, in all its positions: for a matchup it is enough to know who played and who won. That is why the role changes nothing here. Of those ${all}, ${read} are read whole: ${list}.`,
    unseen: (n) => `no clear position ${n}`, others: 'Other positions', othersWhy: (l) => `${l}. Too few for a guide of their own.`,
  },
  small: 'Small sample', big: 'First big item', bigNote: (k, n, core) => `It is its first big item in ${k} of ${n} games of this role.${core ? ' It is the same number the goals show.' : ''}`,
  picked: (n) => `Pick rate: in how many of the ${n} 7k+ games somebody played that hero. Both count all their positions.`, pickedShort: 'Pick rate: in how many 7k+ games somebody played it.',
  jump: { note: (p) => `Here are ${p ? `the goals as ${p}` : 'its goals'}, what Aghanim's Shard and Scepter upgrade, the neutral items it crafts most, the talents, what changes with the enemy, the plan by minute and what it starts with.`, aims: 'Goals', aghs: "Aghanim's", neutral: 'Neutral items', talents: 'Talents', situ: 'By opponent', plan: 'Plan by minute', base: 'What it starts with' },
  name: { hero: (h, p, w, n, plays = '') => `${h}${p ? ` as ${p}` : ''}${plays ? `, ${plays}` : ''}${w ? `, wins ${w}` : ''}, ${n} ${n === '1' ? 'game' : 'games'}`, pick: (h, w, n, plays = '') => `${h}${plays ? `, ${plays}` : ''}, pick rate ${w}, ${n} games`, points: (h, p, m = '') => `${h}, ${p} points${m ? `, margin ±${m}` : ''}`, spot: (i, p) => `Spot ${i}: ${p}`, learn: (x) => `Learn: ${x}`, changes: (h, n) => `${h}: ${n === 1 ? '1 change' : `${n} changes`}` },
  ex: { note: 'It is an example: here the buttons only show how they work. Nothing is saved or counted.', off: '(example)', reported: 'On a real guide your report reaches a person who decides. This is an example, so it is not sent.', needs: 'On a real guide, these two buttons ask for a free account before they count.' },
};
export const plain = { es, en };
