/** The installed app carries all its data inside. The website has its own version of this file. */
import type { Pairs } from '../quick';
import type { Data } from '../types';
import type { Big } from '../whole';
import notes from './notes.json';
import snapshot from './snapshot.json';
import facts from './static.json';
import status from './status.json';

export const bundled = { snapshot, static: facts, notes, status } as unknown as Data;
/** Something to wait for before the first screen, or nothing. */
export const begin = (): Promise<void> | null => null;
/** The installed app asks for them when a page needs them. */
export const deepAt = (): { base: string; at: number } | null => null;
export const pairs = async (): Promise<Pairs | null> => null;
export const rest = async (_n: Big): Promise<unknown> => null;
