/**
 * What the row over the game still needs before it can be seen, in the order a person can solve it. The program says it on its own window, because a row that
 * isn't there can't say why. Only words and yes or no here: tests can try every case.
 */
export type Need = 'account' | 'off' | 'hidden' | 'game' | 'black' | 'match';
export interface Known { /** With their account, in this window. */ inside: boolean; /** Their own switch. */ on: boolean; /** Put away with a key. */ hid: boolean; /** The game's window is there, and not put away. */ game: boolean; /** What comes from it is all black. */ black: boolean; /** A match with its clock is being followed. */ match: boolean }
export const need = (x: Known): Need | null => (!x.inside ? 'account' : !x.on ? 'off' : x.hid ? 'hidden' : !x.game ? 'game' : x.match ? null : x.black ? 'black' : 'match');
/** Everything is done and it is only a matter of playing. */
export const waiting = (n: Need | null) => n === 'match';
/** How long the row says something that isn't a countdown, in ms, counted only while the game is in front. */
export const HELLO = 10_000, SIGN = 15_000;
/** Says each thing for its time and never again. `front`: whether the game is in front, or undefined when the program is too old to tell. */
export function once() {
  const left = new Map<string, number>();
  return (what: string, ms: number, step: number, front?: boolean): boolean => { const l = left.get(what) ?? ms; if (l <= 0) return false; if (front !== false) left.set(what, l - step); return true; };
}
/** Whether the program is older than the one offered today. */
export function older(v: string, than: string): boolean { const a = v.split('.').map(Number), b = than.split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) < (b[i] || 0); return false; }
/** The new version is offered only with no match being followed (`what` null) and once that is known: never in the middle of a game. */
export const freshShown = (v: string, than: string, what: Need | null | undefined): boolean => older(v, than) && what !== null && what !== undefined;
