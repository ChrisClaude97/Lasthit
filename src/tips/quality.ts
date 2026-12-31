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

export const statOnly = (line: readonly string[]): boolean => line.some((x) => STAT_ONLY.some((r) => r.test(x)));
export const obvious = (line: readonly string[]): boolean => line.some((x) => OBVIOUS.some((r) => r.test(x.trim())));
export const actionable = (line: readonly string[]): boolean => line.some((x) => ACTIONABLE.test(x));

/** Reject stat-only and obvious candidates; boost actionable lane/objective/kill-window lines above the rest. */
export function quality(cands: Cand[]): Cand[] {
  return cands
    .filter((x) => !statOnly(x.line) && !obvious(x.line))
    .map((x) => (actionable(x.line) ? { ...x, p: x.p + 6 } : x));
}
