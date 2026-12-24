/** Texts of a skill order, level by level. */
const join = (l: (number | string)[], and: string) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${and} ${l[l.length - 1]}`);
const es = {
  auto: 'atributos, los da el juego', none: 'sin punto', talent: 'eliges un talento', alone: 'solo',
  autoNote: (l: number[], all: boolean) => `${l.length > 1 ? 'Niveles' : 'Nivel'} ${join(l, 'y')}: el +2 en gris no es un dato que falte. ${all ? 'Ahí ya no queda ninguna habilidad por subir' : 'Ahí ninguna habilidad puede subir todavía'} y el juego da solo +2 a todos los atributos.`,
  talNote: (l: number[]) => `El árbol pequeño marca ${l.length > 1 ? 'los niveles' : 'el nivel'} ${join(l, 'y')}: además del punto eliges un talento. Desde el parche 7.40 el talento no gasta punto.`,
  after: 'Los niveles 23 y 24 no dan punto, y el 25 solo da el último talento.',
  twice: { invoker: 'En los niveles 6, 12 y 18 Invoker recibe un punto extra para sus orbes. Por eso ahí ves dos habilidades juntas.', winter_wyvern: "En el nivel 8 ves dos: el segundo no es un punto, lo da su propio objeto, Eldwurm's Edda, desde el minuto 10." } as Record<string, string>,
  stop: (l: number) => `Llega hasta el nivel ${l}: más arriba quedan muy pocas partidas con este orden para decir qué se elige.`, stopBy: (l: number) => `El autor puso el orden hasta el nivel ${l}.`,
  done: 'Habilidades completas. Lo demás lo da el juego solo.',
};
type Words = typeof es;
const en: Words = {
  auto: 'attributes, the game gives them', none: 'no point', talent: 'you choose a talent', alone: 'auto',
  autoNote: (l, all) => `${l.length > 1 ? 'Levels' : 'Level'} ${join(l, 'and')}: the grey +2 is not missing data. ${all ? 'By then no skill is left to raise' : 'No skill can go up there yet'}, and the game gives +2 to all attributes by itself.`,
  talNote: (l) => `The small tree marks ${l.length > 1 ? 'levels' : 'level'} ${join(l, 'and')}: on top of the point you choose a talent. Since patch 7.40 a talent doesn't cost a point.`,
  after: 'Levels 23 and 24 give no point, and 25 only gives the last talent.',
  twice: { invoker: 'At levels 6, 12 and 18 Invoker gets a bonus point for his orbs. That is why you see two skills together there.', winter_wyvern: "At level 8 you see two: the second one is not a point. Her own item, Eldwurm's Edda, gives it from minute 10 on." },
  stop: (l) => `It goes up to level ${l}: above that, too few games with this build are left to say what they choose.`, stopBy: (l) => `The author wrote the order up to level ${l}.`,
  done: 'All skills are up. The game gives the rest by itself.',
};
export const ladders = { es, en };
