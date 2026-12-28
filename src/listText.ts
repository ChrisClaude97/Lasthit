/** The closed list of December 25, 2026: every rule written as it is counted, what a list leaves out and why, and what a tap is about to do. */
const es = {
  clearSearch: 'Borrar búsqueda',
  find: { scope: 'Esta búsqueda mira héroes, objetos (también los neutrales) y secciones de LastHit. Los creadores se buscan en Creadores.', noHero: 'Ningún héroe se llama así.', parts: 'Secciones', items: 'De la tienda, neutrales y los que suelta Roshan.' },
  heroes: {
    /** Under each hero of a list by position: what puts it there. */ share: (p: string, n: string, all: string, pc: string, pro: boolean) => `De ${p}: ${n} de sus ${all} partidas ${pro ? 'profesionales' : 'leídas enteras'} (${pc}).`,
    only: (p: string) => `Solo cuentan sus partidas de ${p}, contra cualquier rival. Si cambias de posición, cambian los héroes y los números.`,
    order: {
      wr: (min: string, role: boolean) => `Orden: de mayor a menor porcentaje de victorias, en dos bloques. Arriba van los que tienen ${min} partidas o más${role ? ' en esa posición' : ''}; debajo, en el mismo orden, los de muestra pequeña.`,
      groups: { big: 'Muestra grande', bigWhy: (min: string, p: string) => `${min} partidas o más${p ? ` de ${p}` : ''}.`, few: 'Muestra pequeña, cuidado', fewWhy: (min: string, p: string) => `Menos de ${min} partidas${p ? ` de ${p}` : ''}: un porcentaje alto aquí puede ser suerte. No los compares con los de arriba.` },
      pick: (p: string) => (p ? `Orden: de más a menos partidas de ${p}. No mira quién gana más.` : 'Orden: de los más elegidos a los menos elegidos. No mira quién gana más.'),
      name: () => 'Orden: por nombre, de la A a la Z. No mira quién gana más ni quién se elige más.',
    },
    left: (n: number, of: number, typed: boolean, filters: boolean) => `${typed && filters ? 'Con tu búsqueda y tus filtros' : typed ? 'Con tu búsqueda' : 'Con tus filtros'} ${n === 0 ? `no queda ninguno de esos ${of}` : `${n === 1 ? 'queda 1' : `quedan ${n}`} de esos ${of}`}.`,
    /** The heroes that never went there, so the three groups make the whole list. */ never: (l: string, one: boolean, a: number, b: number, z: number) => ` ${l} no ${one ? 'tiene' : 'tienen'} ninguna partida ahí. ${a} + ${b} + ${z} = ${a + b + z} héroes.`,
    whole: (a: number, b: number) => ` ${a} + ${b} = ${a + b} héroes.`,
  },
  items: {
    /** Over the main items: which ones enter, with the rule of this position and of the others. */
    main: (p: string, mine: string, support: boolean, other: string, gold: string, late: string) => `Los que compra al menos el ${mine} de las partidas de ${p}: todos los que llegan entre el minuto 12 y el ${late} y, de antes, los que cuestan ${gold} de oro o más. Los que llegan más tarde están en «Late game». ${support ? `En los otros tres roles pedimos el ${other}: los soportes compran menos y eligen más, y con ese mínimo se quedarían casi sin lista.` : `En los soportes basta el ${other}, porque compran menos y eligen más.`} Los de menos partidas están en «Opciones situacionales».`,
    early: 'Entran los que compra al menos el 20 % antes del minuto 12. Los que ya llevan al salir están en «Inicio», y la visión, en «Para el equipo».',
    /** The late game: which items enter, why there are none, and the ones with too few purchases. */
    late: (min: string, gold: string, n: number, share: string) => `Lo que se compra tarde: objetos de ${gold} de oro o más con su minuto típico (la mediana) en el ${min} o más tarde. Entran los que tienen al menos ${n} compras y salen en el ${share} de las partidas o más.`,
    noLate: (min: string, n: number) => `Ningún objeto comprado en el minuto ${min} o más tarde llega a ${n} compras aquí.`,
    thin: (min: string, n: number, l: string) => `SIN DATO por muestra corta. También se compran en el minuto ${min} o más tarde, pero no llegan a ${n} compras: ${l}.`,
    skipped: (l: string) => `Fuera de esta lista: ${l}.`, spent: 'se gasta', piece: 'acaba dentro de otro objeto',
    /** Under the first big item, when the plan shows it at another minute. */
    two: (a: string, n: string, b: string) => `Aquí sale el min ${a}, la mediana de las ${n} partidas en que fue el primero. En «Plan por minuto» sale el min ${b}, porque cuenta todas sus compras, también cuando llegó después de otro objeto grande.`,
  },
  rivals: {
    names: (l: string) => `Los que faltan y sus partidas: ${l}.`, top: (h: string, n: string, ally: boolean) => `${ally ? 'El aliado' : 'El rival'} más cerca de llegar es ${h}, con ${n}.`,
    none: 'SIN DATO: todavía no se puede decir qué rival le va bien o mal', noneAl: 'SIN DATO: todavía no se puede decir con quién le va mejor', noneWhy: (min: number) => `Nadie llega a las ${min} partidas que pedimos. Con menos, la diferencia puede ser azar.`,
    title: 'Los rivales con más partidas', titleAl: 'Los aliados con más partidas', note: (h: string, min: number) => `Lo que hay hasta hoy de ${h} contra o con cada uno, de más a menos partidas. No dice quién le va bien o mal: para eso pedimos ${min}.`,
    row: (w: string, n: string, p: string) => `Ganó ${w} de ${n} (${p})`, left: (n: string) => (n === '1' ? 'Falta 1' : `Faltan ${n}`),
  },
  lane: { known: (h: string, p: string, min: number, k: number, all: number, seen: string, n: string, rest: string) => `Pedimos ${min} líneas contra un mismo rival. ${k ? `${k === 1 ? 'Llega 1' : `Llegan ${k}`} de ${all}, y ${k === 1 ? 'suma' : 'entre todos suman'} ${seen} de las ${n} líneas leídas de ${h} en ${p}.` : `Ninguno de los ${all} llega: las ${n} líneas leídas de ${h} en ${p} están repartidas entre muchos.`}${k && rest !== '0' ? ` Las otras ${rest} fueron contra rivales con menos de ${min}, y esos no salen abajo.` : ''}` },
  hero: {
    noGuide: (l: string, pro: boolean) => `Sin guía propia, por pocas partidas${pro ? ' profesionales' : ''}: ${l}. Un rol tiene guía desde el 10 % de las partidas del héroe, o desde el 5 % si son 30 o más.`,
    universal: (h: string, tal: string) => `«${tal}» es un talento real de Valve. ${h} es Universal, y según Valve cada punto de fuerza, agilidad o inteligencia le suma 0,45 de daño de ataque.`,
    trendPro: 'Esta parte es de partidas de 7k+, también aquí en Pro: los profesionales juegan muy pocas por día para ver una tendencia.',
    unseen: (n: number) => `${n === 1 ? 'Falta 1 partida: OpenDota no dice' : `Faltan ${n} partidas: OpenDota no dice`} en qué posición lo jugaron, y por eso no ${n === 1 ? 'entra' : 'entran'} en la cuenta.`,
  },
};
export type ListText = typeof es;
const en: ListText = {
  clearSearch: 'Clear search',
  find: { scope: 'This search looks at heroes, items (neutral ones too) and sections of LastHit. Creators are searched in Creators.', noHero: 'No hero has that name.', parts: 'Sections', items: 'From the shop, neutral ones and what Roshan drops.' },
  heroes: {
    share: (p, n, all, pc, pro) => `As ${p}: ${n} of its ${all} ${pro ? 'pro games' : 'games read whole'} (${pc}).`,
    only: (p) => `Only their games as ${p} count, against any enemy. Change the position and the heroes and numbers change.`,
    order: {
      wr: (min, role) => `Order: highest win rate first, in two blocks. The ones with ${min} games or more${role ? ' in that position' : ''} go on top; below, in the same order, the ones with a small sample.`,
      groups: { big: 'Large sample', bigWhy: (min, p) => `${min} games or more${p ? ` as ${p}` : ''}.`, few: 'Small sample, careful', fewWhy: (min, p) => `Fewer than ${min} games${p ? ` as ${p}` : ''}: a high rate here can be luck. Do not compare them with the ones above.` },
      pick: (p) => (p ? `Order: most games as ${p} first. It doesn't look at who wins more.` : "Order: most picked first. It doesn't look at who wins more."),
      name: () => "Order: by name, from A to Z. It doesn't look at who wins more or who is picked more.",
    },
    left: (n, of, typed, filters) => `${typed && filters ? 'With your search and your filters' : typed ? 'With your search' : 'With your filters'}, ${n === 0 ? `none of those ${of} is left` : `${n === 1 ? '1 is' : `${n} are`} left of those ${of}`}.`,
    never: (l, one, a, b, z) => ` ${l} ${one ? 'has' : 'have'} no game there. ${a} + ${b} + ${z} = ${a + b + z} heroes.`,
    whole: (a, b) => ` ${a} + ${b} = ${a + b} heroes.`,
  },
  items: {
    main: (p, mine, support, other, gold, late) => `The ones bought in at least ${mine} of the games as ${p}: every one that comes between minute 12 and ${late} and, from before, the ones that cost ${gold} gold or more. The ones that come later are in "Late game". ${support ? `In the other three roles we ask for ${other}: supports buy less and choose more, and with that minimum they would hardly have a list.` : `For supports ${other} is enough, because they buy less and choose more.`} The ones with fewer games are in "Situational options".`,
    early: 'The ones at least 20% buy before minute 12. What they already carry out of base is in "Start", and vision is in "For the team".',
    late: (min, gold, n, share) => `What is bought late: items of ${gold} gold or more with their typical minute (the median) at ${min} or later. The ones with at least ${n} purchases and in ${share} of the games or more are here.`,
    noLate: (min, n) => `No item bought at minute ${min} or later reaches ${n} purchases here.`,
    thin: (min, n, l) => `NO DATA, the sample is too small. These are bought at minute ${min} or later too, but they don't reach ${n} purchases: ${l}.`,
    skipped: (l) => `Left out of this list: ${l}.`, spent: 'it gets used up', piece: 'it ends inside another item',
    two: (a, n, b) => `Here it says min ${a}, the median of the ${n} games where it came first. "Plan by minute" says min ${b}, because it counts every time it was bought, also after another big item.`,
  },
  rivals: {
    names: (l) => `The ones missing and their games: ${l}.`, top: (h, n, ally) => `The ${ally ? 'ally' : 'enemy'} closest to it is ${h}, with ${n}.`,
    none: 'NO DATA: nobody can say yet which enemy is good or bad for it', noneAl: 'NO DATA: nobody can say yet who it does best with', noneWhy: (min) => `Nobody reaches the ${min} games we ask for. With fewer, the gap can be chance.`,
    title: 'The enemies with most games', titleAl: 'The allies with most games', note: (h, min) => `What there is so far of ${h} against or with each one, most games first. It doesn't say who is good or bad for it: that takes ${min}.`,
    row: (w, n, p) => `Won ${w} of ${n} (${p})`, left: (n) => `${n} to go`,
  },
  lane: { known: (h, p, min, k, all, seen, n, rest) => `We ask for ${min} lanes against one same enemy. ${k ? `${k} of ${all} ${k === 1 ? 'reaches' : 'reach'} it, and ${k === 1 ? 'it adds' : 'together they add'} up to ${seen} of the ${n} lanes read of ${h} as ${p}.` : `None of the ${all} reaches it: the ${n} lanes read of ${h} as ${p} are spread over many.`}${k && rest !== '0' ? ` The other ${rest} were against enemies with fewer than ${min}, and those aren't listed below.` : ''}` },
  hero: {
    noGuide: (l, pro) => `No guide of its own, too few ${pro ? 'pro ' : ''}games: ${l}. A role has a guide from 10% of the hero's games on, or from 5% when that is 30 games or more.`,
    universal: (h, tal) => `"${tal}" is a real talent from Valve. ${h} is Universal, and Valve says every point of strength, agility or intelligence adds 0.45 attack damage.`,
    trendPro: 'This part is from 7k+ games, here in Pro too: pros play too few a day to see a trend.',
    unseen: (n) => `${n === 1 ? "1 game is missing: OpenDota doesn't say" : `${n} games are missing: OpenDota doesn't say`} which position it was played in, so ${n === 1 ? "it isn't" : "they aren't"} counted here.`,
  },
};
export const lists = { es, en };
