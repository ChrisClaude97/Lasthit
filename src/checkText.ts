/** Ninth look at the site (December 25, 2026): nothing is called more than its games prove, live and not live are told apart, and what this device keeps has a way out. */
const es = {
  /** The first line of the page: these numbers are not live. */ data: (p: string) => `Datos del Parche ${p}, no en vivo.`,
  /** Under the card of the panel. */ panel: (last: string) => `El panel sigue tu partida al momento. Los números de la guía no van en vivo. ${last}.`,
  cuts: (zone: string) => `hora ${zone}`,
  compare: {
    replace: (h: string) => `¿Quién va en lugar de ${h}?`, add: (h: string) => `¿Con quién comparas a ${h}?`, find: 'Busca un héroe', close: 'Cerrar',
    gray: (h: string, one: boolean) => `${h} ${one ? 'sale' : 'salen'} en gris porque ya ${one ? 'está' : 'están'} en esta comparación.`,
    min: (some: number, best: number) => `Un porcentaje sale desde ${some} partidas. Para llamar a un tramo el mejor pedimos ${best}, las mismas que en el cara a cara.`,
    few: (h: string, m: string, p: string, n: string, min: number) => `${h} gana más en ${m} min (${p}), pero son ${n} partidas. Pedimos ${min} para llamarlo su mejor tramo.`,
  },
  and: 'y',
  /** On a hero already in the list, and for who listens to it. */ taken: 'ya elegido', takenSay: (h: string) => `${h}, ya elegido`,
  hero: {
    moved: (pro: boolean, h: string, from: string, n: string, all: string, to: string, m: string) => `En ${pro ? 'partidas profesionales' : '7k+'}, ${h} tiene ${n} de ${all} partidas de ${from}. Por eso pasamos a ${to}, donde tiene ${m}.`,
    back: (from: string, pro: boolean) => `Volver a ${from} en ${pro ? 'Pro' : '7k+'}`,
  },
  draft: {
    /** Over the list with enough games, when others have more points. */ higher: (l: string, one: boolean) => `${l} ${one ? 'suma' : 'suman'} más puntos, pero con muestra pequeña: ${one ? 'va' : 'van'} en la lista de abajo.`,
    more: (n: number) => `${n} más`,
    was: (n: number) => `La última vez dejaste aquí una selección con ${n} ${n === 1 ? 'héroe' : 'héroes'}`, wasWhy: 'Está guardada solo en este dispositivo. Esta empieza vacía.', back: 'Recuperarla', drop: 'Borrarla',
  },
  kept: {
    fav: (n: number) => `${n} ${n === 1 ? 'favorito' : 'favoritos'}`, roles: 'tus posiciones', seen: (n: number) => `${n} ${n === 1 ? 'guía vista' : 'guías vistas'}`, draft: (n: number) => `una selección con ${n} ${n === 1 ? 'héroe' : 'héroes'}`,
    has: (l: string) => `Recuerda ${l}. Comparar también propone esos héroes.`, reset: 'Empezar de cero', ask: (l: string) => `Se borra de este dispositivo: ${l}. Podrás deshacerlo hasta que cierres o recargues la página.`, guide: 'El borrador de tu guía se queda.', account: 'Los héroes de tu cuenta se quedan.', yes: 'Sí, borrar todo', no: 'No, dejarlo', done: 'Listo. Este dispositivo empieza de cero.',
  },
};
export type Check = typeof es;
const en: Check = {
  data: (p) => `Patch ${p} data, not live.`,
  panel: (last) => `The panel follows your match as it happens. The numbers of the guide are not live. ${last}.`,
  cuts: (zone) => `${zone} time`,
  compare: {
    replace: (h) => `Who goes in place of ${h}?`, add: (h) => `Who do you compare ${h} with?`, find: 'Search a hero', close: 'Close',
    gray: (h, one) => `${h} ${one ? 'is' : 'are'} gray because ${one ? 'it is' : 'they are'} already in this comparison.`,
    min: (some, best) => `A win rate shows from ${some} games. To call a stretch the best one we ask for ${best}, the same as head to head.`,
    few: (h, m, p, n, min) => `${h} wins most at ${m} min (${p}), but that is ${n} games. We ask for ${min} to call it its best stretch.`,
  },
  and: 'and',
  taken: 'already in', takenSay: (h) => `${h}, already in`,
  hero: {
    moved: (pro, h, from, n, all, to, m) => `In ${pro ? 'pro games' : '7k+'}, ${h} has ${n} of ${all} games as ${from}. That is why we moved to ${to}, where it has ${m}.`,
    back: (from, pro) => `Back to ${from} in ${pro ? 'Pro' : '7k+'}`,
  },
  draft: {
    higher: (l, one) => `${l} ${one ? 'has' : 'have'} more points, but with a small sample: ${one ? 'it is' : 'they are'} in the list below.`,
    more: (n) => `${n} more`,
    was: (n) => `Last time you left a draft here with ${n} ${n === 1 ? 'hero' : 'heroes'}`, wasWhy: 'It is kept only on this device. This one starts empty.', back: 'Bring it back', drop: 'Delete it',
  },
  kept: {
    fav: (n) => `${n} ${n === 1 ? 'favorite' : 'favorites'}`, roles: 'your positions', seen: (n) => `${n} ${n === 1 ? 'guide you opened' : 'guides you opened'}`, draft: (n) => `a draft with ${n} ${n === 1 ? 'hero' : 'heroes'}`,
    has: (l) => `It remembers ${l}. Compare suggests those heroes too.`, reset: 'Start from scratch', ask: (l) => `This device will forget: ${l}. You can undo it until you close or reload the page.`, guide: 'Your unpublished guide stays.', account: 'The heroes in your account stay.', yes: 'Yes, delete it all', no: 'No, keep it', done: 'Done. This device starts from scratch.',
  },
};
export const checks = { es, en };
