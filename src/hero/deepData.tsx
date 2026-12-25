/** Brings the small file of one hero (src/deep.ts) when a page of it is opened, once. The ones next to the page are used while they are as new as the numbers on the screen; if not, the published ones. */
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { DATA_URL } from '../config';
import { deepAt } from '../data/bundle';
import type { Deep, DeepRole } from '../deep';
import { deepText } from '../deepText';
import { useStore } from '../store';
import type { Hero } from '../types';
import { c, Chip, day, Tx } from '../ui';
import { useHero } from './shared';

const had = new Map<string, Deep>(), coming = new Map<string, Promise<Deep>>();
const read = async (url: string): Promise<Deep> => { const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json(); };
function bring(id: number, now: number, patch: string) {
  const key = `${id}.${now}`, going = coming.get(key); if (going) return going;
  const here = deepAt(), site = here && `${here.base}/${id}.json`, out = `${DATA_URL}deep/${id}.json`, order = here && here.at >= now ? [site!, out] : [out, ...(site ? [site] : [])];
  const p = (async () => { let last: unknown; for (const u of order) try { const d = await read(u); if (d.id === id && d.patch === patch) { had.set(key, d); return d; } } catch (e) { last = e; } throw last ?? new Error('none'); })();
  coming.set(key, p); p.catch(() => coming.delete(key)); return p;
}
export function useDeep(hero: Hero) {
  const { snap } = useStore(), now = snap.generatedAt, key = `${hero.id}.${now}`, [, set] = useState(0), [bad, setBad] = useState(''), d = had.get(key) ?? null;
  useEffect(() => { let on = true; if (!had.has(key) && bad !== key) bring(hero.id, now, snap.patch.id).then(() => on && set((x) => x + 1), () => on && setBad(key)); return () => { on = false; }; }, [key, bad]);
  return { d, bad: !d && bad === key, again: () => setBad('') };
}
/** While it comes, or when it doesn't. Once here, its content, and its date if it isn't the one of the rest of the page. */
export function WithDeep({ hero, children }: { hero: Hero; children: (x: DeepRole | undefined, d: Deep) => ReactNode }) {
  const { side, role, lang, snap } = useHero(hero), { d, bad, again } = useDeep(hero), w = deepText[lang];
  if (!d) return <View testID="deep-wait" style={{ gap: 8 }}><Tx color={c.dim}>{bad ? w.lost : w.load}</Tx>{bad ? <View style={{ flexDirection: 'row' }}><Chip label={w.again} onPress={again} /></View> : null}</View>;
  return <>{children(d[side][role], d)}{Math.abs(d.at - snap.generatedAt) > 3600 ? <Tx size={13} color={c.dim}>{w.other(day(d.at, lang))}</Tx> : null}</>;
}
