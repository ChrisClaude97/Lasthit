import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const path = (file: string) => resolve(root, file);
export const readJson = (file: string) => JSON.parse(readFileSync(path(file), 'utf8'));
export const writeJson = (file: string, data: unknown) => writeFileSync(path(file), JSON.stringify(data));
