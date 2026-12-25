import type { Edge } from '../stats';

/** What was normal in a pairing: the win rate on the screen less the difference on the screen, so the three always agree. */
export const usualOf = (e: Edge) => (Math.round(1000 * e.wr) - Math.round(1000 * e.lift)) / 1000;
