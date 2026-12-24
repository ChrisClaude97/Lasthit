import { CAMPS, type Camp, type Dot, type Side } from './places';

/** LastHit's own advice, drawn on the real map: only the places are facts. Every lap starts and ends in a wave. */
export type Stop = { at: Dot; wave?: 'waveSafe' | 'waveMid' | 'waveDeep' | 'waveBack'; side: Side; camp?: Camp };
const WAVES: Record<Side, { safe: Dot; mid: Dot; deep: Dot; back: Dot }> = {
  r: { safe: [68, 87], mid: [42, 57.5], deep: [87, 58.5], back: [87.2, 49] },
  d: { safe: [32.5, 13.5], mid: [58, 42], deep: [13, 41.5], back: [12.8, 50.5] },
};
const other = (s: Side): Side => (s === 'r' ? 'd' : 'r');
export function lap(side: Side, deep: boolean): Stop[] {
  const w = WAVES[side], to = deep ? other(side) : side, camp = (k: Camp): Stop => ({ at: CAMPS[to][k], side: to, camp: k });
  return deep ? [{ at: w.deep, wave: 'waveDeep', side }, camp('triangle'), camp('ancient'), camp('rim2'), { at: w.back, wave: 'waveBack', side }]
    : [{ at: w.safe, wave: 'waveSafe', side }, camp('small'), camp('ledge'), camp('stream'), camp('upper'), camp('mid'), { at: w.mid, wave: 'waveMid', side }];
}
