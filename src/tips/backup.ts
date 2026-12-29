/** With too few games of a hero in a position the numbers say nothing. Then what counts is a guide somebody wrote: the one of the person, or else the most liked one of a creator, of this patch only. */
import { useMemo } from 'react';
import { useLoad, useServer, type Guide, type GuideCard } from '../creators/api';
import type { Phase } from '../creators';

export interface Backup { by: string; mine: boolean; items: Record<Phase, string[]> }
/** `hero` 0: nothing to look for. */
export function useBackup(hero: number, pos: number): Backup | null {
  const { me } = useServer(), l = useLoad<{ list: GuideCard[] }>(hero && pos ? `/api/guides?now=1&hero=${hero}&pos=${pos}` : null).data?.list, pick = l && (l.find((x) => x.by.name === me?.name) ?? l[0]), g = useLoad<Guide>(pick ? `/api/guides/${pick.id}` : null).data;
  return useMemo(() => (hero && pick && g?.id === pick.id && g.build ? { by: pick.by.name, mine: pick.by.name === me?.name, items: g.build.items } : null), [hero, pick, g, me?.name]);
}
