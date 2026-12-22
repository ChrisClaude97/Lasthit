export const APP_NAME = 'LastHit';
/** v1 is free: no ads, no affiliate links, no purchases. */
export const flags = { ads: false, affiliates: false };
/** Where the daily job leaves the new data. Phones download it from here, with no app update. Empty = bundled data only. */
export const SNAPSHOT_URL = 'https://raw.githubusercontent.com/ChrisClaude97/Lasthit/main/src/data/snapshot.json';
/** Address of the creators server (server/). Empty = the section says it is not open yet. "/" = the same address the app is served from. */
export const API_URL: string = process.env.EXPO_PUBLIC_API_URL ?? '';
/** Data younger than this is never downloaded again. */
export const REFRESH_HOURS = 20;
export const STALE_DAYS = 3;
/** Below these samples the app says "not enough data" instead of a number. */
export const MIN = {
  bracket: 200, matchup: 300, position: 20, proGames: 30, item: 20, talentTier: 20, build: 15, metaPickRate: 0.01,
  lane: 20, laneVs: 12, farm: 20, wards: 40, length: 200, damage: 20,
};
