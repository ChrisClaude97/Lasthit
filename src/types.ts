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
}
export interface Hero {
  id: number; key: string; name: string; attr: 'str' | 'agi' | 'int' | 'all'; range: number; melee: boolean; cx: 1 | 2 | 3;
  roles: [string, number][]; ab: Ability[]; tal: { id: number; code: string; en: string; es: string }[][];
}
export interface Item { en: string; es: string; c: number; of: string[]; k: 'b' | 'i' | 'c'; cd?: number }
export interface StaticData { patch: string; heroes: Hero[]; items: Record<string, Item>; purposes: Record<Purpose, string[]> }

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
export interface HeroData {
  br: Record<string, Tally>; pos?: [number, number, number][]; ban?: [number, number];
  /** [item, buyers, wins, median second, games where it was a starting item] */
  items?: { n: number; w: number; list: [string, number, number, number, number][] };
  /** order: [level, ability, games that took it here, games that got here] */
  skills?: { n: number; w: number; tot: number; order: [number, number, number, number][] }[];
  tal?: Record<string, Tally>; vs?: Record<string, Tally>; al?: Record<string, Tally>;
  lane?: Record<string, Lane>; farm?: Record<string, Farm>;
  obj?: { n: number; tower: number; towers: number; rosh: number; fights: number };
  sight?: { n: number; obs: number; sen: number; first: number | null; spots: Spot[]; /** Wards per phase when only the busiest spots are kept. */ all?: number[] };
  /** Share of hero damage by ability or item code, and by plain attacks. */
  dmg?: { n: number; by: [string, number][] };
  /** Ranked wins by match length: [from minute, games, wins] */ len?: [number, number, number][];
}
/** [phase 0-2, x 0-100, y 0-100 from Radiant corner, wards] */
export type Spot = [number, number, number, number];
/** What Valve changed on a hero between the older patch and the current one. */
export interface Changes {
  /** Main abilities. */ ab: string[];
  /** Talent levels: 'r' = a talent was replaced, 'c' = its value changed. */ tal: Record<string, 'r' | 'c'>;
  /** Attributes, armor, speed... */ base?: boolean; /** Innate or secondary abilities. */ other?: boolean;
}
export type OldHero = Pick<HeroData, 'pos' | 'items' | 'skills' | 'tal' | 'lane' | 'farm' | 'obj' | 'sight' | 'dmg'> & {
  /** Pro games on the older patch. */ n: number; chg: Changes;
  /** Items they bought that no longer exist: [item, games]. */ gone?: [string, number][];
};
/** Pro games from the patch before. Only used where the current patch has too few, always labelled, never added together. */
export interface Previous {
  schema: 1; patch: string; /** The patch whose gaps it fills. */ fills: string; source: Source;
  heroes: Record<string, OldHero>;
  /** Items Valve changed since, and the ones it removed. */ changed: string[]; gone: Record<string, { en: string; es: string }>;
}
export interface GameData {
  n: number;
  /** [games where it happened, 25th, median, 75th percentile second, games won by the team that got it] */
  first: Record<string, [number, number, number, number, number]>;
  wards: { r: Spot[]; d: Spot[]; n: number };
}
export interface Source { matches: number; from: number; to: number }
export interface Snapshot {
  schema: 2; patch: { id: string; latest: string; since: number }; generatedAt: number;
  sources: { ranked: Source; pro: Source };
  history: { day: string; patch: string; h: Record<string, Tally> }[];
  heroes: Record<string, HeroData>; game?: GameData;
}
