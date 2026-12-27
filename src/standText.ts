/** Where to stand: the place first, then why, then what the numbers say. */
const es = {
  title: 'Cómo colocarte',
  /** Under each place of the strip. */
  zone: { far: 'Muy lejos', back: 'Detrás', beside: 'Al lado', second: 'Segundo', front: 'Delante', flank: 'Por un lado, sin que te vean' },
  yours: 'Tu equipo', theirs: 'Rivales', here: (hero: string, z: string) => `${hero} se coloca aquí: ${z}`,
  lead: { far: 'Muy lejos, donde no te alcancen', back: 'Detrás de los tuyos', beside: 'Al lado de un aliado', second: 'En segunda línea: entras cuando ya gastaron sus controles', front: 'Delante: entras tú antes que nadie', flank: 'Por un lado, donde no te vean llegar' },
  from: (v: string) => `Consejo de LastHit, escrito con los textos oficiales del parche ${v}.`, old: (v: string) => `El consejo se escribió para el parche ${v}. Falta revisarlo con el nuevo.`, none: 'SIN DATO: consejo de este héroe',
  why: 'Por qué: lo que dicen los números',
  low: 'Frágil', mid: 'Aguante medio', high: 'Aguanta mucho',
  holds: (at: string, of: string) => `Aguanta más ataques que ${at} de los otros ${of} héroes.`, count: (all: string, of: string, out: string) => `Son ${of} y no ${all} porque no se compara consigo mismo${out ? ` ni con ${out}: su maná es su escudo y su vida sola no dice cuánto aguanta` : ''}.`, bare: (lv: number, hp: string, armor: string) => `Nivel ${lv}, sin objetos ni habilidades: ${hp} de vida y ${armor} de armadura.`,
  skills: 'Va delante por sus habilidades, no por su vida.',
  mana: 'Su maná es su escudo', manaWhy: (hp: string) => `Mientras tenga maná, aguanta. Sin él le quedan ${hp} de vida a cualquier nivel, sin contar objetos.`,
  ranged: (r: string) => `A distancia: ataca desde ${r}`, rangedWhy: (at: string, of: string) => `Nivel 1, sin habilidades. De los otros ${of} héroes a distancia, ${at} atacan desde más cerca.`,
  melee: 'Cuerpo a cuerpo', meleeWhy: (r: string) => `Para atacar tienes que llegar hasta el rival: ${r} de alcance.`,
  dies: (m: string) => `Muere ${m} veces por partida`, normal: (pos: string, m: string) => `Lo normal en ${pos} es ${m}.`, split: (w: string, l: string) => `Cuando gana, ${w}. Cuando pierde, ${l}.`,
  few: 'SIN DATO: cuántas veces muere', fewWhy: (n: string, min: number) => `${n} partidas en esta posición, y pedimos ${min}.`,
};
const en: typeof es = {
  title: 'Where to stand',
  zone: { far: 'Very far', back: 'Behind', beside: 'Beside', second: 'Second', front: 'In front', flank: 'From the side, out of sight' },
  yours: 'Your team', theirs: 'Enemies', here: (hero, z) => `${hero} stands here: ${z}`,
  lead: { far: 'Very far, where they can\'t reach you', back: 'Behind your team', beside: 'Beside an ally', second: 'In the second line: you go in once their disables are spent', front: 'In front: you go in before anybody', flank: "From the side, where they don't see you coming" },
  from: (v) => `LastHit's advice, written with the official texts of patch ${v}.`, old: (v) => `The advice was written for patch ${v}. It still has to be checked with the new one.`, none: 'NO DATA: advice for this hero',
  why: 'Why: what the numbers say',
  low: 'Fragile', mid: 'Medium toughness', high: 'Very tough',
  holds: (at, of) => `Holds more attacks than ${at} of the other ${of} heroes.`, count: (all, of, out) => `It is ${of} and not ${all} because it isn't compared with itself${out ? ` or with ${out}: its mana is its shield, and its health alone doesn't say how much it holds` : ''}.`, bare: (lv, hp, armor) => `Level ${lv}, no items and no skills: ${hp} health and ${armor} armor.`,
  skills: 'It goes in front because of its skills, not its health.',
  mana: 'Its mana is its shield', manaWhy: (hp) => `While it has mana, it holds. Without it, it has ${hp} health left at any level, not counting items.`,
  ranged: (r) => `Ranged: attacks from ${r}`, rangedWhy: (at, of) => `Level 1, no skills. Of the other ${of} ranged heroes, ${at} attack from closer.`,
  melee: 'Melee', meleeWhy: (r) => `To attack you have to reach the enemy: ${r} range.`,
  dies: (m) => `Dies ${m} times a game`, normal: (pos, m) => `The normal in ${pos} is ${m}.`, split: (w, l) => `When it wins, ${w}. When it loses, ${l}.`,
  few: 'NO DATA: how many times it dies', fewWhy: (n, min) => `${n} games in this position, and we ask for ${min}.`,
};
export const standText = { es, en };
