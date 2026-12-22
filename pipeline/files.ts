import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const path = (file: string) => resolve(root, file);
export const readJson = (file: string) => JSON.parse(readFileSync(path(file), 'utf8'));
export const writeJson = (file: string, data: unknown) => writeFileSync(path(file), JSON.stringify(data));
/** Fingerprint of a data file, so a phone can tell whether its copy is the one the numbers were made with. */
export const stamp = <T extends object>(data: T): T & { v: string } => {
  const { v: _, ...rest } = data as T & { v?: string };
  return { v: createHash('sha1').update(JSON.stringify(rest)).digest('hex').slice(0, 10), ...rest } as T & { v: string };
};
