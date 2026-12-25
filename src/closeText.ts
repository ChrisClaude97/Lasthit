/** The closed list of December 25, 2026, second half: the draft, the live panel, the map, the comparison, what there is to learn and the way in. */
const es = {
  draft: {
    /** The list to choose their own hero, with a position. */ only: (p: string, n: number) => `Solo los ${n} héroes que se juegan de ${p}.`, onlyFind: 'El buscador mira los 128, también los que no se juegan ahí.', all: 'Ver los 128', back: (p: string) => `Ver solo ${p}`,
    chosen: (p: string) => `Las sugerencias y la lista de «Mi héroe» solo traen héroes que se juegan de ${p}. Toca «Todas» para verlos todos. Para rivales y aliados salen siempre todos.`,
    /** Who has data and isn't in the lists above. */ rest: (k: number, shown: number, all: number) => `${all} ${all === 1 ? 'héroe tiene' : 'héroes tienen'} datos contra esta selección y arriba ${shown === 1 ? 'sale 1' : `salen ${shown}`}. ${k === 1 ? 'Falta 1' : `Faltan ${k}`}:`,
    lose: (l: string, n: number) => `${l}: ${n === 1 ? 'no suma puntos' : 'no suman puntos'}.`, late: (l: string, n: number, most: number) => `${l}: ${n === 1 ? 'suma, pero queda' : 'suman, pero quedan'} fuera de los ${most} primeros.`,
    top: (k: number, all: number, pos: string) => `Salen los ${k} primeros de los ${all} que ${pos ? `ganan más del 50 % de ${pos}` : 'ganan más del 50 %'}. En Héroes está la lista entera.`,
    /** A link with names that don't fit. */ cut: 'El enlace traía cosas que no entran en la selección:', lost: (l: string, one: boolean) => `${l}: ${one ? 'ningún héroe se llama así' : 'ningún héroe se llama así, y lo quitamos'}.`, twice: (l: string, one: boolean) => `${l}: ${one ? 'estaba repetido' : 'estaban repetidos'}, y un héroe solo puede salir una vez.`, over: (l: string, one: boolean) => `${l}: ${one ? 'no cabe' : 'no caben'}. Son 5 rivales, 4 aliados y tu héroe.`, badPos: (p: string) => `Posición «${p}»: no existe. Van del 1 al 5.`, ok: 'Entendido',
    ask: (n: number) => `¿Vaciar la selección? ${n === 1 ? 'Se quita el héroe que pusiste.' : `Se quitan los ${n} héroes que pusiste.`} Después puedes recuperarla.`, yes: 'Sí, vaciar', no: 'No, dejarla', just: (n: number) => `Acabas de vaciar una selección con ${n} ${n === 1 ? 'héroe' : 'héroes'}`, older: (n: number) => `Y de antes hay otra con ${n} ${n === 1 ? 'héroe' : 'héroes'}`,
    /** The margin of the points, with every part of it. */ rate: (x: string) => `Margen de ese porcentaje: ±${x} puntos`, part: (m: string, k: number, p: string) => `Su margen: ±${m} × ${k} % = ±${p}`,
    sum: (base: string, parts: string[], all: string) => `Margen de los puntos: √(${[base, ...parts].map((x) => `${x}²`).join(' + ')}) = ±${all}.`, sumWhy: (base: string) => `El ${base} es el de lo que gana en general; los otros, los de cada cruce. No se suman sin más porque el azar de uno compensa en parte el del otro.`,
    lane: (min: number, pair: number) => `Para la línea pedimos ${min} partidas leídas enteras, que son muchas menos. Para un cruce, ${pair} con resultado.`,
    /** Over the items of the plan. */ goods: (n: string, who: string) => `El % es de ${n} ${who}, y el minuto es la media de quienes lo compraron.`, goodsVs: 'Con borde de color, el % ya es una estimación contra estos rivales: al lado sale el normal. Cada comparación cuenta otras partidas, las de ese rival, y lo dice.',
    order: (n: string, all: string, left: string) => `El orden cuenta ${n} de las ${all} partidas: en ${left === '1' ? 'la otra' : `las otras ${left}`} no llegaron a nueve puntos o no se sabe cuáles subieron.`,
    tal: (p: string, k: string, n: string) => `${p} (${k} de ${n})`, talNote: 'Cada nivel cuenta solo las partidas que llegaron a él: por eso los totales bajan.',
  },
  farm: { rest: 'Otras fuentes y redondeo' },
  compare: {
    /** Before the table of the lane, so the smaller numbers don't come as a surprise. */ first: 'Cuántas partidas cuenta esta tabla',
    noLane: (n: number, all: string, who: string, pos: string, min: number) => (n === 0 ? `Ninguna de sus ${who}${pos ? ` como ${pos}` : ''} se pudo leer entera.` : `Tiene ${all} ${who}${pos ? ` como ${pos}` : ''}, y en menos de ${min} hay un rival claro en su línea al minuto 10. Pedimos ${min} así para enseñar números de línea.`),
    faceMin: (min: number) => `Pedimos ${min} partidas con los dos frente a frente en la misma línea y con el mismo rol.`,
  },
  items: {
    /** The search doesn't stay inside the chosen group. */ scope: (k: string) => `El buscador mira todos los objetos, no solo «${k}»: tienda, componentes, neutrales y lo que sueltan Roshan y el Torturador.`, scopeAll: 'El buscador mira todos: tienda, componentes, neutrales y lo que sueltan Roshan y el Torturador.',
    joined: 'No se vende así', joinedWhat: 'La tienda vende los dos por separado. Si llevas ambos, el juego los junta solo en una misma casilla.', two: 'Son estos dos',
    lasts: (l: string[]) => `Cada uso dura menos: ${l.map((x, i) => `${x} s ${i === 0 ? 'el primero' : i === l.length - 1 ? `desde el ${['', 'segundo', 'tercero', 'cuarto', 'quinto'][i]}` : `el ${['', 'segundo', 'tercero', 'cuarto', 'quinto'][i]}`}`).join(', ')}. Comprar otra no lo reinicia.`,
    more: 'Más detalles de Valve', open: 'Toca un objeto para ver su ficha.', who: 'Quién lo elige más', whoNote: (min: number) => `Entre los héroes que lo tienen en sus cinco primeros de ese nivel, con ${min} partidas de 7k+ o más en esa posición.`, whoRow: (p: string, k: string, n: string) => `${p} (${k} de ${n})`, whoNone: (min: number) => `Ningún héroe lo tiene entre sus cinco primeros con ${min} partidas o más.`,
  },
  ahead: (d: string) => `La fecha de arriba, ${d}, es la de las leídas enteras. Aquí basta con saber quién ganó, y eso se sabe antes: por eso llega más cerca de hoy.`,
  news: {
    moves: 'Las partidas de 7k+ son las de los últimos 30 días: entran nuevas y salen viejas, así que el total sube y baja.',
    high: (a: string, b: string) => `Aquí cambió lo que contamos, no se perdió nada: antes eran ${a} partidas de todos los rangos y desde este día solo cuentan las de 7k+. Por eso pasa a ${b}.`,
  },
  put: {
    which: '¿Dónde lo quieres instalar?', guess: (x: string) => `Parece que estás en: ${x}. Si no, elige otro.`, kinds: { iphone: 'iPhone o iPad', android: 'Android', computer: 'Computadora' }, other: 'Estos pasos se hacen en ese dispositivo, con LastHit abierto en su navegador.', here: 'Ya está instalada en este dispositivo. Estos son los pasos para otro.',
  },
  kept: { undo: 'Deshacer', gone: (l: string) => `Se borró ${l}. Si fue sin querer, lo puedes recuperar mientras no cierres ni recargues la página.`, back: 'Listo. Está como antes.' },
  example: { none: 'Comentarios (0)', noneWhy: 'El ejemplo no tiene comentarios porque nadie lo publicó, y no los inventamos. En una guía real aparecen aquí, y cualquiera con cuenta gratis puede escribir uno.' },
  aghs: { valve: (p: string) => `Texto de Valve, Parche ${p}. Se añade solo a tu guía: no tienes que copiarlo.` },
  adds: (h: string, all: string, read: string, rest: string) => `${h}: ${all} con resultado son ${read} leídas enteras y ${rest} de las que solo se sabe quién jugó y quién ganó.`, sameList: 'Los totales de victorias y elección son los mismos que ves en Héroes.',
  learn: {
    find: 'Buscar una palabra', none: (q: string) => `Ninguna palabra del glosario coincide con «${q}».`, count: (n: number) => (n === 1 ? '1 palabra' : `${n} palabras`), toMap: 'Ir a Mapa, Objetivos', toItem: (x: string) => `Ir a Objetos: ${x}`, leaves: 'Los enlaces abren otra página. Con «Volver» regresas al glosario.',
    camps: 'Ver los campamentos en el mapa', goals: 'Ver tiempos y premios en Mapa, Objetivos', scroll: 'Ver el Pergamino de Teletransporte',
  },
};
export type CloseText = typeof es;
const en: CloseText = {
  draft: {
    only: (p, n) => `Only the ${n} heroes played as ${p}.`, onlyFind: 'The search looks at all 128, also the ones not played there.', all: 'See all 128', back: (p) => `See only ${p}`,
    chosen: (p) => `The suggestions and the list of "My hero" only bring heroes played as ${p}. Tap "All" to see every one. For enemies and allies everybody is always there.`,
    rest: (k, shown, all) => `${all} ${all === 1 ? 'hero has' : 'heroes have'} data against this draft and ${shown === 1 ? '1 shows' : `${shown} show`} above. ${k === 1 ? '1 is' : `${k} are`} missing:`,
    lose: (l, n) => `${l}: ${n === 1 ? 'adds no points' : 'they add no points'}.`, late: (l, n, most) => `${l}: ${n === 1 ? 'adds points, but is' : 'they add points, but are'} outside the first ${most}.`,
    top: (k, all, pos) => `The first ${k} of the ${all} that win more than 50%${pos ? ` as ${pos}` : ''}. The whole list is in Heroes.`,
    cut: 'The link brought things that do not fit in the draft:', lost: (l, one) => `${l}: ${one ? 'no hero has that name' : 'no hero has that name, so we took them out'}.`, twice: (l, one) => `${l}: ${one ? 'was there twice' : 'were there twice'}, and a hero can only be in once.`, over: (l, one) => `${l}: no room for ${one ? 'it' : 'them'}. There are 5 enemies, 4 allies and your hero.`, badPos: (p) => `Position "${p}": there is none. They go from 1 to 5.`, ok: 'Got it',
    ask: (n) => `Empty the draft? ${n === 1 ? 'The hero you put in goes out.' : `The ${n} heroes you put in go out.`} You can bring it back afterwards.`, yes: 'Yes, empty it', no: 'No, keep it', just: (n) => `You just emptied a draft with ${n} ${n === 1 ? 'hero' : 'heroes'}`, older: (n) => `And there is an older one with ${n} ${n === 1 ? 'hero' : 'heroes'}`,
    rate: (x) => `Margin of that percentage: ±${x} points`, part: (m, k, p) => `Its margin: ±${m} × ${k}% = ±${p}`,
    sum: (base, parts, all) => `Margin of the points: √(${[base, ...parts].map((x) => `${x}²`).join(' + ')}) = ±${all}.`, sumWhy: (base) => `The ${base} is the one of its overall win rate; the others, of each matchup. They aren't simply added because the luck of one partly makes up for the luck of another.`,
    lane: (min, pair) => `For the lane we ask for ${min} games read whole, which are far fewer. For a matchup, ${pair} with a result.`,
    goods: (n, who) => `The % is of ${n} ${who}, and the minute is the average of the ones who bought it.`, goodsVs: 'With a colored border, the % is already an estimate against these enemies: the normal one is beside it. Each comparison counts other games, the ones of that enemy, and says so.',
    order: (n, all, left) => `The order counts ${n} of the ${all} games: in the other ${left === '1' ? 'one' : left} they didn't get to nine points, or nobody knows which ones they took.`,
    tal: (p, k, n) => `${p} (${k} of ${n})`, talNote: 'Each level only counts the games that got to it: that is why the totals go down.',
  },
  farm: { rest: 'Other sources and rounding' },
  compare: {
    first: 'How many games this table counts',
    noLane: (n, all, who, pos, min) => (n === 0 ? `None of its ${who}${pos ? ` as ${pos}` : ''} could be read whole.` : `It has ${all} ${who}${pos ? ` as ${pos}` : ''}, and in fewer than ${min} there is a clear rival in its lane at minute 10. We ask for ${min} like that to show lane numbers.`),
    faceMin: (min) => `We ask for ${min} games with the two of them face to face in the same lane and in the same role.`,
  },
  items: {
    scope: (k) => `The search looks at every item, not only at "${k}": the shop, components, neutral ones and what Roshan and the Tormentor drop.`, scopeAll: 'The search looks at all of them: the shop, components, neutral ones and what Roshan and the Tormentor drop.',
    joined: 'Not sold like this', joinedWhat: 'The shop sells the two separately. If you carry both, the game puts them together in one slot by itself.', two: 'They are these two',
    lasts: (l) => `Every use lasts less: ${l.map((x, i) => `${x} s ${i === 0 ? 'the first one' : i === l.length - 1 ? `from the ${['', 'second', 'third', 'fourth', 'fifth'][i]} one on` : `the ${['', 'second', 'third', 'fourth', 'fifth'][i]} one`}`).join(', ')}. Buying another one does not reset it.`,
    more: 'More details from Valve', open: 'Tap an item to see its page.', who: 'Who takes it most', whoNote: (min) => `Among the heroes that have it in their first five of that tier, with ${min} 7k+ games or more in that position.`, whoRow: (p, k, n) => `${p} (${k} of ${n})`, whoNone: (min) => `No hero has it among its first five with ${min} games or more.`,
  },
  ahead: (d) => `The date above, ${d}, is the one of the games read whole. Here it is enough to know who won, and that is known sooner: that is why it gets closer to today.`,
  news: {
    moves: 'The 7k+ games are the ones of the last 30 days: new ones come in and old ones go out, so the total goes up and down.',
    high: (a, b) => `What we count changed here, nothing was lost: before it was ${a} games of every rank, and from this day on only the 7k+ ones count. That is why it becomes ${b}.`,
  },
  put: {
    which: 'Where do you want to install it?', guess: (x) => `It looks like you are on: ${x}. If not, choose another one.`, kinds: { iphone: 'iPhone or iPad', android: 'Android phone', computer: 'Computer' }, other: 'These steps are done on that device, with LastHit open in its browser.', here: 'It is already installed on this device. These are the steps for another one.',
  },
  kept: { undo: 'Undo', gone: (l) => `Deleted: ${l}. If you did not mean it, you can get it back as long as you do not close or reload the page.`, back: 'Done. It is as it was.' },
  example: { none: 'Comments (0)', noneWhy: 'The example has no comments because nobody published it, and we do not make them up. On a real guide they show up here, and anybody with a free account can write one.' },
  aghs: { valve: (p) => `Valve's text, Patch ${p}. It is added to your guide by itself: you don't have to copy it.` },
  adds: (h, all, read, rest) => `${h}: ${all} with a result are ${read} read whole and ${rest} of which we only know who played and who won.`, sameList: 'The totals of wins and picks are the same ones you see in Heroes.',
  learn: {
    find: 'Search a word', none: (q) => `No word of the glossary matches "${q}".`, count: (n) => (n === 1 ? '1 word' : `${n} words`), toMap: 'Go to Map, Objectives', toItem: (x) => `Go to Items: ${x}`, leaves: 'The links open another page. "Back" brings you to the glossary again.',
    camps: 'See the camps on the map', goals: 'See times and rewards in Map, Objectives', scroll: 'See the Town Portal Scroll',
  },
};
export const closing = { es, en };
