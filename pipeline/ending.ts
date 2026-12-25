/** How a match ended for each player: kills, deaths, assists, last hits, what they carried, when they were picked and what they started with. Since December 25 2026. */

/** What OpenDota says of one player at the end. */
export interface Ended {
  kills?: number | null; deaths?: number | null; assists?: number | null; last_hits?: number | null; net_worth?: number | null; aghanims_scepter?: number | null; aghanims_shard?: number | null; moonshard?: number | null;
  item_0?: number | null; item_1?: number | null; item_2?: number | null; item_3?: number | null; item_4?: number | null; item_5?: number | null; purchase_log?: { key: string; time: number }[] | null;
}
/** The same, read. `pick`: 0 to 9 in the order of the draft, or -1 when it isn't known. `bag`: Valve's numbers of the items in the six slots. `extra`: 1 Scepter, 2 Shard, 4 Moon Shard, added up. `start`: what was bought before the horn, "branches*2,tango". */
export interface End { k: number; d: number; a: number; cs: number; nw: number; pick: number; bag: number[]; extra: number; start: string }

/** Free, or not something anybody chooses to start with. */
const FREE = /^(recipe_|tpscroll$|ward_observer$)/;
/** What was bought up to 0:00, each item with how many when there is more than one, always in the same order. */
export function starting(log: { key: string; time: number }[]): string {
  const n = new Map<string, number>(); for (const b of log) if (b.time <= 0 && !FREE.test(b.key)) n.set(b.key, (n.get(b.key) ?? 0) + 1);
  return [...n].sort((a, b) => a[0].localeCompare(b[0])).map(([k, x]) => (x > 1 ? `${k}*${x}` : k)).join(',');
}
/** The place of each hero in the draft. Empty unless it names exactly the ten who played: a repeated or missing pick would move the rest. */
export function drafted(list: { is_pick: boolean; hero_id: number; order: number }[] | null | undefined, heroes: number[]): Map<number, number> {
  const p = (list ?? []).filter((x) => x.is_pick).sort((a, b) => a.order - b.order).map((x) => x.hero_id); return p.length === 10 && new Set(p).size === 10 && heroes.length === 10 && heroes.every((h) => p.includes(h)) ? new Map(p.map((h, i) => [h, i])) : new Map();
}
/** One short text per player. Null when OpenDota doesn't say how it ended. */
export function ended(p: Ended, pick = -1): string | null {
  if (p.kills == null || p.deaths == null || p.assists == null || p.last_hits == null || p.item_0 == null) return null;
  const bag = [p.item_0, p.item_1, p.item_2, p.item_3, p.item_4, p.item_5].filter((x) => x), extra = (p.aghanims_scepter ? 1 : 0) + (p.aghanims_shard ? 2 : 0) + (p.moonshard ? 4 : 0);
  return [p.kills, p.deaths, p.assists, p.last_hits, p.net_worth ?? 0, pick, bag.join('.'), extra, starting(p.purchase_log ?? [])].join('|');
}
export function readEnd(text: string): End {
  const [k, d, a, cs, nw, pick, bag, extra, start] = text.split('|'); return { k: +k, d: +d, a: +a, cs: +cs, nw: +nw, pick: +pick, bag: bag ? bag.split('.').map(Number) : [], extra: +extra, start };
}
/** The three moments of a draft. Ranked: two of each team, two more, and the last one. Captains Mode: one of each team, three more, and the last one. */
export const phaseOfPick = (pick: number, pro: boolean) => (pick < 0 ? -1 : pro ? (pick < 2 ? 0 : pick < 8 ? 1 : 2) : pick < 4 ? 0 : pick < 8 ? 1 : 2);
