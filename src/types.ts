export type Lang = 'es' | 'en';
/** [games, wins] */
export type Tally = [number, number];
export type Effect = 'stun' | 'root' | 'hex' | 'silence' | 'sleep' | 'fear' | 'taunt' | 'leash' | 'disarm' | 'banish' | 'hold' | 'trap' | 'pull';
export type Purpose =
  | 'immune' | 'dispel' | 'strongDispel' | 'reflect' | 'sight' | 'magicShield' | 'physImmune' | 'antiHeal' | 'pierce' | 'noPassives' | 'silence' | 'lock' | 'purge';

export interface Ability {
  key: 'Q' | 'W' | 'E' | 'R'; id: number; /** The game's own name for it. */ code: string; en: string; es: string;
  cd: string | string[] | null; mc: string | string[] | null;
  /** How it is cast. */ t: 'passive' | 'unit' | 'point' | 'none';
  foe?: boolean; ch?: boolean; dt?: 'Magical' | 'Physical' | 'Pure';
  /** Goes through debuff immunity (Black King Bar). */ bkb?: boolean;
  /** Dispellable: yes, no, strong dispel only. */ dis?: 'y' | 'n' | 's';
  rng?: number[]; cp?: number;
  ctl?: { e: Effect; s: number[]; max?: boolean };
  inv?: boolean; eva?: boolean;
  /** Invoker's spells: the three orbs that make it. */ orbs?: string;
  /** The hero has it from the start: no points go into it. */ own?: true;
}
export interface Hero {
  id: number; key: string; name: string; attr: 'str' | 'agi' | 'int' | 'all'; range: number; melee: boolean; cx: 1 | 2 | 3;
  roles: [string, number][]; ab: Ability[]; /** Skills that take no place among the four: the ten Invoker makes with his orbs. */ more?: Ability[]; tal: { id: number; code: string; en: string; es: string; /** It names a skill outside the four main ones: that skill's code, or `innate`. */ icon?: string }[][];
}
export interface Item { en: string; es: string; c: number; of: string[]; k: 'b' | 'i' | 'c'; cd?: number }
export interface StaticData { /** Fingerprint of the file. */ v?: string; patch: string; heroes: Hero[]; items: Record<string, Item>; purposes: Record<Purpose, string[]> }

export interface Lane {
  n: number; won: number;
  /** Medians at minute 5 and 10. */ lh: [number, number]; dn: [number, number]; gold10: number; xp10: number;
  /** enemy hero id -> [games, lanes won, mean gold gap at 10, mean xp gap at 10] */ vs: Record<string, [number, number, number, number]>;
}
export interface Farm {
  n: number;
  /** Medians at minutes 5, 10, 15, 20, 25, 30; null when too few games got there. */ lh: (number | null)[]; gold: (number | null)[];
  gpm: number; xpm: number; stacks: number; neutrals: number;
  /** Share of gold by source. */ src: Record<string, number>;
}
/** What is in front: an enemy hero's id, or a kind of lane ('far': only ranged rivals, 'near': only melee, 'mix': one of each) or team ('magic': 3 or more heroes of magical damage, 'phys': 4 or more of physical).
 * [what, games with it, of those with this choice, the usual share in games like those] */
export type When = [number | 'far' | 'near' | 'mix' | 'magic' | 'phys', number, number, number];
/** One choice: games with it, wins with it, and what makes it clearly more or less common. */
export interface Variant { k: number; w: number; vs?: When[] }
export interface Variants {
  /** The hero's games in this sample. */ n: number; /** Enemies with the minimum of games: in its lane, and on the other team. */ met: [number, number];
  first: { n: number; l: (Variant & { id: number })[] };
  /** `at`: points in Q, W and E at level 9. */ order: { n: number; l: (Variant & { at: string })[] };
  /** `at`: median second. */ items: { n: number; l: (Variant & { id: string; at: number })[] };
  /** Levels 10, 15, 20 and 25. n 0: the talents were replaced since. */ tal: { n: number; l: (Variant & { id: number })[] }[];
}
export interface HeroData {
  br: Record<string, Tally>; pos?: [number, number, number][]; ban?: [number, number];
  /** [item, buyers, wins, median second, games where it was a starting item] */
  items?: { n: number; w: number; list: [string, number, number, number, number][] };
  /** order: [level, ability, games that took it here, games that got here] */
  skills?: { n: number; w: number; tot: number; order: [number, number, number, number][] }[];
  tal?: Record<string, Tally>; vs?: Record<string, Tally>; al?: Record<string, Tally>;
  lane?: Record<string, Lane>; farm?: Record<string, Farm>;
  /** The first expensive item in each position: games with one, and [item, games that started with it, second it came: 25th of every hundred, middle, 75th], most common first. */ big?: Record<string, { n: number; l: [string, number, number, number, number][] }>;
  obj?: { n: number; tower: number; towers: number; rosh: number; fights: number };
  sight?: { n: number; obs: number; sen: number; first: number | null; spots: Spot[]; /** Wards per phase when only the busiest spots are kept. */ all?: number[] };
  /** Share of hero damage by ability or item code, and by plain attacks. */
  dmg?: { n: number; by: [string, number][] };
  /** Ranked wins by match length: [from minute, games, wins] */ len?: [number, number, number][];
  /** The same blocks from ranked matches read whole. Never added to the pro ones above. */ rk?: RankedHero;
  /** What changes with the enemy, from ranked matches read whole, and apart from the pro matches of this patch. */ var?: Variants; pvar?: Variants;
}
/** What a page says of a hero, whoever played the games. */
export type HeroBlocks = Pick<HeroData, 'pos' | 'items' | 'skills' | 'tal' | 'lane' | 'farm' | 'big' | 'obj' | 'sight' | 'dmg'>;
export type RankedHero = HeroBlocks & { /** Its ranked games read whole. */ n: number };
/** What is normal in one position: 25th, middle and 75th of every hundred. `dead`: [games, deaths a game until 10:00, until 25:00, later]. `falls`: deaths a game in all, the only thing pro games say. `wards`: observers and sentries a game. */
export interface Norm { n: number; lh10: [number, number, number]; gpm: [number, number, number]; dead?: [number, number, number, number]; falls?: number; wards: [number, number] }
/** Position 1 to 5; for ranked games also the medal, 1 to 8, or `all`. */
export interface Norms { /** The first expensive item in each position, with all heroes and medals together: games with one, second it came (25th of every hundred, middle, 75th), and the same for the ones that started with each item. */ first?: Record<string, { n: number; at: [number, number, number]; l: [string, number, number, number, number][] }>;
  ranked?: Record<string, Record<string, Norm>>; pro: Record<string, Norm> }
/** [phase 0-2, x 0-100, y 0-100 from Radiant corner, wards] */
export type Spot = [number, number, number, number];
/** What Valve changed on a hero between the older patch and the current one. */
export interface Changes {
  /** Main abilities. */ ab: string[];
  /** Talent levels: 'r' = a talent was replaced, 'c' = its value changed. */ tal: Record<string, 'r' | 'c'>;
  /** Attributes, armor, speed... */ base?: boolean; /** Innate or secondary abilities. */ other?: boolean;
}
export type OldHero = Pick<HeroData, 'pos' | 'items' | 'skills' | 'tal' | 'lane' | 'farm' | 'obj' | 'sight' | 'dmg' | 'var'> & {
  /** Pro games on the older patch. */ n: number; chg: Changes;
  /** Items they bought that no longer exist: [item, games]. */ gone?: [string, number][];
};
/** Pro games from the patch before. Only used where the current patch has too few, always labelled, never added together. */
export interface Previous {
  v?: string; schema: 1; patch: string; /** The patch whose gaps it fills. */ fills: string; source: Source;
  heroes: Record<string, OldHero>;
  /** The last ranked matches of that patch: hero id -> [games, wins]. Only for comparing the two patches side by side. */ ranked?: Source & { h: Record<string, Tally> };
  /** Items Valve changed since, and the ones it removed. */ changed: string[]; gone: Record<string, { en: string; es: string }>;
}
export interface GameData {
  n: number;
  /** [games where it happened, 25th, median, 75th percentile second, games won by the team that got it] */
  first: Record<string, [number, number, number, number, number]>;
  wards: { r: Spot[]; d: Spot[]; n: number };
}
export interface Source { matches: number; from: number; to: number }
/** One line of Valve's patch notes. `on`: which skill, the talents, the base values or something else. */
export interface Note { v: string; on: 'Q' | 'W' | 'E' | 'R' | 'talent' | 'base' | 'other' | 'item'; en: string; es: string; name?: { en: string; es: string }; /** Its picture: a skill's code, or `innate`. */ icon?: string }
export interface Notes { v?: string; patch: string; heroes: Record<string, Note[]>; items: Record<string, Note[]>; /** What each item does, in Valve's words. Its numbers are of this patch. */ about?: Record<string, { en: string; es: string }> }
/** What happened and when, newest first. Times in seconds. */
export type Entry = { at: number } & (
  | { k: 'patch'; id: string; /** Start of its first pro match, 0 if none yet. */ first: number }
  | { k: 'letter'; id: string }
  | { k: 'switch'; id: string; from: string; pro: number; ranked: number }
  | { k: 'data'; id: string; pro: number; ranked: number; checks: number }
  | { k: 'heroes'; id: string; list: string[] } | { k: 'items'; id: string; list: string[]; gone: string[] }
  /** Hero of the week. `a`: ranked games and wins on the patch before (`from`), `b`: on this one. */
  | { k: 'week'; id: string; from: string; hero: number; a: Tally; b: Tally }
  | { k: 'fail'; what: string } | { k: 'fixed'; since: number });
/** A small file the daily job keeps, even when new data was refused. Phones read it first. */
export interface Status {
  schema: 1; checkedAt: number; ok: boolean;
  /** When the published numbers were made, their patch, and the version of the patch notes. */ at: number; patch: string; notes: string;
  /** The newest patch seen. `seen`: when the job found it. The counts are its matches so far. */
  live: { id: string; latest: string; first: number; seen: number; pro: number; ranked?: number };
  /** The new patch waits for Valve's game files, or for enough ranked matches. */ wait?: 'facts' | 'matches';
  /** Heroes that are out but have no page with numbers yet. */ soon?: { id: number; key: string; name: string }[];
  /** Since when the update fails, and why. */ fail?: { since: number; what: string; /** The owner was told. */ told?: true };
  log: Entry[];
}
/** Everything the guide shows, from one round of the daily job. */
export interface Data { snapshot: Snapshot; static: StaticData; previous: Previous; notes: Notes; status: Status }
export interface Snapshot {
  /** Versions of the other files these numbers were made with. */ set?: { static: string; previous: string };
  schema: 2; patch: { id: string; latest: string; since: number }; generatedAt: number;
  /** `parsed`: ranked matches read whole, with purchases, skill points and gold by the minute. A small part of the ranked ones. */
  sources: { ranked: Source; pro: Source; parsed?: Source & { /** The ones with everything in them, which `rk` is made of. */ full?: number; /** Matches by average rank: medal 1 to 8, 0 unknown. */ rank?: Record<string, number>; /** Left out: somebody had more gold by minute 5 than a normal game gives. */ odd?: number } };
  history: { day: string; patch: string; h: Record<string, Tally> }[];
  heroes: Record<string, HeroData>; game?: GameData; norms?: Norms; /** Heroes whose damage in the ranked matches read is mostly physical, and mostly magical. */ kinds?: [number[], number[]];
}
