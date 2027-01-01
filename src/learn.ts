/**
 * Learn in 1 minute: one idea per card. The explanations follow Valve's own in-game tutorial, glossary and patch notes, and the ones about picking and about where to stand are LastHit's advice, and the page says so;
 * the example under each one is a real number from the current patch, with its games, or nothing.
 */
import { MIN } from './config';
import { controls, edges, rate, total } from './stats';
import { blocks, foesAt, rolesIn, type Side } from './pick';
import { craftedBy, neutralOf, type Tier } from './neutral';
import { fallsOf, holdOf, LEVEL, type Falls } from './stand';
import type { Farm, Hero, Item, Lang, Notes, Snapshot } from './types';
import { pov } from './povText';
import { clock, dec, num, pct, pts } from './ui-text';

/** First what somebody new needs, then how to pick. */
export const TOPICS = ['start', 'pick', 'lane', 'place', 'map', 'fight', 'data'] as const;
export type Topic = (typeof TOPICS)[number];
export interface Example { hero?: number; text: string }
export interface Ctx { snap: Snapshot; heroes: Hero[]; items: Record<string, Item>; fav: number[]; lang: Lang; pos: string[]; /** Today's tiers of neutral items. */ tiers?: Tier[]; /** Valve's words and numbers of each hero. */ notes?: Notes }
export interface Card { id: string; topic: Topic; es: [title: string, text: string]; en: [title: string, text: string]; /** Has times of the map in it. */ timed?: boolean; /** Where the tip goes on: what the button says is what opens (src/screens/Learn.tsx). */ open?: 'camps' | 'goals' | 'map' | 'neutral' | 'draft' | 'scroll'; example?: (x: Ctx) => Example | null }

/** The first of their heroes with enough games on this patch, else the one pros play most. Ranked games of 7k+ first, else pro ones, and the text says which. */
function find<T>(x: Ctx, read: (h: Hero, b: ReturnType<typeof blocks>, n: number, side: Side) => T | null | undefined | false): { hero: Hero; v: T; side: Side } | null {
  const games = (h: Hero) => (x.snap.heroes[h.id]?.pos ?? []).reduce((a, r) => a + r[1], 0), byPros = [...x.heroes].sort((a, b) => games(b) - games(a));
  for (const h of [...x.fav.map((id) => x.heroes.find((y) => y.id === id)), ...byPros]) {
    const d = h && x.snap.heroes[h.id]; if (!h || !d) continue;
    for (const side of ['ranked', 'pro'] as const) for (const r of rolesIn(x.snap, h.id, side)) { const b = blocks(h, x.snap, x.items, side, r.pos), v = read(h, b, b.n, side); if (v) return { hero: h, v, side }; }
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

/** The first of their heroes, else of the most played, that at least one hero is proven to beat: who does, the clearest first, and how much it wins against everybody. */
const beaten = (x: Ctx) => { const r = find(x, (h) => { const bad = edges(x.snap, h.id, 'vs').filter((e) => e.solid && e.lift < 0), usual = rate(total(x.snap.heroes[h.id]?.br), MIN.bracket); return bad.length && usual !== null ? { bad, usual } : null; }); return r && { hero: r.hero, ...r.v }; };
const names = (x: Ctx, l: { id: number }[]) => { const some = l.slice(0, 3).flatMap((e) => x.heroes.find((h) => h.id === e.id)?.name ?? []), left = l.length - some.length; return left ? say(x, `${some.join(', ')} y ${left} más`, `${some.join(', ')} and ${left} more`) : some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} ${say(x, 'y', 'and')} ${some[some.length - 1]}`; };
/** True when the number as shown is exactly 1, so the word after it is singular: 1.04 shows as 1, and 4.1 is not one. */
const one = (v: number) => Number(v.toFixed(1)) === 1;
const ranked = (x: Ctx) => say(x, `Parche ${x.snap.patch.latest}, partidas de 7k+.`, `Patch ${x.snap.patch.latest}, 7k+ games.`);

/** Deaths a game of a melee hero, when it wins and when it loses. */
const fallen = (x: Ctx) => find(x, (h, b, _n, side) => { const f = h.melee ? fallsOf(x.snap, x.heroes, h, side, b.role, MIN.norm, MIN.lane) : null; return f && typeof f !== 'number' && f.won !== undefined && f.lost! > f.won ? { f: f as Required<Falls>, pos: b.role } : null; });

export const CARDS: Card[] = [
  // First steps. What the game itself teaches in its tutorial, said short.
  {
    id: 'few', topic: 'start',
    es: ['Empieza con pocos héroes', 'Juega los mismos dos o tres hasta que sus habilidades te salgan sin pensar. Empieza por los fáciles: en Héroes, abre «Filtros» y elige «Dificultad: Fácil».'],
    en: ['Start with a few heroes', 'Play the same two or three until you use their skills without thinking. Start with the easy ones: in Heroes, open "Filters" and choose "Difficulty: Easy".'],
    example: (x) => { const n = x.heroes.filter((h) => h.cx === 1).length; return { text: say(x, `Valve marca como fáciles ${n} de los ${x.heroes.length} héroes del Parche ${x.snap.patch.latest}.`, `Valve marks ${n} of the ${x.heroes.length} heroes of Patch ${x.snap.patch.latest} as easy.`) }; },
  },
  {
    id: 'ancient', topic: 'start',
    es: ['Destruye el Ancestro y ganas', 'El Ancestro es el edificio principal de cada base. Si cae, se acaba la partida, da igual quién mató más. Después de ganar una pelea, ve a por una torre.'],
    en: ['Destroy the Ancient to win', 'The Ancient is the main building of each base. When it falls the game is over, no matter who got more kills. After you win a fight, go for a tower.'],
    example: (x) => { const f = x.snap.game?.first.tower; return !f || f[0] < 100 ? null : { text: say(x, `La primera torre cae hacia el minuto ${clock(f[2])}, y el equipo que la tira gana el ${pct(f[4] / f[0], 'es', 0)}. ${from(x, f[0], 'pro')}`, `The first tower falls around minute ${clock(f[2])}, and the team that takes it wins ${pct(f[4] / f[0], 'en', 0)}. ${from(x, f[0], 'pro')}`) }; },
  },
  {
    id: 'tower', topic: 'start',
    es: ['No te pongas bajo su torre', 'Una torre rival hace mucho daño. Acércate solo cuando las unidades de tu oleada van delante y ella les pega a ellas. Si te pega a ti, aléjate.'],
    en: ['Stay out of their tower', 'An enemy tower hits very hard. Get close only when your creeps are in front and it is hitting them. If it starts hitting you, walk away.'],
  },
  {
    id: 'courier', topic: 'start',
    es: ['El mensajero trae tus compras', 'No vuelvas a la base por cada objeto. Compra desde donde estés y pide la entrega: el mensajero te lo lleva mientras tú sigues dando últimos golpes.'],
    en: ['The courier brings your items', 'Do not walk back to base for every item. Buy from wherever you are and ask for the delivery: the courier brings it while you keep last hitting.'],
  },
  {
    id: 'tp', topic: 'start', open: 'scroll',
    es: ['Lleva siempre un teletransporte', 'El Pergamino de Teletransporte te lleva a cualquier estructura de tu equipo: para volver a tu línea, ayudar en otra o salvar una torre. No te muevas mientras lo usas, o se cancela.'],
    en: ['Always carry a teleport', 'A Town Portal Scroll takes you to any building of your team: to go back to your lane, help in another one or save a tower. Do not move while you use it, or it is canceled.'],
  },
  {
    id: 'heal', topic: 'start',
    es: ['Cúrate sin volver a la base', 'Cada viaje a la base son oleadas que pierdes. Sal con Tango o un Bálsamo Curativo y úsalos con tiempo, antes de quedarte con poca vida.'],
    en: ['Heal without going to base', 'Every trip to base costs you creep waves. Leave with Tango or a Healing Salve and use them early, before you are low.'],
    example: (x) => { const r = find(x, (_h, b) => { const e = b.plan?.start.find((y) => y.k === 'tango' || y.k === 'flask'); return e && b.plan && { e, n: b.plan.n, pos: b.role }; }); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v.pos]}) sale de la base con ${x.items[r.v.e.k].es} en ${num(r.v.e.n, 'es')} de ${num(r.v.n, 'es')} partidas ${who(r.side).es}. Cuesta ${num(x.items[r.v.e.k].c, 'es')} de oro. Parche ${x.snap.patch.latest}.`, `${r.hero.name} (${x.pos[r.v.pos]}) leaves base with ${x.items[r.v.e.k].en} in ${num(r.v.e.n, 'en')} of ${num(r.v.n, 'en')} ${who(r.side).en} games. It costs ${num(x.items[r.v.e.k].c, 'en')} gold. Patch ${x.snap.patch.latest}.`) }; },
  },
  {
    id: 'minimap', topic: 'start',
    es: ['Mira el minimapa', 'Échale un ojo cada pocos segundos. Si el rival de tu línea desaparece, avisa a tu equipo y da un paso atrás hasta saber dónde está.'],
    en: ['Look at the minimap', 'Check it every few seconds. If your lane rival disappears, tell your team and step back until you know where they are.'],
  },
  {
    id: 'six', topic: 'start',
    es: ['Cuidado con el nivel 6', 'Al nivel 6 casi todos los héroes aprenden su definitiva, la habilidad más fuerte. Antes de pelear, mira qué nivel tiene el rival: si él ya es 6 y tú no, espera.'],
    en: ['Watch out for level 6', 'At level 6 almost every hero learns its ultimate, the strongest skill. Before you fight, look at the enemy level: if they are 6 and you are not, wait.'],
    example: (x) => { const known = x.heroes.flatMap((h) => { const b = blocks(h, x.snap, x.items, 'ranked'), o = b.builds?.[0]?.order.find((y) => y[0] === 6), a = h.ab.find((y) => y.key === 'R'); return o && a ? [o[1] === a.id && o[2] / o[3] > 0.5] : []; }), n = known.filter(Boolean).length; return known.length < x.heroes.length / 2 ? null : { text: say(x, `En ${n} de los ${known.length} héroes con datos, más de la mitad de sus partidas de 7k+ suben la definitiva justo al nivel 6. Parche ${x.snap.patch.latest}.`, `On ${n} of the ${known.length} heroes with data, more than half of their 7k+ games learn the ultimate right at level 6. Patch ${x.snap.patch.latest}.`) }; },
  },
  {
    id: 'invisible', topic: 'start',
    es: ['Contra héroes invisibles', 'Lo que no ves, no lo puedes atacar. Compra Polvo de la Revelación o pon un Guardián Centinela. Puede hacerlo cualquiera del equipo, no solo el soporte.'],
    en: ['Against invisible heroes', 'You cannot attack what you do not see. Buy Dust of Appearance or place a Sentry Ward. Anybody on the team can do it, not only the support.'],
    example: (x) => { const d = x.items.dust, w = x.items.ward_sentry; return !d || !w ? null : { text: say(x, `${d.es} cuesta ${num(d.c, 'es')} de oro y ${w.es}, ${num(w.c, 'es')}. Parche ${x.snap.patch.latest}.`, `${d.en} costs ${num(d.c, 'en')} gold and a ${w.en}, ${num(w.c, 'en')}. Patch ${x.snap.patch.latest}.`) }; },
  },
  {
    id: 'ping', topic: 'start',
    es: ['Avisa sin escribir', 'Alt y clic en el suelo o en el minimapa marca ese sitio para tu equipo. Alt y clic en una habilidad tuya dice si está lista. Un aviso a tiempo vale más que un reproche después.'],
    en: ['Warn without typing', 'Alt and click on the ground or the minimap marks that place for your team. Alt and click on one of your skills says if it is ready. A warning in time beats blaming later.'],
  },
  // How to pick.
  {
    id: 'when', topic: 'pick',
    es: ['Cuándo elegir tu héroe', 'Si varios héroes le ganan al tuyo, espera a ver al otro equipo y elígelo de los últimos. Si casi ninguno le gana claramente, puedes elegirlo pronto.'],
    en: ['When to pick your hero', 'If several heroes beat yours, wait to see the other team and pick it late. If almost none clearly beats it, you can pick it early.'],
    example: (x) => { const r = beaten(x); return r && { hero: r.hero.id, text: say(x, `A ${r.hero.name} le ${r.bad.length === 1 ? 'gana' : 'ganan'} más de lo normal ${r.bad.length} ${r.bad.length === 1 ? 'héroe' : 'héroes'}: ${names(x, r.bad)}. ${ranked(x)}`, `${r.bad.length} ${r.bad.length === 1 ? 'hero beats' : 'heroes beat'} ${r.hero.name} more than usual: ${names(x, r.bad)}. ${ranked(x)}`) }; },
  },
  {
    id: 'check', topic: 'pick', open: 'draft',
    es: ['Mira los rivales antes de cerrar', 'Antes de confirmar tu héroe, abre Selección y pon los que ya eligió el otro equipo. Si varios le ganan más de lo normal, elige otro de los tuyos.'],
    en: ['Check the enemies before you lock', 'Before you confirm your hero, open Draft and add the ones the other team already picked. If several beat yours more than usual, pick another one of yours.'],
    example: (x) => { const r = beaten(x), e = r?.bad[0], o = e && x.heroes.find((h) => h.id === e.id); return r && o ? { hero: r.hero.id, text: say(x, `Contra ${o.name}, ${r.hero.name} gana el ${pct(e.wr, 'es')} de ${num(e.n, 'es')} partidas. Contra todos gana el ${pct(r.usual, 'es')}. ${ranked(x)}`, `Against ${o.name}, ${r.hero.name} wins ${pct(e.wr, 'en')} of ${num(e.n, 'en')} games. Against everybody it wins ${pct(r.usual, 'en')}. ${ranked(x)}`) } : null; },
  },
  {
    id: 'mix', topic: 'pick',
    es: ['No repitas el daño de tu equipo', 'Si casi todo el daño de tu equipo es mágico, al rival le basta con comprar resistencia mágica. Mira qué tienen ya tus compañeros y elige a alguien que pegue distinto.'],
    en: ["Don't repeat your team's damage", 'If almost all the damage of your team is magical, the enemy only needs to buy magic resistance. See what your teammates already have and pick somebody who hits in another way.'],
    example: (x) => { const of = x.heroes.map((h) => new Set(h.ab.map((a) => a.dt))), m = of.filter((d) => d.has('Magical') && !d.has('Physical')).length, p = of.filter((d) => d.has('Physical') && !d.has('Magical')).length, two = of.filter((d) => d.has('Physical') && d.has('Magical')).length; return { text: say(x, `En el Parche ${x.snap.patch.latest}, las habilidades de ${m} héroes hacen daño mágico y no físico; las de ${p}, físico y no mágico; y las de ${two}, los dos.`, `In Patch ${x.snap.patch.latest}, the skills of ${m} heroes deal magical and no physical damage; ${p}, physical and no magical; and ${two}, both.`) }; },
  },
  {
    id: 'yourlane', topic: 'pick',
    es: ['Piensa en tu línea', 'Mira qué posición le falta a tu equipo y a quién tendrás enfrente los primeros diez minutos. El mismo héroe puede ganarle la línea a uno y perderla contra otro.'],
    en: ['Think about your lane', 'See which position your team is missing and who you will face in the first ten minutes. The same hero can win the lane against one enemy and lose it against another.'],
    example: (x) => { const r = find(x, (h, b) => { const l = foesAt(x.snap, h.id, 'ranked', b.role).filter((y) => y.n >= MIN.against).sort((p, q) => q.won - p.won); return l.length > 1 && l[0].won > l[l.length - 1].won && { pos: b.role, up: l[0], down: l[l.length - 1] }; }); if (!r) return null;
      const line = (e: { id: number; n: number; won: number }) => { const n = x.heroes.find((h) => h.id === e.id)?.name ?? ''; return say(x, `el ${pct(e.won, 'es', 0)} contra ${n} (${num(e.n, 'es')} partidas)`, `${pct(e.won, 'en', 0)} against ${n} (${num(e.n, 'en')} games)`); };
      return { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v.pos]}) va por delante en oro ${line(r.v.up)} y ${line(r.v.down)}. ${ranked(x)}`, `${r.hero.name} (${x.pos[r.v.pos]}) is ahead in gold ${line(r.v.up)} and ${line(r.v.down)}. ${ranked(x)}`) }; },
  },
  {
    id: 'stop', topic: 'pick',
    es: ['Que alguien pueda parar al rival', 'Sin aturdimientos ni otros controles, los rivales se escapan y pegan tranquilos. Si nadie de tu equipo puede parar a uno, elige a alguien que sí.'],
    en: ['Somebody has to stop them', 'Without stuns or other disables, enemies get away and hit at ease. If nobody on your team can stop one, pick somebody who can.'],
    example: (x) => { const n = x.heroes.filter((h) => controls(h).length).length; return { text: say(x, `${n} de los ${x.heroes.length} héroes del Parche ${x.snap.patch.latest} tienen al menos una habilidad de control.`, `${n} of the ${x.heroes.length} heroes of Patch ${x.snap.patch.latest} have at least one disabling skill.`) }; },
  },
  {
    id: 'yours', topic: 'pick',
    es: ['Mejor el que dominas', 'Un buen cruce suma pocos puntos, y solo si sabes usar al héroe. Entre uno que conoces bien y otro perfecto en los números que nunca has jugado, quédate con el que conoces.'],
    en: ['Better the one you know', 'A good matchup adds a few points, and only if you can play the hero. Between one you know well and a perfect one on paper that you have never played, take the one you know.'],
    example: (x) => { const l = x.heroes.flatMap((h) => edges(x.snap, h.id, 'vs').filter((e) => e.solid && e.lift > 0).map((e) => e.lift)).sort((a, b) => a - b); return l.length < 10 ? null : { text: say(x, `De los ${l.length} cruces claramente favorables que medimos, la mitad suma ${dec(100 * l[l.length >> 1], 'es')} ${one(100 * l[l.length >> 1]) ? 'punto' : 'puntos'} o menos. ${ranked(x)}`, `Of the ${l.length} clearly good matchups we measured, half ${one(100 * l[l.length >> 1]) ? 'adds' : 'add'} ${dec(100 * l[l.length >> 1], 'en')} ${one(100 * l[l.length >> 1]) ? 'point' : 'points'} or fewer. ${ranked(x)}`) }; },
  },
  {
    id: 'ready', topic: 'pick',
    es: ['Ten más de uno preparado', 'Cada héroe sale una sola vez por partida, y los equipos prohíben algunos. Lleva dos o tres listos para tu posición y no tendrás que improvisar.'],
    en: ['Have more than one ready', 'Each hero can only be in the game once, and teams ban some of them. Have two or three ready for your position and you will not have to improvise.'],
    example: (x) => { const all = x.snap.sources.pro.matches, bans = (h: Hero) => x.snap.heroes[h.id]?.ban?.[0] ?? 0, own = x.fav.flatMap((id) => x.heroes.find((h) => h.id === id && bans(h) >= 20) ?? [])[0], h = own ?? [...x.heroes].sort((a, b) => bans(b) - bans(a))[0]; return !h || all < 100 ? null : { hero: h.id, text: say(x, `Prohibieron a ${h.name} en ${num(bans(h), 'es')} de ${num(all, 'es')} partidas profesionales. Parche ${x.snap.patch.latest}.`, `${h.name} was banned in ${num(bans(h), 'en')} of ${num(all, 'en')} pro games. Patch ${x.snap.patch.latest}.`) }; },
  },
  {
    id: 'lasthit', topic: 'lane',
    es: ['Último golpe', 'El oro de cada unidad de la oleada se lo lleva quien da el golpe que la mata. Espera a que le quede poca vida y pega una sola vez.'],
    en: ['Last hit', "A creep's gold goes to whoever lands the killing blow. Wait until it is almost dead and hit it once."],
    example: (x) => { const r = laneOf(x); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v[0]]}) suele llevar ${dec(r.v[1].lh[1], 'es')} ${one(r.v[1].lh[1]) ? 'último golpe' : 'últimos golpes'} al minuto 10. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`, `${r.hero.name} (${x.pos[r.v[0]]}) usually has ${dec(r.v[1].lh[1], 'en')} ${one(r.v[1].lh[1]) ? 'last hit' : 'last hits'} at minute 10. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`) }; },
  },
  {
    id: 'deny', topic: 'lane',
    es: ['Denegar', 'Cuando a una unidad de tu propia oleada le queda poca vida, puedes matarla tú. El rival recibe menos experiencia y pierde ese último golpe.'],
    en: ['Deny', "When one of your own creeps is low, you can kill it yourself. The enemy gets less experience and loses that last hit."],
    example: (x) => { const r = laneOf(x); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v[0]]}) suele denegar ${dec(r.v[1].dn[1], 'es')} ${one(r.v[1].dn[1]) ? 'unidad' : 'unidades'} de su oleada hasta el minuto 10. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`, `${r.hero.name} (${x.pos[r.v[0]]}) usually denies ${dec(r.v[1].dn[1], 'en')} ${one(r.v[1].dn[1]) ? 'creep' : 'creeps'} by minute 10. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`) }; },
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
    es: ['Ganar la línea', 'En esta app, una línea está ganada si al minuto 10 le sacas más de 150 de oro a tu rival de línea. Con menos diferencia, empatada. No cuenta quién mató más.'],
    en: ['Winning the lane', 'In this app, a lane is won if you are more than 150 gold ahead of your lane rival at minute 10. With less than that it is even. Kills are not what counts.'],
    example: (x) => { const r = laneOf(x); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v[0]]}) acabó por delante, aunque fuera por poco, en ${num(r.v[1].won, 'es')} de ${num(r.v[1].n, 'es')} líneas. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`, `${r.hero.name} (${x.pos[r.v[0]]}) ended ahead, even by a little, in ${num(r.v[1].won, 'en')} of ${num(r.v[1].n, 'en')} lanes. ${fromLane(x, r.v[1].n, r.v[2], r.side)}`) }; },
  },
  {
    id: 'aggro', topic: 'lane',
    es: ['Atraer a la oleada', 'Si ordenas atacar a un héroe rival con su oleada cerca, las unidades van por ti. Sirve para acercar la línea a tu lado y dar últimos golpes con menos riesgo.'],
    en: ['Drawing creeps', 'If you order an attack on an enemy hero with their creeps nearby, the creeps come for you. Use it to bring the lane closer to your side and last hit with less risk.'],
  },
  {
    id: 'stand', topic: 'place',
    es: ['Antes de pelear, colócate', 'Hazte tres preguntas: quién puede llegar hasta ti, quién te protege y por dónde sales. Si no ves a los cinco rivales, quédate más atrás. Cada guía de héroe dice su sitio, en «Cómo colocarte».'],
    en: ['Take your place before a fight', "Ask yourself three things: who can reach you, who protects you and how you get out. If you can't see all five enemies, stay further back. Every hero guide says its place, in \"Where to stand\"."],
  },
  {
    id: 'ranged', topic: 'place',
    es: ['Si atacas a distancia', 'Quédate al límite de tu alcance, detrás de quien aguanta. Ataca al rival más cercano que puedas sin riesgo, no al más débil del fondo. Si alguien viene a por ti, retrocede primero y ataca después.'],
    en: ['If you attack from range', 'Stay at the edge of your range, behind whoever can take hits. Attack the closest enemy you can hit safely, not the weakest one at the back. If somebody comes for you, step back first and attack after.'],
    example: (x) => { const far = x.heroes.filter((h) => !h.melee), r = find(x, (h) => !h.melee && { range: h.range, at: far.filter((o) => o.range < h.range).length }); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} ataca desde ${num(r.v.range, 'es')} al nivel 1. De los otros ${far.length - 1} héroes a distancia, ${r.v.at} ${r.v.at === 1 ? 'ataca' : 'atacan'} desde más cerca. Parche ${x.snap.patch.latest}.`, `${r.hero.name} attacks from ${num(r.v.range, 'en')} at level 1. Of the other ${far.length - 1} ranged heroes, ${r.v.at} ${r.v.at === 1 ? 'attacks' : 'attack'} from closer. Patch ${x.snap.patch.latest}.`) }; },
  },
  {
    id: 'melee', topic: 'place',
    es: ['Si atacas cuerpo a cuerpo', 'Tienes que llegar hasta el rival, así que importa el momento. Si aguantas mucho, ve delante. Si no, espera a que gasten sus controles y entra por un lado. Antes de entrar, decide cómo vas a salir.'],
    en: ['If you attack in melee', 'You have to reach the enemy, so the moment matters. If you are tough, go in front. If not, wait until they spend their disables and go in from the side. Before you go in, decide how you will get out.'],
    example: (x) => { const r = fallen(x); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v.pos]}) muere ${dec(r.v.f.won, 'es')} ${one(r.v.f.won) ? 'vez' : 'veces'} por partida cuando gana y ${dec(r.v.f.lost, 'es')} cuando pierde. ${from(x, r.v.f.n, r.side)}`, `${r.hero.name} (${x.pos[r.v.pos]}) dies ${dec(r.v.f.won, 'en')} ${one(r.v.f.won) ? 'time' : 'times'} a game when it wins and ${dec(r.v.f.lost, 'en')} when it loses. ${from(x, r.v.f.n, r.side)}`) }; },
  },
  {
    id: 'fragile', topic: 'place',
    es: ['Si tu héroe es frágil', 'Que no te vean es tu mejor defensa. Asómate solo para usar algo y vuelve atrás. Si gastas tu habilidad de escape para entrar, ya no la tienes para salir: guárdala para el final.'],
    en: ['If your hero is fragile', "Not being seen is your best defense. Come out only to use something, then go back. If you spend your escape skill to go in, you don't have it to get out: keep it for the end."],
    example: (x) => { const r = x.notes && find(x, (h) => { const k = holdOf(x.notes!, h); return k && k !== 'mana' && k.band === 'low' && k.at > 1 && k; }); return r ? { hero: r.hero.id, text: say(x, `${r.hero.name} con nivel ${LEVEL} y sin objetos: solo ${r.v.at} de los otros ${r.v.of} héroes aguantan menos ataques. Parche ${x.snap.patch.latest}.`, `${r.hero.name} at level ${LEVEL} with no items: only ${r.v.at} of the other ${r.v.of} heroes hold fewer attacks. Patch ${x.snap.patch.latest}.`) } : null; },
  },
  {
    id: 'stack', topic: 'map', open: 'camps', timed: true,
    es: ['Apilar campamentos', 'Un campamento de neutrales se llena cada minuto si está vacío. Si los sacas de su sitio justo antes, aparece otro grupo y luego hay el doble para farmear.'],
    en: ['Stacking camps', 'A neutral camp fills every minute if it is empty. Pull the creeps out just before that and a second group appears, so there is twice as much to farm later.'],
    example: (x) => { const r = farmOf(x, (f) => f.stacks >= 1); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v[0]]}) suele apilar ${dec(r.v[1].stacks, 'es')} ${one(r.v[1].stacks) ? 'campamento' : 'campamentos'} por partida. ${from(x, r.v[1].n, r.side)}`, `${r.hero.name} (${x.pos[r.v[0]]}) usually stacks ${dec(r.v[1].stacks, 'en')} ${one(r.v[1].stacks) ? 'camp' : 'camps'} per game. ${from(x, r.v[1].n, r.side)}`) }; },
  },
  {
    id: 'neutral', topic: 'map', open: 'neutral',
    es: ['Objetos neutrales', 'Los campamentos de la jungla sueltan Neutralita. Con ella fabricas un objeto que no se compra con oro. Hay cuatro niveles, desde el 0:00, el 15:00, el 30:00 y el 50:00, y se hacen en orden.'],
    en: ['Neutral items', 'Jungle camps drop Madstone. With it you craft an item that gold does not buy. There are four tiers, from 0:00, 15:00, 30:00 and 50:00, and you craft them in order.'],
    example: crafts,
  },
  {
    id: 'runes', topic: 'map', open: 'goals', timed: true,
    es: ['Runas', 'De recompensa: al 0:00 y cada 4 minutos. De agua: al 2:00 y al 4:00. De poder: desde el 6:00, cada 2 minutos. Los santuarios de sabiduría se activan cada 7 minutos.'],
    en: ['Runes', 'Bounty: at 0:00 and every 4 minutes. Water: at 2:00 and 4:00. Power: from 6:00, every 2 minutes. Shrines of Wisdom activate every 7 minutes.'], example: checked,
  },
  {
    id: 'roshan', topic: 'map', open: 'goals', timed: true,
    es: ['Roshan', 'Al morir deja el Aegis, que te revive una vez. Vuelve entre 8 y 11 minutos después de su primera muerte. Cada muerte le quita 1 minuto a esa espera, hasta quedar entre 5 y 8.'],
    en: ['Roshan', 'He drops the Aegis, which revives you once. He comes back 8 to 11 minutes after his first death. Every death takes 1 minute off that wait, down to 5 to 8.'],
    example: objective('roshan', 'El primer Roshan', 'The first Roshan'),
  },
  {
    id: 'tormentor', topic: 'map', open: 'goals', timed: true,
    es: ['Tormentor', 'Aparece en el minuto 15 y vuelve 10 minutos después de caer. Devuelve parte del daño que recibe. Desde la segunda vez suelta un Fragmento de Aghanim.'],
    en: ['Tormentor', "It appears at minute 15 and comes back 10 minutes after it falls. It reflects part of the damage it takes. From the second time on it drops an Aghanim's Shard."],
    example: objective('tormentor', 'El primer Tormentor', 'The first Tormentor'),
  },
  {
    id: 'wards', topic: 'map', open: 'map',
    es: ['Observador y centinela', 'El guardián observador te deja ver una zona. El centinela descubre lo invisible, también los observadores del rival.'],
    en: ['Observer and sentry', "An observer ward lets you see an area. A sentry ward reveals what is invisible, including the enemy's observers."],
    example: (x) => { const r = find(x, (_h, b) => b.sight && b.sight.obs >= 3 && { ...b.sight, pos: b.role }); return r && { hero: r.hero.id, text: say(x, `Con ${r.hero.name} (${x.pos[r.v.pos]}) se ponen ${dec(r.v.obs, 'es')} observadores y ${dec(r.v.sen, 'es')} ${one(r.v.sen) ? 'centinela' : 'centinelas'} por partida. ${from(x, r.v.n, r.side)}`, `With ${r.hero.name} (${x.pos[r.v.pos]}), players place ${dec(r.v.obs, 'en')} observers and ${dec(r.v.sen, 'en')} ${one(r.v.sen) ? 'sentry' : 'sentries'} per game. ${from(x, r.v.n, r.side)}`) }; },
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
    example: (x) => { const r = find(x, (h) => { const k = controls(h).filter((y) => y.secs >= 1); return k.length > 1 && k.sort((a, b) => b.secs - a.secs).slice(0, 2); }); const l = (lang: 'es' | 'en') => r!.v.map((k) => `${k.a[lang]}, ${dec(k.secs, lang, 2)} s`).join(lang === 'es' ? ', y ' : ', and '), sum = (lang: 'es' | 'en') => dec(r!.v.reduce((a, k) => a + k.secs, 0), lang, 2); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} tiene dos al nivel máximo: ${l('es')}. Uno detrás de otro son ${sum('es')} s; a la vez, solo ${dec(r.v[0].secs, 'es', 2)}. Parche ${x.snap.patch.latest}.`, `${r.hero.name} has two at max level: ${l('en')}. One after the other they last ${sum('en')} s; at the same time, only ${dec(r.v[0].secs, 'en', 2)}. Patch ${x.snap.patch.latest}.`) }; },
  },
  {
    id: 'spike', topic: 'fight',
    es: ['Momento fuerte', 'Cada héroe tiene momentos en que pega más de lo normal, casi siempre al terminar un objeto clave. Busca pelear entonces y evita pelear justo antes.'],
    en: ['Power spike', 'Every hero has moments of extra strength, usually right after finishing a key item. Look for fights then, and avoid them just before.'],
    example: (x) => { const r = find(x, (_h, b) => { const p = b.plan; const e = p?.core.find((y) => !y.into); return p && e && { e, n: p.n, pos: b.role }; }); return r && { hero: r.hero.id, text: say(x, `${r.hero.name} (${x.pos[r.v.pos]}) termina ${x.items[r.v.e.k].es} hacia el minuto ${clock(r.v.e.at)}: lo compraron en ${num(r.v.e.n, 'es')} de ${num(r.v.n, 'es')} partidas ${who(r.side).es}. Parche ${x.snap.patch.latest}.`, `${r.hero.name} (${x.pos[r.v.pos]}) finishes ${x.items[r.v.e.k].en} around minute ${clock(r.v.e.at)}: bought in ${num(r.v.e.n, 'en')} of ${num(r.v.n, 'en')} ${who(r.side).en} games. Patch ${x.snap.patch.latest}.`) }; },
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
    example: (x) => { const r = find(x, (h) => edges(x.snap, h.id, 'vs').find((e) => e.solid && e.lift < 0)); const o = r && x.heroes.find((h) => h.id === r.v.id), all = total((r && x.snap.heroes[r.hero.id]?.br) || undefined); return r && o ? { hero: r.hero.id, text: say(x, `${r.hero.name} gana el ${pct(r.v.wr, 'es')} de ${num(r.v.n, 'es')} partidas contra ${o.name}. Contra todos gana el ${pct(all[1] / all[0], 'es')} de ${num(all[0], 'es')}. Contando lo que gana cada uno, son ${pts(r.v.lift, 'es')} puntos. ${ranked(x)}`, `${r.hero.name} wins ${pct(r.v.wr, 'en')} of ${num(r.v.n, 'en')} games against ${o.name}. Against everybody it wins ${pct(all[1] / all[0], 'en')} of ${num(all[0], 'en')}. Taking into account how much each one wins, that is ${pts(r.v.lift, 'en')} points. ${ranked(x)}`) } : null; },
  },
  {
    id: 'sample', topic: 'data',
    es: ['Por qué ves las partidas', 'Con 10 partidas, ganar 7 puede ser suerte. Con 10.000, ganar 7.000 no lo es. Por eso cada número lleva sus partidas y, si son pocas, no lo mostramos.'],
    en: ['Why you see the games', 'With 10 games, winning 7 can be luck. With 10,000, winning 7,000 is not. That is why every number shows its games, and with too few we show nothing.'],
    example: (x) => ({ text: say(x, `Ahora mismo contamos ${num(x.snap.sources.ranked.matches, 'es')} partidas de 7k+ y ${num(x.snap.sources.pro.matches, 'es')} profesionales del Parche ${x.snap.patch.latest}.`, `Right now we count ${num(x.snap.sources.ranked.matches, 'en')} 7k+ and ${num(x.snap.sources.pro.matches, 'en')} pro games of Patch ${x.snap.patch.latest}.`) }),
  },
];
/** The order of the front page: every topic spread over the whole round, so two tips in a row are about different things. */
export const DECK: Card[] = TOPICS.flatMap((k) => CARDS.filter((x) => x.topic === k).map((card, i, all) => ({ card, at: i / all.length }))).sort((a, b) => a.at - b.at).map((x) => x.card);
/** Another card each day, the same for everybody, and another one each `turn`. */
export const cardOfDay = (now: number, turn = 0) => DECK[(Math.floor(now / 86_400_000) + turn) % DECK.length];
