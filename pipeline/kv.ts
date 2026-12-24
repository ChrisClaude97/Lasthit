/** Reads Valve's own text format ("key" "value" and "key" { ... }) into plain objects. Keys in lower case: the game doesn't tell them apart. */
export type Kv = { [k: string]: string | Kv };
export const isKv = (x: unknown): x is Kv => !!x && typeof x === 'object';
/** A key that comes twice: two groups are one, and of two values the first one stays, like in the game. */
export function kv(text: string): Kv {
  const root: Kv = {}, up: Kv[] = [root]; let key: string | null = null;
  for (const m of text.replace(/^\uFEFF/, '').matchAll(/\/\/[^\n]*|"((?:[^"\\]|\\.)*)"|([{}])|\[[^\]\n]*\]|([^\s"{}]+)/g)) {
    const word = m[1] ?? m[3], top = up.at(-1)!;
    if (word !== undefined && !m[0].startsWith('//') && !m[0].startsWith('[')) {
      if (key === null) key = word.toLowerCase(); else { if (!(key in top)) top[key] = word.trim(); key = null; }
    } else if (m[2] === '{') { const k: string = key ?? ''; key = null; const had: string | Kv | undefined = top[k], next: Kv = isKv(had) ? had : {}; if (!isKv(had)) top[k] = next; up.push(next); }
    else if (m[2] === '}') { if (up.length > 1) up.pop(); key = null; }
  }
  return root;
}
/** Follows a path of keys. */
export const at = (x: Kv | string | undefined, ...path: string[]): Kv | string | undefined => path.reduce<Kv | string | undefined>((o, k) => (isKv(o) ? o[k.toLowerCase()] : undefined), x);
