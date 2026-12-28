export const APP_NAME = 'LastHit';
/** v1 is free: no ads, no affiliate links, no purchases. */
export const flags = { ads: false, affiliates: false };
/** The website, for our own jobs. */
export const SITE = 'https://playlasthit.com';
/** Where the daily job leaves the new data. Phones download it from here, with no app update. Empty = bundled data only. */
export const DATA_URL = 'https://raw.githubusercontent.com/ChrisClaude97/Lasthit/main/src/data/';
/** Address of the creators server (server/). Empty = the section says it is not open yet. "/" = the same address the app is served from. */
export const API_URL: string = process.env.EXPO_PUBLIC_API_URL ?? '';
/** The program for Windows (windows/), built by .github/workflows/windows.yml. Every account can download it (owner, Dec 26 2026). */
export const WINDOWS = 'https://github.com/ChrisClaude97/Lasthit/releases/download/windows/LastHit.exe';
/** Which one is there to download (windows/LastHit.csproj). An older one says so in its own window. */
export const WINDOWS_V = '1.1.1';
/** The one being tried by the owner alone, with the live tips (owner, Dec 27 2026: "Solo mi cuenta ... No abrir a todos hasta que pase mi prueba"). It has a page of its own on GitHub and only their account is told about it. */
export const WINDOWS_TRY = { v: '1.2.0', url: 'https://github.com/ChrisClaude97/Lasthit/releases/download/windows-prueba/LastHit.exe' };
/** The row over Dota 2 is for every account (owner, Dec 26 2026). The proof on Windows has no accounts, so only its build opens it without one. */
export const OVER_OPEN = process.env.EXPO_PUBLIC_OVER === '1';
export const STALE_DAYS = 3;
/** The gold every player starts a match with. In the matches read here thousands of whole purchases end at exactly 600 and almost none a little above. */
export const START_GOLD = 600;
/** A new patch takes over with this many ranked matches of 7,000 MMR or more read whole: a day or two. */
export const ENOUGH_RANKED = 3000;
/** The least average MMR of a ranked match in the guide. Below it nothing counts, however few games a hero has. */
export const FLOOR = 7000;
/** Days a match counts. What is older goes. */
export const WINDOW = 30;
/** Below these samples the app says "not enough data" instead of a number. */
export const MIN = {
  bracket: 200, matchup: 300, position: 20, /** Games in one position before it has a page of its own. */ role: 15, proGames: 30, item: 20, talentTier: 20, build: 15, /** An item bought in less than this share of the games isn't kept. */ itemShare: 0.05, metaPickRate: 0.01,
  lane: 20, laneVs: 12, farm: 20, wards: 40, length: 200, damage: 20,
  /** Games in one position to say what is normal there. */ norm: 50, /** Games of one position that crafted a neutral item of one tier. */ neutral: 30, /** Deaths with Black King Bar bought, for how many come without using it. */ bkb: 100,
  /** Variants: a hero's games in one position, and its games against one enemy. */ variants: 100, against: 30, /** All heroes of one position together: games against one enemy. */ swap: 100, /** Skill orders: a hero's games in one position against one enemy. */ faced: 20,
  /** Games of a hero in one position, this week and before it, to say what changed in what it buys. */ week: 60,
};
/** Days that count as this week. */
export const WEEK = 7;
/** An item is bought clearly more or less this week with this much difference, and this many times what luck alone gives: hundreds of items are looked at, and with less some would always seem to move. */
export const MOVE = { by: 0.12, sure: 3.5 };
/** An item from this price on is an expensive one: when it comes says how the game went. */
export const BIG = 2000;
/** The games of each hero the reading goes for: with them about three of every four enemies have the 30 a line against them needs. */
export const DEEP = 1000;
/** Above the minimum but still few: the number is shown with a warning, and never above the ones with more games. `draft`: ranked games per enemy or ally. `lane`: pro games in the lane. */
export const THIN = { draft: 1000, lane: 30 };
/** Under this many games a whole block says on top that its sample is small. */
export const SMALL = 100;
/** The app's id in the owner's free Expo account. Without it a phone can't receive notifications, and the app doesn't ask. */
export const PUSH_ID: string = process.env.EXPO_PUBLIC_PUSH_ID ?? '';
