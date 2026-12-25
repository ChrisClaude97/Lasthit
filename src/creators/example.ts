/** The example every creator sees before writing: a whole guide, as long and as concrete as a good one. The build is the one of the data, the explanation is LastHit's own, and every page that shows it says EXAMPLE. No React here, so tests can read it. */
import type { Build } from '../creators';
import { tiersOf } from '../neutral';
import { teachOf } from '../teach';
import type { Hero, Item, Lang, Notes, Snapshot } from '../types';
import { dataBuild } from './fromData';

export const EXAMPLE = { hero: 2, pos: 3 };
export interface Sample { title: string; body: string; build: Build; words: number; /** As the editor and the server count them: spaces included. */ letters: number }
export function exampleGuide(snap: Snapshot, notes: Notes, hero: Hero, items: Record<string, Item>, lang: Lang): Sample | null {
  const from = dataBuild(snap, hero, items, EXAMPLE.pos, tiersOf(notes)), ab = (k: string) => hero.ab.find((a) => a.key === k), [q, w, e, r] = ['Q', 'W', 'E', 'R'].map((k) => ab(k)?.[lang] ?? k), it = (k: string) => items[k]?.[lang] ?? k; if (!from) return null;
  // How much the ultimate hits, as Valve's file says it today.
  const hit = teachOf(notes, hero, snap.patch.latest)?.s[ab('R')?.code ?? '']?.x?.find((x) => x[0] === 'Damage')?.[2].split(' / ') ?? [], es = lang === 'es', cut = hit.length === 3 ? (es ? ` Hace ${hit[0]} de daño al nivel 6 y ${hit[2]} al máximo: si le queda menos vida que eso, muere.` : ` It deals ${hit[0]} damage at level 6 and ${hit[2]} at the top: anybody with less health than that dies.`) : '';
  const body = (es ? [
    `Para quién es. Axe en la línea difícil, cuando tu equipo necesita a alguien que empiece las peleas. Si ya tienes otro iniciador, mejor juega otra cosa.`,
    `Línea. ${e} salta cuando te atacan, así que pelea cerca de los súbditos: cuantos más te pegan, más daño devuelves. Lanza ${w} cuando el rival no tenga un súbdito a punto de morir, porque el efecto termina antes si mata algo.`,
    `Primer objetivo. ${it('blink')}. Con ella caes encima del rival y usas ${q} antes de que se vaya. Hasta tenerla, no empieces peleas de lejos: te ven venir.`,
    `Peleas. Entra, usa ${q} sobre los que más daño hacen y deja que te peguen. Guarda ${r} para rematar.${cut} Si mata a un héroe, la tienes lista otra vez al momento.`,
    `Cuándo no. Si el rival guarda dos controles para ti, no entres primero. Espera a que los gasten en otro, o entra cuando falte uno de ellos.`,
  ] : [
    `Who it is for. Axe in the off lane, when your team needs somebody to start the fights. If you already have another initiator, play something else.`,
    `Lane. ${e} goes off when you are attacked, so fight near the creeps: the more of them hit you, the more damage you give back. Cast ${w} when the enemy has no creep about to die, because the effect ends early if they kill something.`,
    `First goal. ${it('blink')}. With it you land on the enemy and use ${q} before they leave. Until you have it, don't start fights from afar: they see you coming.`,
    `Fights. Go in, use ${q} on the ones who deal the most damage and let them hit you. Keep ${r} to finish.${cut} If it kills a hero, it is ready again at once.`,
    `When not to. If the enemy keeps two disables for you, don't go in first. Wait until they use them on somebody else, or go in when one of them is missing.`,
  ]).join('\n\n');
  const say = es ? { shard: 'Con él, la entrada también les pone el daño con el tiempo. Cómpralo cuando ya tengas con qué entrar.', scepter: 'Solo si te pegan varios con ataques normales. Contra magia, otra cosa va antes.', bkb: 'Si te sujetan con magia nada más entrar, cómprala antes que otro objeto de vida.', shiva: 'Contra dos o más que pegan con ataques: armadura para ti y ellos pegan más lento.' }
    : { shard: 'With it, going in also puts the damage over time on them. Buy it once you have a way to go in.', scepter: 'Only when several of them hit you with plain attacks. Against magic, something else goes first.', bkb: 'If magic holds you as soon as you go in, buy it before another health item.', shiva: 'Against two or more who hit with attacks: armor for you, and they attack more slowly.' };
  const build: Build = { ...from.build, aghs: { shard: { buy: 'yes', why: say.shard }, scepter: { buy: 'some', why: say.scepter } }, swaps: ([['black_king_bar', 'magic', say.bkb], ['shivas_guard', 'phys', say.shiva]] as const).filter(([k]) => items[k]).map(([x, vs, why]) => ({ k: 'item' as const, x, vs: [vs], why })) };
  return { title: es ? 'Axe: entra primero y que nadie se vaya' : 'Axe: go in first and let nobody leave', body, build, words: body.split(/\s+/).length, letters: body.length };
}
