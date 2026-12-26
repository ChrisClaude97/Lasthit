/**
 * How the month's money is shared out. OpenDota charges a cent for every 100 requests, and 15 dollars a month is the most the owner allows: that number
 * never goes up without their yes. Each day gets an even part of what is left, so a day that takes more is made up on the next ones and no day is left without reading.
 */
/** Requests in a month, all of them: 15 dollars. */
export const MONTH = 150_000;
/** Of those, the ones for the job that builds the data, which doesn't write its own down: 14 each time and never more than 110 a day so far (December 2026). */
export const JOB = 5_000;
/** What every day that is left keeps, even after a new patch has to be read from nothing. */
export const FLOOR = 1_500;
/** The most in one day, and the most when it is the first time and everything has to be found and read. */
export const MOST = 30_000, FIRST = 80_000;
/** The most in one day to find matches, and its part of a day that has less than usual. The rest reads them whole. */
export const LOOK = 3_000, PART = 0.46;

/** Requests for this day (UTC). `before`: spent this month until yesterday. `first`: there is hardly anything yet, so it may take from the days to come. */
export function pace(before: number, at: number, first = false): number {
  const d = new Date(at), days = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(), left = days - d.getUTCDate() + 1, rest = Math.max(0, MONTH - JOB - before);
  return first ? Math.max(Math.floor(rest / left), Math.min(FIRST, rest - FLOOR * (left - 1))) : Math.min(MOST, Math.floor(rest / left));
}
export const looking = (day: number) => Math.min(LOOK, Math.round(day * PART));
