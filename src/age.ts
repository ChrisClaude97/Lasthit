/** How old the numbers on screen are, and when it is time to say it on every guide. */
import type { Snapshot, Status } from './types';

/** Hours since the newest match in them. The numbers are made again once a day, and by then their newest match is already up to 4 hours old: a day, those 4 and 2 more for the update itself. */
export const STALE = 30;
/** The newest match behind the guide of a side: the one moment both the header and the warning say. */
export const newest = (snap: Pick<Snapshot, 'sources'>, side: 'ranked' | 'pro') => (side === 'pro' ? snap.sources.pro : snap.sources.parsed ?? snap.sources.ranked).to;
/** Null while they are fresh. `last`: the newest match. `made`: when the numbers were made. An update that failed after that is told at once, however new they are. */
export function ageOf(last: number, made: number, status: Pick<Status, 'fail'> | undefined, now: number): { hours: number; failed: boolean } | null {
  const hours = Math.max(0, Math.floor((now - last) / 3600)), failed = !!status?.fail && status.fail.since > made;
  return failed || hours >= STALE ? { hours, failed } : null;
}
