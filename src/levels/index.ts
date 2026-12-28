import type { Level } from './build.ts';
import data from './levels.json';

export type { Level };
export const levels = data as Level[];
