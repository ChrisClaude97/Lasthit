/**
 * Tip quality gate (owner, Dec 30 2026): valuable, actionable tips only. A line whose whole content is a
 * usage percentage ("23% of players do X") or an obvious truth is rejected, however true. Numbers belong
 * in the why, never as the tip itself. Lane, objective and kill-window lines rank first.
 */
import type { Cand } from './plays';

/** The line is just a share of players doing something: a statistic, not a play. */
const STAT_ONLY = [
  /\d+\s?%.*\b(lo compra|lo toma|lo usa|lo hace|compra|toma|usa|gana|buy|take|use|do it|wins?)\b/i,
  /\b(lo normal es|normally|así va|así lo compra)\b.*\d+\s?%/i,
  /\(\d+\s?%\)\s*$/,
];
/** Obvious to anyone playing: no hero, no minute, no decision. */
const OBVIOUS = [/^(farmea|farm|juega|play|ten cuidado|be careful|no mueras|don't die)\b[^:]{0,40}$/i];
/** A concrete decision now: a lane play, an objective, a kill window, a purchase before a fight. */
const ACTIONABLE = /\b(torre|tower|roshan|tormentor|runa|rune|mata|kill|pelea|fight|empuja|push|asegura|secure|vigila|watch|antes de|before|ahora|now|oleada|wave|línea|lane|recompra|buyback|compra|buy|farmea|farm|defiende|defend|retírate|back off)\b/i;

/** A specific gold amount the player is missing or owns: the backpack and courier are not seen, so it cannot be verified (owner, Dec 30 2026: told he lacked 68 gold for an item already on his courier). Item prices are game data and stay. */
const GOLD_CLAIM = [
  /\bte faltan\s+[\d.,]+\s+(de\s+)?oro\b/i,
  /\btienes\s+[\d.,]+\s+(de\s+)?oro\b/i,
  /\bguarda\s+[\d.,]+\s+(de\s+)?oro\b/i,
  /\b(termina|compra)\b[^:]*\bpor\s+[\d.,]+\s+(de\s+)?oro\b/i,
  /\byou need\s+[\d.,]+\s+more gold\b/i,
  /\byou have\s+[\d.,]+\s+gold\b/i,
  /\bkeep\s+[\d.,]+\s+gold\b/i,
  /\b(finish|buy)\b[^:]*\bfor\s+[\d.,]+\s+gold\b/i,
];
export const goldClaim = (line: readonly string[]): boolean => line.some((x) => GOLD_CLAIM.some((r) => r.test(x)));
export const statOnly = (line: readonly string[]): boolean => line.some((x) => STAT_ONLY.some((r) => r.test(x)));
export const obvious = (line: readonly string[]): boolean => line.some((x) => OBVIOUS.some((r) => r.test(x.trim())));
export const actionable = (line: readonly string[]): boolean => line.some((x) => ACTIONABLE.test(x));

/** Reject stat-only, obvious and unverifiable-gold-amount candidates; boost actionable lane/objective/kill-window lines above the rest. */
export function quality(cands: Cand[]): Cand[] {
  return cands
    .filter((x) => !statOnly(x.line) && !obvious(x.line) && !goldClaim(x.line))
    .map((x) => ({ ...x, p: x.p + (actionable(x.line) ? 3 : 0) + (x.kind === 'recover' || x.kind === 'close' ? 4 : 0) }));
}
