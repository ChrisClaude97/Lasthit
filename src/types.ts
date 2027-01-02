export type Lang = 'es' | 'en';
/** [games, wins] */
export type Tally = [number, number];
export type Effect = 'stun' | 'root' | 'hex' | 'silence' | 'sleep' | 'fear' | 'taunt' | 'leash' | 'disarm' | 'banish' | 'hold' | 'trap' | 'pull' | 'push';
export type Purpose =
  | 'immune' | 'dispel' | 'strongDispel' | 'reflect' | 'sight' | 'magicShield' | 'physImmune' | 'antiHeal' | 'pierce' | 'noPassives' | 'silence' | 'lock' | 'purge';

export interface Ability {
  key: 'Q' | 'W' | 'E' | 'R'; id: number; /** The game's own name for it. */ code: string; en: string; es: string;
  cd: string | string[] | null; mc: string | string[] | null;
  /** How it is cast. */ t: 'passive' | 'unit' | 'point' | 'none';
  foe?: boolean; /** Aimed at one unit and at nothing else: Linken's Sphere blocks it and Lotus Orb sends it back. */ aim?: true; ch?: boolean; dt?: 'Magical' | 'Physical' | 'Pure';
  /** Goes through debuff immunity (Black King Bar). */ bkb?: boolean;
  /** Dispellable: yes, no, strong dispel only. */ dis?: 'y' | 'n' | 's';
  rng?: number[]; cp?: number;
  /** Seconds by level. Empty: Valve doesn't give them. */
  ctl?: { e: Effect; s: number[]; max?: boolean; /** A barrier: debuff immunity stops its damage, not the barrier. */ wall?: true };
  inv?: boolean; eva?: boolean;
  /** Invoker's spells: the three orbs that make it. */ orbs?: string;
  /** The hero has it from the start: no points go into it. */ own?: true;
}
export interface Hero {
  id: number; key: string; name: string; attr: 'str' | 'agi' | 'int' | 'all'; range: number; melee: boolean; cx: 1 | 2 | 3; /** New: no patch notes of Valve name it yet. */ fresh?: true;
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
  /** `at`: median second. Only the ones that change. `same`: which of Aghanim's two were compared and don't. */ items: { n: number; l: (Variant & { id: string; at: number })[]; same?: string[] };
  /** Levels 10, 15, 20 and 25. n 0: the talents were replaced since. */ tal: { n: number; l: (Variant & { id: number })[] }[];
}
/**
 * What a hero does in one position, from its games in that position and nothing else. Every number here is of `n` games or fewer: a support's page is
 * never made of the games somebody else played as a core.
 */
/** One whole starting purchase of a real game. `n`: games that say all they bought before the horn, `same`: the ones that bought exactly this, `gold`: what it costs, `l`: each item with how many, and in how many of the `n` games somebody starts with it. `top`: the one most repeated; without it, none is repeated enough and this is the one that looks most like the rest. */
export interface Opening { n: number; same: number; top?: 1; gold: number; l: [string, number, number][]; /** The next whole purchase people really leave with in this position, when enough games repeat it. Absent: SIN DATO, never invented. */ alt?: { same: number; gold: number; l: [string, number, number][] }; /** Wins of the `n` games. */ won?: number; /** More about the games that left with exactly this. */ is?: Left; /** Another one is repeated more, but it wins clearly less than the rest, so it isn't the one shown first: its games and its wins. */ over?: [games: number, wins: number] }
/**
 * What the games that left with one exact purchase have in common. `w`: wins. `then`: what most of them bought in the first three minutes after the horn: [item, games, median second].
 * `mate`: games where somebody else of the lane left with a Tango. `lane`: against two ranged heroes, one of each and two melee ones: [games of the position, games with this purchase].
 */
export interface Left { w: number; then: [string, number, number][]; mate: number; lane: [number, number][] }
export interface RoleBlocks {
  n: number; w: number;
  /** [item, buyers, wins, median second, games where it was a starting item] */
  items?: { n: number; w: number; list: [string, number, number, number, number][];
    /** Pieces it plays with for a while before they become something bigger: [item, buyers, wins, median second, what most of them turn into, in how many games]. */ parts?: [string, number, number, number, string, number][];
    /** The first `size` big items of a game, whichever came first. `of`: games that finished that many. Each one: [item, median second, the piece it starts with, median second of that piece]. */ sets?: { size: number; of: number; /** Wins of those games: what is normal once a game gets there. */ w?: number; l: { n: number; w: number; k: [string, number, string?, number?][] }[] };
    /** This week against before: games from `from` on (b) and older (a). `l`: what is clearly bought more or less, [item, buyers before, buyers now, wins now, median second]. Without `l` there are too few games. */ week?: { from: number; a: number; b: number; l?: [string, number, number, number, number][] };
    open?: Opening };
  /** order: [level, ability, games that took it here, games that got here] */
  skills?: { n: number; w: number; tot: number; order: [number, number, number, number][] }[];
  /** The first nine points as people really take them, most used first: [letters, games, wins]. `vs`: the games against one enemy, and how many of them ended in each of the builds of `skills`. */
  orders?: { n: number; l: [string, number, number][]; vs: Record<string, number[]> };
  tal?: Record<string, Tally>;
  /** Games whose list of upgrades is full (OpenDota keeps 25) and ends before the talents of level 20 and of level 25. */ cut?: [number, number];
  /** Deaths: games, deaths in all of them, games won, deaths in the ones won. */ fall?: [number, number, number, number];
  obj?: { n: number; tower: number; towers: number; rosh: number; fights: number };
  sight?: { n: number; obs: number; sen: number; first: number | null; spots: Spot[]; /** Wards per phase when only the busiest spots are kept. */ all?: number[] };
  /** Share of hero damage by ability or item code, and by plain attacks. */
  dmg?: { n: number; by: [string, number][] };
  /** What changes with the enemy, from these same games. */ var?: Variants;
  /** Neutral items, tier by tier. */ neu?: Neu;
}
/**
 * Neutral items of one position. `n`: games where it is known what was crafted; it is fewer than the ones of the page, because it is only read since December 25 2026.
 * Each tier: games that crafted in it, the ones that kept the item from before and only changed the enchantment, [item, games, wins] and [enchantment, games]. Without `l` there are too few.
 */
export interface Neu { n: number; t: { n: number; kept?: number; l?: [string, number, number][]; e?: [string, number][] }[] }
export interface HeroData {
  br: Record<string, Tally>; pos?: [number, number, number][]; ban?: [number, number]; vs?: Record<string, Tally>; al?: Record<string, Tally>;
  lane?: Record<string, Lane>; farm?: Record<string, Farm>;
  /** The first expensive item in each position: games with one, and [item, games that started with it, second it came: 25th of every hundred, middle, 75th], most common first. */ big?: Record<string, { n: number; l: [string, number, number, number, number][] }>;
  /** Each position it is really played in, on its own. */ by?: Record<string, RoleBlocks>;
  /** Ranked wins by match length: [from minute, games, wins] */ len?: [number, number, number][];
  /** The same blocks from ranked matches read whole. Never added to the pro ones above. */ rk?: RankedHero;
  /** By enemy, from the matches of `parsed`. */ turn?: Record<string, Turn>;
  /** Only in the first part the website brings: what its page answers first (quick.ts). */ q?: import('./quick').Quick;
}
/** What the data has of a hero, whoever played the games. */
export type HeroBlocks = Pick<HeroData, 'pos' | 'lane' | 'farm' | 'big' | 'by'>;
/** What a page reads: one position of a hero, with the list of all of them. */
export type HeroView = Partial<RoleBlocks> & Omit<HeroBlocks, 'by'> & { /** Which position the page is about. 0: nobody knows yet. */ role?: number };
/**
 * What the players of one hero change against one enemy, in all its positions, each game compared with the same hero in the same position. `s`: [skill 0-2, hero level,
 * points in it by then, the usual], `i`: [item, games with it, the usual share in games as long], `t`: [talent, games with it, games that chose, the usual share].
 */
export interface Turn { n: number; s?: [number, number, number, number][]; i?: [string, number, number][]; t?: [number, number, number, number][] }
/** What the players of one position change against one enemy, with all heroes together and each hero compared with itself: games against it, and [item, games with it, the usual share in games like those]. */
export interface Swap { n: number; l: [string, number, number][] }
export type RankedHero = HeroBlocks & { /** Its ranked games read whole. */ n: number };
/** What is normal in one position: 25th, middle and 75th of every hundred. `dead`: [games, deaths a game until 10:00, until 25:00, later]. `falls`: deaths a game in all, the only thing pro games say. `wards`: observers and sentries a game. */
export interface Norm { n: number; lh10: [number, number, number]; gpm: [number, number, number]; dead?: [number, number, number, number]; falls?: number; wards: [number, number]; /** Deaths with Black King Bar already bought, and of every hundred of them the ones where it is certain that it was not used. */ bkb?: [number, number]; /** Last hits from 10:00 to 20:00 and from 20:00 to 30:00, of the games that got there, the same way as `lh10`. */ farm?: [[number, number, number] | null, [number, number, number] | null]; /** Deaths a game outside team fights. */ out?: number; /** What a whole game of theirs has, each one as its mean and how much it moves from one game to another: deaths, kills and assists, last hits, damage to heroes and to towers. */ all?: Whole }
export type Sum = 'd' | 'ka' | 'cs' | 'hd' | 'td';
export type Whole = { n: number } & Record<Sum, [mean: number, spread: number]>;
/** Position 1 to 5; for ranked games also the medal, 1 to 8, or `all`. 8 comes from matches of 7,000 MMR or more. */
/** The first expensive item, with all heroes together: games with one, second it came (25th of every hundred, middle, 75th), and the same for the ones that started with each item. */
export interface First { n: number; at: [number, number, number]; l: [string, number, number, number, number][] }
export interface Norms { /** By position, from matches of 7,000 MMR or more. */ first?: Record<string, First>; /** By medal, 1 to 7, and position: only from players of that medal. */ own?: Record<string, Record<string, First>>;
  /** By position and medal, 1 to 8. The eighth, Immortal, is the matches of 7,000 MMR or more. */ ranked?: Record<string, Record<string, Norm>>; pro: Record<string, Norm> }
/** [phase 0-2, x 0-100, y 0-100 from Radiant corner, wards] */
export type Spot = [number, number, number, number];
export interface GameData {
  n: number;
  /** [games where it happened, 25th, median, 75th percentile second, games won by the team that got it] */
  first: Record<string, [number, number, number, number, number]>;
  wards: { r: Spot[]; d: Spot[]; n: number };
  /** Valve's times against these matches (src/timings.ts): how often Roshan and the Tormentor died again, and matches with a time that doesn't fit. */ rules?: { roshan: number; tormentor: number; odd: number };
  /** Where pros put observers and sentries: by side, five moments and three parts of the map. */ vision?: Vision;
  /** Sentries in camps before the first creeps of 1:00. */ blocks?: Blocks;
  /** Where the three top farmers of each team are until 10:00. OpenDota keeps no positions after that. */ walks?: Walks;
}
/** [cell x, cell y, how many, middle second it is placed, middle seconds it stays up or null] */
export type Post = [number, number, number, number, number | null, /** Of the wards there, the ones whose end is known, and how many of those stood until their last second. Missing in files from before December 25 of 2026. */ number?, number?];
/** One part of the map at one moment: all the wards there, and the busiest spots. */
export interface Zone { n: number; l: Post[] }
/** [Before 0:00, until 10:00, until 20:00, until 35:00, later] of [own half, river, enemy half]. */
export type Moments = Zone[][];
export interface Vision { n: number; r: { obs: Moments; sen: Moments }; d: { obs: Moments; sen: Moments } }
/** [whose camp, which camp, matches with a sentry in it, the busiest spots] */
export type Block = ['r' | 'd', string, number, Post[]];
export interface Blocks { n: number; r: Block[]; d: Block[] }
/** `n`: games won and lost. `sec`: seconds measured a game. `won`, `lost`: share of the time on the own half, the river and the enemy half. `camps`: seconds a game beside a camp. `heat`: [cell x, cell y, share]. */
export interface Walk { n: [number, number]; sec: number; won: [number, number, number]; lost: [number, number, number]; camps: ['r' | 'd', string, number][]; heat: [number, number, number][] }
export interface Walks { r: Record<string, Walk>; d: Record<string, Walk> }
export interface Source { matches: number; from: number; to: number }
/** One line of Valve's patch notes. `on`: which skill, the talents, the base values or something else. */
export interface Note { v: string; on: 'Q' | 'W' | 'E' | 'R' | 'talent' | 'base' | 'other' | 'item'; en: string; es: string; name?: { en: string; es: string }; /** Its picture: a skill's code, or `innate`. */ icon?: string }
export interface Say { en: string; es: string }
/** The name of a number in both languages, the number at each level ("90 / 100 / 110 / 120"), and what it was without the upgrade. A dot for decimals in every language. */
export type NumberRow = [en: string, es: string, v: string, was?: string];
/** What a skill does, in Valve's words. `n` and `dt` (its kind of damage) only when it isn't one of the hero's main skills, which have them already. */
export interface Taught { n?: Say; dt?: string; d?: Say; x?: NumberRow[]; icon?: string }
/** What Aghanim's Shard or Scepter does to one skill. `new`: it brings the skill. `pick`: Invoker takes one of three. */
export interface Upgrade { c: string; new?: true; pick?: number; n?: Say; d: Say; x?: NumberRow[]; icon?: string }
export interface HeroTeach {
  /** Numbers at level 1, with nothing bought. Attributes: [at level 1, more per level]. */
  base: { str: [number, number]; agi: [number, number]; int: [number, number]; hp: number; mana: number; dmg: [number, number]; armor: number; magic: number; move: number; range: number; rate: number; day: number; night: number };
  s: Record<string, Taught>; innate: string[]; up: { shard: Upgrade[]; scepter: Upgrade[] };
}
export interface Notes { v?: string; patch: string; /** Where each hero stands in a fight, by its id, and the patch it was written for. {code}: a skill. */ stand?: { v: string; h: Record<string, [kind: import('./stand').Kind, es: string, en: string]> }; heroes: Record<string, Note[]>; items: Record<string, Note[]>; /** What each item does, in Valve's words. Its numbers are of this patch. */ about?: Record<string, { en: string; es: string }>;
  /** What Valve's files say of each hero, by its id. `v`: their patch, with its letter. */ teach?: { v: string; h: Record<string, HeroTeach> };
  /** What an item gives when `about` only tells its skill, and the mana that skill takes. */ gear?: Record<string, { g?: Say; mc?: number; /** How the shop keeps it: how many at the start, at most, and the seconds until one more. */ st?: [number, number, number]; /** The second of the match the shop starts to sell it, if it isn't from the start. */ from?: number; /** The rest of what Valve says of it, a line each. */ r?: Say; /** The shop doesn't sell it: it is what two others look like when they are carried together. */ joined?: true }>; /** What the shop sells that is in nobody's build. */ sold?: Record<string, { n: Say; c: number; d: Say; mc?: number; cd?: number; r?: Say }>; neutral?: Neutral; /** The pieces the items are made of that aren't items of the guide themselves: name, price and what they give. */ parts?: Record<string, { n: Say; c: number; d?: Say }>;
  /** What falls from Roshan, the Tormentor and the lotus pools, and what each rune does. */ world?: { drops: Record<string, { n: Say; d: Say }>; runes: Record<string, { n: Say; d: Say }> } }
/** Neutral items by tier. `at`: from which second. `cost`: Madstone to make one, `again`: to make another of this tier. `free`: from when there is no limit of Madstone. */
export interface Neutral { free: number; tiers: { at: number; cost: number; again?: number; /** How many items and enchantments are offered. */ pick: [number, number]; items: { k: string; n: Say; d?: Say; r?: Say; mc?: number; cd?: number }[]; extra: { k: string; n: Say; d: Say; who: ('any' | 'str' | 'agi' | 'int' | 'all')[] }[] }[] }
/** What happened and when, newest first. Times in seconds. */
export type Entry = { at: number } & (
  | { k: 'patch'; id: string; /** Start of its first pro match, 0 if none yet. */ first: number }
  | { k: 'letter'; id: string }
  /** `high`: the ranked ones are of 7,000 MMR or more. Until December 23 of 2026 they were of every rank. */
  | { k: 'switch'; id: string; from: string; pro: number; ranked: number; high?: true }
  | { k: 'data'; id: string; pro: number; ranked: number; checks: number; high?: true }
  | { k: 'heroes'; id: string; list: string[] } | { k: 'items'; id: string; list: string[]; gone: string[] }
  /** Hero of the week, from the matches of 7,000 MMR or more. `b`: games and wins of the days from `cut` on, `a`: of the ones before, since `from`. Until December 23 of 2026 it compared two patches, without `cut`. */
  | { k: 'week'; id: string; from: string; cut?: string; /** The last of the days in `b`. Older entries don't have it. */ to?: string; hero: number; a: Tally; b: Tally }
  | { k: 'fail'; what: string } | { k: 'fixed'; since: number });
/** A small file the daily job keeps, even when new data was refused. Phones read it first. */
export interface Status {
  schema: 1; checkedAt: number; ok: boolean;
  /** When the published numbers were made, their patch, and the version of the patch notes. */ at: number; patch: string; notes: string;
  /** The newest patch seen. `seen`: when the job found it. The counts are its matches so far. */
  live: { id: string; latest: string; first: number; seen: number; pro: number; ranked?: number };
/** The new patch waits for Valve's game files, or for enough ranked matches of 7,000 MMR or more. */ wait?: 'facts' | 'matches';
  /** Heroes that are out but have no page with numbers yet. */ soon?: { id: number; key: string; name: string }[];
  /** Since when the update fails, and why. */ fail?: { since: number; what: string; /** The owner was told. */ told?: true };
  log: Entry[];
}
/** Everything the guide shows, from one round of the daily job. */
export interface Data { snapshot: Snapshot; static: StaticData; notes: Notes; status: Status }
export interface Snapshot {
  /** Versions of the other files these numbers were made with. */ set?: { static: string };
  schema: 3; /** The least average MMR of its ranked matches. */ base?: number; patch: { id: string; latest: string; since: number }; generatedAt: number;
  /** `ranked`: matches of 7,000 MMR or more, for win rates, counters and allies. `parsed`: the ones of them read whole, with purchases, skill points and gold by
   * the minute. `normal`: of any medal, only for what is normal at each one in the personal summary. */
  sources: { ranked: Source; pro: Source; parsed?: Source & { /** The ones with everything in them, which `rk` is made of. */ full?: number; /** Left out: somebody had more gold by minute 5 than a normal game gives. */ odd?: number }; normal?: Source };
  history: { day: string; patch: string; h: Record<string, Tally> }[]; /** The first part of the data, already with the games of every pair of heroes. */ pairs?: boolean;
  heroes: Record<string, HeroData>; /** By position and enemy, from the matches of `parsed`. */ swaps?: Record<string, Record<string, Swap>>; game?: GameData; norms?: Norms; /** Heroes whose damage in the ranked matches read is mostly physical, and mostly magical. */ kinds?: [number[], number[]];
}
