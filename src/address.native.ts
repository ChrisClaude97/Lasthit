import type { Page } from './nav';
/** The installed app has no address bar. */
export interface Spot { stack: Page[]; tab: number }
export const first = (): Spot => ({ stack: [], tab: 0 });
export const useAddress = (_now: Spot, _put: (x: Spot) => void) => {};
export const goBack = () => false;
export const READS = false;
