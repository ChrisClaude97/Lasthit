/** The words around Valve's own texts in the section of items. */
const es = {
  title: 'Objetos', note: (p: string) => `Precio, componentes y qué hace cada uno. Textos y números de los archivos de Valve, parche ${p}.`, search: 'Buscar objeto',
  kinds: { all: 'Tienda', use: 'Se gastan', one: 'Se compran enteros', up: 'Se arman', part: 'Solo componentes', neutral: 'Neutrales', drop: 'Roshan, Torturador y lotos' }, count: (n: number) => (n === 1 ? '1 objeto' : `${n} objetos`),
  gold: (g: string) => `${g} de oro`, free: 'Gratis', nogold: 'No se compra con oro', does: 'Qué hace', gives: 'Qué da', noText: 'Es un componente: Valve no le pone más texto.',
  mana: 'Maná', cd: 'Tiempo de recarga', secs: (n: string) => `${n} s`, made: 'Se arma con', recipe: 'Receta', whole: 'Se compra entero, sin componentes.', total: 'Total', into: 'Sirve para armar', see: 'Ver todo sobre este objeto', none: (q: string) => `Ningún objeto coincide con «${q}».`,
  back: 'Todos los objetos', lost: 'Ese objeto no está en el parche actual. Búscalo aquí por su nombre.', open: 'Qué hace', shut: 'Cerrar', homeItems: 'Objetos', homeHeroes: 'Héroes', noHero: 'Ningún héroe se llama así. Sí hay objetos:',
  stock: (n: number, max: number, m: string) => `La tienda empieza con ${n}, guarda ${max} como mucho y repone uno cada ${m}.`,
  sold: (m: string) => `La tienda lo vende desde el minuto ${m}.`,
  // Neutral items
  nt: {
    title: 'Objetos neutrales', how: 'Cómo se consiguen',
    steps: (first: number, a: number, b: number) => [
      'Al limpiar entero un campamento de la jungla cae Neutralita: 2 para quien la recoge y 1 para un compañero. En los ancestrales, 3 y 2.', `Con ella fabricas un objeto neutral. El primero cuesta ${first} de Neutralita, y sin él no puedes hacer el de nivel 2.`,
      `Eliges un objeto entre ${a} y una mejora entre ${b}. Desde el nivel 2, una de las opciones es quedarte el objeto que ya tienes.`, 'El nuevo ocupa el lugar del anterior. No se puede soltar ni guardar en la mochila, y no se compra con oro.',
    ],
    tier: (n: number, m: string) => `Nivel ${n}: desde el minuto ${m}`, costs: (n: number, again?: number) => `Cuesta ${n} de Neutralita${again ? `; cambiarlo después, ${again}` : ''}.`, free: (m: string) => `Desde el minuto ${m} no hay límite de Neutralita.`,
    items: 'Objetos', extras: 'Mejoras que se le añaden', who: { any: 'Cualquier héroe', str: 'Fuerza', agi: 'Agilidad', int: 'Inteligencia', all: 'Universal' } as Record<string, string>, only: (l: string) => `Para: ${l}`,
    picks: 'Cuáles elige más cada héroe en cada posición está en su guía, en la pestaña Objetos, con sus partidas.', see: 'Ver los objetos neutrales', of: (n: number, m: string) => `Neutral de nivel ${n}, desde el minuto ${m}`, extraOf: (n: number, m: string) => `Mejora de un neutral de nivel ${n}, desde el minuto ${m}`,
  },
  drop: { aegis: 'Lo suelta Roshan, siempre', roshans_banner: 'Lo suelta Roshan desde su segunda muerte', cheese: 'Lo suelta Roshan desde su tercera muerte', refresher_shard: 'Lo suelta Roshan desde su tercera muerte', horn_of_battle_greater: 'Lo suelta el Torturador, siempre', famango: 'Sale en los estanques de lotos', great_famango: 'Se junta con 3 Lotos Curativos, o sale ya hecho en los estanques más tarde', greater_famango: 'Se junta con 2 Grandes Lotos Curativos, o sale ya hecho en los estanques al final' } as Record<string, string>,
};
type Strings = typeof es;
const en: Strings = {
  title: 'Items', note: (p) => `Price, components and what each one does. Texts and numbers from Valve's files, patch ${p}.`, search: 'Search an item',
  kinds: { all: 'Shop', use: 'Used up', one: 'Bought whole', up: 'Built', part: 'Only components', neutral: 'Neutral', drop: 'Roshan, Tormentor and lotuses' }, count: (n) => (n === 1 ? '1 item' : `${n} items`),
  gold: (g) => `${g} gold`, free: 'Free', nogold: 'Gold does not buy it', does: 'What it does', gives: 'What it gives', noText: 'It is a component: Valve writes nothing else about it.',
  mana: 'Mana', cd: 'Cooldown', secs: (n) => `${n} s`, made: 'Built from', recipe: 'Recipe', whole: 'Bought whole, without components.', total: 'Total', into: 'Used to build', see: 'See everything about this item', none: (q) => `No item matches “${q}”.`,
  back: 'All items', lost: 'That item is not in the current patch. Look for it here by its name.', open: 'What it does', shut: 'Close', homeItems: 'Items', homeHeroes: 'Heroes', noHero: 'No hero has that name. These items do:',
  stock: (n, max, m) => `The shop starts with ${n}, keeps ${max} at most and restocks one every ${m}.`,
  sold: (m) => `The shop sells it from minute ${m}.`,
  nt: {
    title: 'Neutral items', how: 'How to get them',
    steps: (first, a, b) => [
      'Clearing a whole jungle camp drops Madstone: 2 for whoever picks it up and 1 for a teammate. In ancient camps, 3 and 2.', `With it you craft a neutral item. The first one costs ${first} Madstone, and without it you can't craft the tier 2 one.`,
      `You choose one item out of ${a} and one enchantment out of ${b}. From tier 2 on, one of the options is to keep the item you have.`, "The new one takes the place of the old one. It can't be dropped or kept in the backpack, and gold doesn't buy it.",
    ],
    tier: (n, m) => `Tier ${n}: from minute ${m}`, costs: (n, again) => `Costs ${n} Madstone${again ? `; crafting another one, ${again}` : ''}.`, free: (m) => `From minute ${m} on there is no Madstone limit.`,
    items: 'Items', extras: 'Enchantments that go on top', who: { any: 'Any hero', str: 'Strength', agi: 'Agility', int: 'Intelligence', all: 'Universal' }, only: (l) => `For: ${l}`,
    picks: 'Which ones each hero takes most in every position is in its guide, under Items, with its matches.', see: 'See the neutral items', of: (n, m) => `Tier ${n} neutral item, from minute ${m}`, extraOf: (n, m) => `Enchantment of a tier ${n} neutral item, from minute ${m}`,
  },
  drop: { aegis: 'Roshan always drops it', roshans_banner: 'Roshan drops it from his second death on', cheese: 'Roshan drops it from his third death on', refresher_shard: 'Roshan drops it from his third death on', horn_of_battle_greater: 'The Tormentor always drops it', famango: 'It grows in the lotus pools', great_famango: '3 Healing Lotuses together, or already made in the pools later on', greater_famango: '2 Great Healing Lotuses together, or already made in the pools at the end' },
};
export const goodText = { es, en };
