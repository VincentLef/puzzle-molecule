import { en } from './en.ts';
import { fr } from './fr.ts';
import type { Language } from './language.ts';

/** Every language must have the same words as English. */
export type Words = typeof en;

export const words: Record<Language, Words> = { en, fr };
