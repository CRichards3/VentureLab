import { readFileSync } from 'node:fs';
import type { Project } from '../src/engine/types';
export const fx = (n: string) => JSON.parse(readFileSync(new URL(`../fixtures/${n}.json`, import.meta.url), 'utf8')) as Project;
