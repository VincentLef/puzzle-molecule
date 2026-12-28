import { enumerateForms } from '../chem/enumerate.ts';
import type { Formula } from '../chem/molecule.ts';
import type { FormText, LevelDefinition } from './definitions.ts';

export interface Level {
  id: string;
  formula: Formula;
  hydrogens: 'manual' | 'auto';
  forms: ({ code: string } & FormText)[];
}

export function buildLevel({ id, formula, hydrogens, forms }: LevelDefinition): Level {
  const codes = enumerateForms(formula);
  const incomplete = codes.filter((code) => !forms[code]?.name || !forms[code].about);
  const unknown = Object.keys(forms).filter((code) => !codes.includes(code));
  if (codes.length === 0) throw new Error(`${id}: no valid structure has this formula`);
  if (incomplete.length > 0) {
    throw new Error(`${id}: forms without a name or explanation:\n  ${incomplete.join('\n  ')}`);
  }
  if (unknown.length > 0) throw new Error(`${id}: text for no real form:\n  ${unknown.join('\n  ')}`);
  return { id, formula, hydrogens, forms: codes.map((code) => ({ code, ...forms[code]! })) };
}
