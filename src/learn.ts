/**
 * Learn in 1 minute: one idea per card. The explanations follow Valve's own in-game glossary and patch notes;
 * the example under each one is a real number from the current patch, with its games, or nothing.
 */
import { controls, edges } from './stats';
import { blocks, rolesIn, type Side } from './pick';
import { craftedBy, neutralOf, type Tier } from './neutral';
import type { Farm, Hero, Item, Lang, Snapshot } from './types';
import { pov } from './povText';
import { clock, dec, num, pct } from './ui-text';

export const TOPICS = ['lane', 'map', 'fight', 'data'] as const;
export type Topic = (typeof TOPICS)[number];
export interface Example { hero?: number; text: string }
export interface Ctx { snap: Snapshot; heroes: Hero[]; items: Record<string, Item>; fav: number[]; lang: Lang; pos: string[]; /** Today's tiers of neutral items. */ tiers?: Tier[] }
export interface Card { id: string; topic: Topic; es: [title: string, text: string]; en: [title: string, text: string]; /** Has times of the map in it. */ timed?: boolean; open?: 'panel' | 'map' | 'neutral'; example?: (x: Ctx) => Example | null }

/** The first of their heroes with enough games on this patch, else the one pros play most. Ranked games of 7k+ first, else pro ones, and the text says which. */
function find<T>(x: Ctx, read: (h: Hero, b: ReturnType<typeof blocks>, n: number) => T | null | undefined | false): { hero: Hero; v: T; side: Side } | null {
  const games = (h: Hero) => (x.snap.heroes[h.id]?.pos ?? []).reduce((a, r) => a + r[1], 0), byPros = [...x.heroes].sort((a, b) => games(b) - games(a));
  for (const h of [...x.fav.map((id) => x.heroes.find((y) => y.id === id)), ...byPros]) {
    const d = h && x.snap.heroes[h.id]; if (!h || !d) continue;
    for (const side of ['ranked', 'pro'] as const) for (const r of rolesIn(x.snap, h.id, side)) { const b = blocks(h, x.snap, x.items, side, r.pos), v = read(h, b, b.n); if (v) return { hero: h, v, side }; }
  }
  return null;
}
const say = (x: Ctx, es: string, en: string) => (x.lang === 'es' ? es : en);
const who = (side: Side) => (side === 'ranked' ? { es: 'de 7k+', en: '7k+' } : { es: 'profesionales', en: 'pro' });
const from = (x: Ctx, n: number, side: Side) => say(x, `Parche ${x.snap.patch.latest}, ${num(n, 'es')} partidas ${who(side).es}.`, `Patch ${x.snap.patch.latest}, ${num(n, 'en')} ${who(side).en} games.`);
/** Lane numbers only count the games with a clear rival in front: the hero has more in that position, and the card says so instead of showing a smaller number nobody can match. */
const fromLane = (x: Ctx, n: number, all: number, side: Side) => (n >= all ? from(x, n, side) : say(x, `Parche ${x.snap.patch.latest}, ${pov.es.less.learn(num(n, 'es'), num(all, 'es'))} partidas ${who(side).es}: ${pov.es.less.learnWhy}.`, `Patch ${x.snap.patch.latest}, ${pov.en.less.learn(num(n, 'en'), num(all, 'en'))} ${who(side).en} games: ${pov.en.less.learnWhy}.`));
const farmOf = (x: Ctx, ok: (f: Farm) => boolean) => find(x, (_h, b) => b.farm && ok(b.farm) && ([b.role, b.farm] as const));
const laneOf = (x: Ctx) => find(x, (_h, b) => b.lane && ([b.role, b.lane, b.n] as const));
const objective = (k: string, es: string, en: string) => (x: Ctx): Example | null => {
  const f = x.snap.game?.first[k]; if (!f || f[0] < 100) return null;
  return { text: say(x, `${es} cae hacia el minuto ${clock(f[2])}, y quien lo consigue gana el ${pct(f[4] / f[0], 'es', 0)}. ${from(x, f[0], 'pro')}`, `${en} falls around minute ${clock(f[2])}, and the team that gets it wins ${pct(f[4] / f[0], 'en', 0)}. ${from(x, f[0], 'pro')}`) };
};
const checked = (x: Ctx): Example => ({ text: say(x, `Comprobado en ${num(x.snap.sources.pro.matches, 'es')} partidas profesionales del Parche ${x.snap.patch.latest}.`, `Checked in ${num(x.snap.sources.pro.matches, 'en')} pro games of Patch ${x.snap.patch.latest}.`) });
/** The neutral item of the first tier that one position crafts most. */
const crafts = (x: Ctx): Example | null => {
  const tiers = x.tiers ?? [], r = find(x, (_h, b) => { const t = craftedBy(b, tiers)?.t[0]; return t?.l && { pos: b.role, n: t.n, top: t.l[0] }; }); if (!r) return null;
  const { pos, n, top } = r.v, name = neutralOf(tiers, top.k)!.n[x.lang], p = pct(top.n / n, x.lang, 0); return { hero: r.hero.id, text: say(x, `De nivel 1, ${r.hero.name} (${x.pos[pos]}) elige sobre todo ${name}: en el ${p}, ${num(top.n, 'es')} de ${num(n, 'es')} partidas ${who(r.side).es}. Parche ${x.snap.patch.latest}.`, `In tier 1, ${r.hero.name} (${x.pos[pos]}) mostly takes ${name}: ${p}, ${num(top.n, 'en')} of ${num(n, 'en')} ${who(r.side).en} games. Patch ${x.snap.patch.latest}.`) };
};

export const CARDS: Card[] = [
  {
    id: 'lasthit', topic: 'lane',
    es: ['Último golpe', 'El oro de cada unidad de la oleada se lo lleva quien da el golpe que la mata. Espera a que le quede poca vida y pega una sola vez.'],
    en: ['Last hit', "A creep's gold goes to whoever lands the killing blow. Wait until it is almost dead and hit it once."],
    example: (x) => { const r = laneOf(x); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v[0]]}) suele llevar ${dec(r.v[1].lh[1], 'es')} últimos golpes al minuto 10. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`, `${r.hero.name} (${x.pos[r.v[0]]}) usually has ${dec(r.v[1].lh[1], 'en')} last hits at minute 10. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`) }; },
  },
  {
    id: 'deny', topic: 'lane',
    es: ['Denegar', 'Cuando a una unidad de tu propia oleada le queda poca vida, puedes matarla tú. El rival recibe menos experiencia y pierde ese último golpe.'],
    en: ['Deny', "When one of your own creeps is low, you can kill it yourself. The enemy gets less experience and loses that last hit."],
    example: (x) => { const r = laneOf(x); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v[0]]}) suele denegar ${dec(r.v[1].dn[1], 'es')} unidades de su oleada hasta el minuto 10. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`, `${r.hero.name} (${x.pos[r.v[0]]}) usually denies ${dec(r.v[1].dn[1], 'en')} creeps by minute 10. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`) }; },
  },
  {
    id: 'positions', topic: 'lane',
    es: ['Posiciones 1 a 5', 'El número dice quién tiene prioridad para farmear. El 1 va a la línea segura y recibe más oro. El 5 es soporte y recibe menos, para que los demás crezcan.'],
    en: ['Positions 1 to 5', 'The number says who farms first. 1 is the carry and gets the most gold. 5 is the support and gets the least, so the others can grow.'],
    example: (x) => { const r = find(x, (_h, b) => b.pos && { p: b.pos[0], n: (b.now!.pos ?? []).reduce((a, p) => a + p[1], 0) }); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} se juega como ${x.pos[r.v.p.pos]} el ${pct(r.v.p.share, 'es', 0)} de las veces. ${from(x, r.v.n, r.side)}`, `${r.hero.name} is played as ${x.pos[r.v.p.pos]} ${pct(r.v.p.share, 'en', 0)} of the time. ${from(x, r.v.n, r.side)}`) }; },
  },
  {
    id: 'lanes', topic: 'lane',
    es: ['Línea segura y línea difícil', 'Para Radiant, la línea segura es la de abajo y la difícil es la de arriba. Para Dire es al revés. La central cruza el río en diagonal.'],
    en: ['Safe lane and off lane', 'For Radiant, the safe lane is the bottom one and the off lane is the top one. For Dire it is the other way round. Mid crosses the river diagonally.'],
  },
  {
    id: 'lanewin', topic: 'lane',
    es: ['Ganar la línea', 'En esta app, una línea está ganada si al minuto 10 tienes más oro que tu rival de línea. No cuenta quién mató más.'],
    en: ['Winning the lane', 'In this app, a lane is won if you have more gold than your lane rival at minute 10. Kills are not what counts.'],
    example: (x) => { const r = laneOf(x); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v[0]]}) ganó ${num(r.v[1].won, 'es')} de ${num(r.v[1].n, 'es')} líneas. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`, `${r.hero.name} (${x.pos[r.v[0]]}) won ${num(r.v[1].won, 'en')} of ${num(r.v[1].n, 'en')} lanes. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`) }; },
  },
  {
    id: 'aggro', topic: 'lane',
    es: ['Atraer a la oleada', 'Si ordenas atacar a un héroe rival con su oleada cerca, las unidades van por ti. Sirve para acercar la línea a tu lado y dar últimos golpes con menos riesgo.'],
    en: ['Drawing creeps', 'If you order an attack on an enemy hero with their creeps nearby, the creeps come for you. Use it to bring the lane closer to your side and last hit with less risk.'],
  },
  {
    id: 'stack', topic: 'map', open: 'panel', timed: true,
    es: ['Apilar campamentos', 'Un campamento de neutrales se llena cada minuto si está vacío. Si los sacas de su sitio justo antes, aparece otro grupo y luego hay el doble para farmear.'],
    en: ['Stacking camps', 'A neutral camp fills every minute if it is empty. Pull the creeps out just before that and a second group appears, so there is twice as much to farm later.'],
    example: (x) => { const r = farmOf(x, (f) => f.stacks >= 1); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v[0]]}) suele apilar ${dec(r.v[1].stacks, 'es')} por partida. ${from(x, r.v[1].n, r.side)}`, `${r.hero.name} (${x.pos[r.v[0]]}) usually stacks ${dec(r.v[1].stacks, 'en')} per game. ${from(x, r.v[1].n, r.side)}`) }; },
  },
  {
    id: 'neutral', topic: 'map', open: 'neutral',
    es: ['Objetos neutrales', 'Los campamentos de la jungla sueltan Neutralita. Con ella fabricas un objeto que no se compra con oro. Hay cuatro niveles, desde el 0:00, el 15:00, el 30:00 y el 50:00, y se hacen en orden.'],
    en: ['Neutral items', 'Jungle camps drop Madstone. With it you craft an item that gold does not buy. There are four tiers, from 0:00, 15:00, 30:00 and 50:00, and you craft them in order.'],
    example: crafts,
  },
  {
    id: 'runes', topic: 'map', open: 'panel', timed: true,
    es: ['Runas', 'De recompensa: al 0:00 y cada 4 minutos. De agua: al 2:00 y al 4:00. De poder: desde el 6:00, cada 2 minutos. Los santuarios de sabiduría se activan cada 7 minutos.'],
    en: ['Runes', 'Bounty: at 0:00 and every 4 minutes. Water: at 2:00 and 4:00. Power: from 6:00, every 2 minutes. Shrines of Wisdom activate every 7 minutes.'], example: checked,
  },
  {
    id: 'roshan', topic: 'map', open: 'panel', timed: true,
    es: ['Roshan', 'Al morir deja el Aegis, que te revive una vez. Vuelve entre 8 y 11 minutos después de su primera muerte. Cada muerte le quita 1 minuto a esa espera, hasta quedar entre 5 y 8.'],
    en: ['Roshan', 'He drops the Aegis, which revives you once. He comes back 8 to 11 minutes after his first death. Every death takes 1 minute off that wait, down to 5 to 8.'],
    example: objective('roshan', 'El primer Roshan', 'The first Roshan'),
  },
  {
    id: 'tormentor', topic: 'map', open: 'panel', timed: true,
    es: ['Torturador', 'Aparece en el minuto 15 y vuelve 10 minutos después de caer. Devuelve parte del daño que recibe. Desde la segunda vez suelta un Fragmento de Aghanim.'],
    en: ['Tormentor', "It appears at minute 15 and comes back 10 minutes after it falls. It reflects part of the damage it takes. From the second time on it drops an Aghanim's Shard."],
    example: objective('tormentor', 'El primer Torturador', 'The first Tormentor'),
  },
  {
    id: 'wards', topic: 'map', open: 'map',
    es: ['Observador y centinela', 'El guardián observador te deja ver una zona. El centinela descubre lo invisible, también los observadores del rival.'],
    en: ['Observer and sentry', "An observer ward lets you see an area. A sentry ward reveals what is invisible, including the enemy's observers."],
    example: (x) => { const r = find(x, (_h, b) => b.sight && b.sight.obs >= 3 && { ...b.sight, pos: b.role }); return r && { hero: r.hero.id, text: say(x, `Con ${r.hero.name} (${x.pos[r.v.pos]}) se ponen ${dec(r.v.obs, 'es')} observadores y ${dec(r.v.sen, 'es')} centinelas por partida. ${from(x, r.v.n, r.side)}`, `With ${r.hero.name} (${x.pos[r.v.pos]}), players place ${dec(r.v.obs, 'en')} observers and ${dec(r.v.sen, 'en')} sentries per game. ${from(x, r.v.n, r.side)}`) }; },
  },
  {
    id: 'fog', topic: 'map',
    es: ['Niebla de guerra', 'Los árboles y el terreno alto tapan la vista. La parte gris del mapa puede esconder rivales: si no ves a varios, juega como si vinieran por ti.'],
    en: ['Fog of war', 'Trees and high ground block vision. The gray part of the map can hide enemies: if several are missing, play as if they were coming for you.'],
  },
  {
    id: 'glyph', topic: 'map',
    es: ['Glifo de fortificación', 'Vuelve invulnerables tus estructuras por un momento. Cualquiera del equipo puede usarlo y la espera es de todos, así que avisa antes.'],
    en: ['Glyph of Fortification', 'It makes your structures invulnerable for a moment. Anyone on the team can use it and the cooldown is shared, so tell the others first.'],
  },
  {
    id: 'bkb', topic: 'fight',
    es: ['Vara del Rey Negro (BKB)', 'Te da inmunidad a efectos negativos unos segundos: casi ningún control rival te detiene. Úsala antes de que te atrapen, no después.'],
    en: ['What Black King Bar (BKB) does', 'It gives you debuff immunity for a few seconds: almost no enemy disable can stop you. Use it before they catch you, not after.'],
    example: (x) => { const all = x.heroes.flatMap((h) => controls(h)), n = all.filter((k) => k.a.bkb).length; return { text: say(x, `De ${all.length} habilidades de control en el Parche ${x.snap.patch.latest}, ${n} la atraviesan.`, `Of ${all.length} disabling skills in Patch ${x.snap.patch.latest}, ${n} go through it.`) }; },
  },
  {
    id: 'dispel', topic: 'fight',
    es: ['Disipar', 'Disipar quita efectos. Hay dos tipos: la disipación básica y la fuerte. La fuerte quita también lo que la básica no puede, como muchos aturdimientos.'],
    en: ['Dispel', "Dispelling removes effects. There are two kinds: basic and strong. A strong dispel also removes what a basic one can't, like many stuns."],
    example: (x) => { const all = x.heroes.flatMap((h) => controls(h)).filter((k) => k.a.dis), n = (d: string) => all.filter((k) => k.a.dis === d).length; return { text: say(x, `De ${all.length} habilidades de control en el Parche ${x.snap.patch.latest}: ${n('y')} se quitan con la básica, ${n('s')} solo con la fuerte y ${n('n')} no se disipan.`, `Of ${all.length} disabling skills in Patch ${x.snap.patch.latest}: ${n('y')} go with a basic dispel, ${n('s')} only with a strong one, and ${n('n')} can't be dispelled.`) }; },
  },
  {
    id: 'damage', topic: 'fight',
    es: ['Tres tipos de daño', 'La armadura reduce el daño físico. La resistencia mágica reduce el mágico. El puro no lo reduce ninguna de las dos.'],
    en: ['Three kinds of damage', 'Armor reduces physical damage. Magic resistance reduces magical damage. Neither one reduces pure damage.'],
    example: (x) => { const n = (d: string) => x.heroes.reduce((a, h) => a + h.ab.filter((k) => k.dt === d).length, 0); return { text: say(x, `Habilidades principales en el Parche ${x.snap.patch.latest}: ${n('Magical')} de daño mágico, ${n('Physical')} de físico y ${n('Pure')} de puro.`, `Main skills in Patch ${x.snap.patch.latest}: ${n('Magical')} deal magical damage, ${n('Physical')} physical and ${n('Pure')} pure.`) }; },
  },
  {
    id: 'chain', topic: 'fight',
    es: ['Encadenar control', 'Si dos aturdimientos se solapan, se pierde tiempo. Espera a que el primero esté por terminar y entonces usa el siguiente.'],
    en: ['Chaining disables', 'If two stuns overlap, time is wasted. Wait until the first one is about to end, then use the next.'],
    example: (x) => { const r = find(x, (h) => { const k = controls(h).filter((x) => x.secs); return k.length > 1 && k; }); return r && { hero: r.hero.id, text: say(x, `Al nivel máximo, el control de ${r.hero.name} suma ${dec(r.v.reduce((a, k) => a + k.secs, 0), 'es', 2)} s si no se solapa: ${r.v.map((k) => k.a.es).join(', ')}. Parche ${x.snap.patch.latest}.`, `At max level, ${r.hero.name}'s disables add up to ${dec(r.v.reduce((a, k) => a + k.secs, 0), 'en', 2)} s if they don't overlap: ${r.v.map((k) => k.a.en).join(', ')}. Patch ${x.snap.patch.latest}.`) }; },
  },
  {
    id: 'spike', topic: 'fight',
    es: ['Momento fuerte', 'Cada héroe tiene momentos en que pega más de lo normal, casi siempre al terminar un objeto clave. Busca pelear entonces y evita pelear justo antes.'],
    en: ['Power spike', 'Every hero has moments of extra strength, usually right after finishing a key item. Look for fights then, and avoid them just before.'],
    example: (x) => { const r = find(x, (_h, b) => { const p = b.plan; return p?.core[0] && { e: p.core[0], n: p.n, pos: b.role }; }); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v.pos]}) termina ${x.items[r.v.e.k].es} hacia el minuto ${clock(r.v.e.at)}: lo compraron en ${num(r.v.e.n, 'es')} de ${num(r.v.n, 'es')} partidas ${who(r.side).es}. Parche ${x.snap.patch.latest}.`, `${r.hero.name} (${x.pos[r.v.pos]}) finishes ${x.items[r.v.e.k].en} around minute ${clock(r.v.e.at)}: bought in ${num(r.v.e.n, 'en')} of ${num(r.v.n, 'en')} ${who(r.side).en} games. Patch ${x.snap.patch.latest}.`) }; },
  },
  {
    id: 'buyback', topic: 'fight',
    es: ['Recompra', 'Pagas oro para revivir al instante. Cuesta más cuanto más valen tus objetos, y después hay que esperar para volver a usarla. Guarda oro cuando haya un objetivo grande cerca.'],
    en: ['Buyback', 'You pay gold to respawn at once. It costs more the more your items are worth, and then it goes on cooldown. Keep gold for it when a big objective is near.'],
  },
  {
    id: 'counter', topic: 'data',
    es: ['Rivales que te ganan', 'Los jugadores lo llaman «counter». Es un héroe que le gana a otro más de lo que tocaría por lo bien que les va a los dos en general. Inclina la balanza, pero no decide la partida.'],
    en: ['What a counter is', 'It is a hero that beats another one more than you would expect from how well both do in general. It tilts the game, it does not decide it.'],
    example: (x) => { const r = find(x, (h) => edges(x.snap, h.id, 'vs').find((e) => e.solid && e.lift < 0)); const o = r && x.heroes.find((h) => h.id === r.v.id); return r && o ? { hero: r.hero.id, text: say(x, `${r.hero.name} gana el ${pct(r.v.wr, 'es')} contra ${o.name}. Parche ${x.snap.patch.latest}, ${num(r.v.n, 'es')} partidas de 7k+.`, `${r.hero.name} wins ${pct(r.v.wr, 'en')} against ${o.name}. Patch ${x.snap.patch.latest}, ${num(r.v.n, 'en')} 7k+ games.`) } : null; },
  },
  {
    id: 'sample', topic: 'data',
    es: ['Por qué ves las partidas', 'Con 10 partidas, ganar 7 puede ser suerte. Con 10.000, ganar 7.000 no lo es. Por eso cada número lleva sus partidas y, si son pocas, no lo mostramos.'],
    en: ['Why you see the games', 'With 10 games, winning 7 can be luck. With 10,000, winning 7,000 is not. That is why every number shows its games, and with too few we show nothing.'],
    example: (x) => ({ text: say(x, `Ahora mismo contamos ${num(x.snap.sources.ranked.matches, 'es')} partidas de 7k+ y ${num(x.snap.sources.pro.matches, 'es')} profesionales del Parche ${x.snap.patch.latest}.`, `Right now we count ${num(x.snap.sources.ranked.matches, 'en')} 7k+ and ${num(x.snap.sources.pro.matches, 'en')} pro games of Patch ${x.snap.patch.latest}.`) }),
  },
];
/** A different card each day, the same for everybody. */
export const cardOfDay = (now: number) => CARDS[Math.floor(now / 86_400_000) % CARDS.length];
