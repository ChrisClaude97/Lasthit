/** The installed app carries all its data inside. The website has its own version of this file. */
import type { Data } from '../types';
import type { Big } from '../whole';
import notes from './notes.json';
import previous from './previous.json';
import snapshot from './snapshot.json';
import facts from './static.json';
import status from './status.json';

export const bundled = { snapshot, static: facts, previous, notes, status } as unknown as Data;
/** Something to wait for before the first screen, or nothing. */
export const begin = (): Promise<void> | null => null;
export const rest = async (_n: Big): Promise<unknown> => null;
