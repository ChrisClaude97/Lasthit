/** On the website the data are files of their own next to the page (scripts/pack.mjs makes them), so the first visit is light. */
import { DATA_URL } from '../config';
import type { Data } from '../types';
import type { Big } from '../whole';

export let bundled: Data;
const NAMES = ['snapshot', 'static', 'previous', 'notes', 'status'] as const;
let files: string[] = [];
const read = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json(); };
export function begin(): Promise<void> | null {
  const inside = (globalThis as { LASTHIT_DATA?: Data }).LASTHIT_DATA; if (inside) { bundled = inside; return null; }
  files = (document.querySelector<HTMLMetaElement>('meta[name="lasthit-data"]')?.content ?? '').split(' ').filter(Boolean);
  const core = files.find((f) => f.includes('/core-'));
  // While developing there is no packed page: the published files do.
  return (core ? read(core) : Promise.all(NAMES.map((n) => read(`${DATA_URL}${n}.json`))).then((all) => Object.fromEntries(NAMES.map((n, i) => [n, all[i]])))).then((d) => { bundled = d as Data; });
}
export const rest = async (n: Big): Promise<unknown> => { const f = files.find((x) => x.includes(`/${n}-`)); return f ? read(f) : null; };
