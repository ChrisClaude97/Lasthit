import { MIN } from '../config';
import type { Aim, Rival } from '../build';
import { aims } from '../build';
import { gamesAt, type Side } from '../pick';
import { heroById, items, useStore } from '../store';
import type { Hero } from '../types';
import { clock, dec, gap, num, pct } from '../ui';
import type { Do } from './Todo';

/** Each goal of a position said in words, with the number it comes from and its games. */
export function useAims(hero: Hero, side: Side, pos: number, them: Rival[] = []): Do[] {
  const { t, lang, snap } = useStore(), w = t.ro.aim, n = (x: number) => num(x, lang), p = (x: number) => pct(x, lang, 0), all = gamesAt(snap, hero.id, side, pos), item = (k: string) => items[k]?.[lang] ?? k, who = (id: number) => heroById.get(id)!.name;
  const list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} ${lang === 'es' ? 'y' : 'and'} ${l[l.length - 1]}` : l[0]), goods = (l: [string, number][], full = false) => list(l.map(([k, v]) => (full ? `${item(k)} (${p(v)})` : item(k))));
  const say = (a: Aim): Do => {
    switch (a.k) {
      case 'hits': return { what: w.hits(n(a.v)), why: w.hitsWhy(a.n < all ? t.pv.less.lane(n(a.n), n(all)) : t.ro.games(n(a.n))) };
      case 'big': return { what: w.big(item(a.item), clock(a.at)), why: `${w.bigWhy(n(a.took), n(a.n))}${a.n < all ? t.pv.less.big(n(all - a.n)) : ''}` };
      case 'towers': return { what: w.towers, why: w.towersWhy(n(Math.round(a.v / 100) * 100), n(a.n)) };
      case 'fights': return { what: w.fights(p(a.v)), why: w.fightsWhy(n(a.n)) };
      case 'camps': return { what: w.camps(p(a.v)), why: w.campsWhy(n(a.n)) };
      case 'ward': return { what: a.at === null || a.at < 0 ? w.wardSoon : w.ward(clock(a.at)), why: w.wardWhy(dec(a.obs, lang), dec(a.sen, lang), n(a.n)) };
      case 'stack': return { what: w.stack(dec(a.v, lang)), why: w.stackWhy(n(a.n)) };
      case 'kit': return { what: w.kit(goods(a.items)), why: w.kitWhy(list(a.items.map(([, v]) => p(v))), n(a.n)) };
      case 'lane': return { what: (Math.abs(a.gold) < 150 ? w.laneEven : a.gold > 0 ? w.laneGood : w.laneBad)(who(a.foe)), why: w.laneWhy(gap(a.gold, lang), p(a.won), n(a.n)) };
      case 'laneFew': return { what: w.laneFew(who(a.foe)), why: w.laneFewWhy(MIN.laneVs) };
      case 'before': return { what: w.before(clock(a.at)), why: w.beforeWhy(who(a.foe), item(a.item), n(a.n)) };
      case 'block': return { what: w.block(who(a.foe)), why: w.blockWhy(p(a.v), n(a.n)) };
      case 'unseen': return { what: w.unseen(list(a.foes.map(who))), why: w.unseenWhy(goods(a.items, true), n(a.n)) };
    }
  };
  return aims(snap, hero, side, pos, them, heroById, items).map(say);
}
