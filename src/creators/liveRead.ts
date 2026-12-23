/** Whether the game sent something under these fields: with something inside, empty, or not at all. */
export const came = (m: { fields: Record<string, [number, number]> }, like: RegExp): 'yes' | 'empty' | 'no' => { const all = Object.entries(m.fields).filter(([k]) => like.test(k)); return all.some(([, v]) => v[1] > 0) ? 'yes' : all.length ? 'empty' : 'no'; };
