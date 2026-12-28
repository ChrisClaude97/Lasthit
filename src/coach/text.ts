/** Texts of what to do now and of the next purchases, on the panel. */
export const es = {
  now: 'Ahora', before: 'Antes de empezar', of: (h: string, pos: string) => `${h}, ${pos}`, stages: ['Etapa de líneas', 'Media partida', 'Final de la partida'] as [string, string, string],
  who: (n: string, h: string, pos: string, src: string) => `De ${n} ${src} con ${h} en ${pos}. No sabemos tu oro ni tu nivel: es lo normal, no lo que tú llevas.`,
  noMe: 'Elige tu héroe y aquí sale qué hacer en cada minuto.', pick: 'Elegir mi héroe', few: (h: string, pos: string, n: string, min: number) => `SIN DATO de ${h} en ${pos}: ${n} partidas y hacen falta ${min}. Aquí solo salen las cosas del mapa y lo que marcas.`,
  quiet: 'Nada urgente ahora. Sigue con tu farmeo o tu línea.', buys: 'Ver mis compras',
  next: 'Próximas compras', nextNote: 'En el orden en que se compran, con lo que estos rivales cambian ya dentro. No sabemos cuánto oro tienes.', nextPlain: 'En el orden en que se compran. Pon los rivales en Selección y la lista cambia contra ellos.',
  at: (m: string) => `Lo normal: ${m}`, after: (m: string) => `La mitad de quien lo compra lo tiene al ${m}`, past: 'La lista normal de este rol ya terminó en este minuto.', gold: (n: string) => `${n} de oro`, made: 'Se arma con', recipe: (n: string) => `Receta (${n})`, whole: 'No tiene componentes.', have: 'Ya lo tengo', got: 'Ya tienes', drop: (x: string) => `Quitar ${x} de lo que tienes`,
  tap: 'Toca "Ya lo tengo" al comprar cada uno y la lista avanza sola.', read: 'LastHit para Windows lee tus 6 casillas en la pantalla y avanza la lista solo. También puedes tocar.', done: 'Ya tienes todo lo que este rol suele comprar a estas alturas.', none: (n: string, min: number) => `Hay ${n} partidas en este rol y hacen falta ${min}.`,
  start: 'Para salir', startNote: (n: string) => `Todo junto cuesta ${n} de oro.`, vs: 'Contra estos rivales', vsNote: 'Fuera de la lista normal. Si uno te está ganando la partida, va antes.', noVs: 'Ningún objeto más cambia claramente contra estos rivales.',
  neutral: 'Neutral de ahora', neutralNext: (n: number, m: string) => `El nivel ${n} se abre en el ${m}.`, neutralSoon: 'SIN DATO de qué neutral eligen en este nivel.',
};
export const en: typeof es = {
  now: 'Now', before: 'Before it starts', of: (h, pos) => `${h}, ${pos}`, stages: ['Lane stage', 'Mid game', 'Late game'],
  who: (n, h, pos, src) => `From ${n} ${src} with ${h} as ${pos}. We don't know your gold or your level: this is what is normal, not what you have.`,
  noMe: 'Choose your hero and what to do at each minute shows here.', pick: 'Choose my hero', few: (h, pos, n, min) => `NO DATA for ${h} as ${pos}: ${n} games and it takes ${min}. Only the things of the map and what you mark show here.`,
  quiet: 'Nothing urgent now. Keep farming or keep your lane.', buys: 'See my purchases',
  next: 'Next purchases', nextNote: "In the order they are bought, with what these enemies change already inside. We don't know how much gold you have.", nextPlain: 'In the order they are bought. Add the enemies in Draft and the list changes against them.',
  at: (m) => `Usual: ${m}`, after: (m) => `Half of who buys it has it by ${m}`, past: 'The usual list of this role is already over at this minute.', gold: (n) => `${n} gold`, made: 'Made with', recipe: (n) => `Recipe (${n})`, whole: 'Bought in one go.', have: 'I have it', got: 'You have', drop: (x) => `Take ${x} out of what you have`,
  tap: 'Tap "I have it" when you buy each one and the list moves on.', read: 'LastHit for Windows reads your 6 slots on the screen and moves the list on by itself. You can tap too.', done: 'You already have everything this role usually buys by now.', none: (n, min) => `There are ${n} games in this role and it takes ${min}.`,
  start: 'To start', startNote: (n) => `All together it costs ${n} gold.`, vs: 'Against these enemies', vsNote: 'Outside the usual list. If one of them is winning the game against you, it goes first.', noVs: 'No other item clearly changes against these enemies.',
  neutral: 'Neutral item for now', neutralNext: (n, m) => `Tier ${n} opens at ${m}.`, neutralSoon: 'NO DATA on which neutral they choose in this tier.',
};
export const coachText = { es, en };
