import { enumerateForms } from '../chem/enumerate.ts';
import type { Formula } from '../chem/molecule.ts';
import type { LevelDefinition } from './definitions.ts';

export interface Level {
  id: string;
  formula: Formula;
  hydrogens: 'manual' | 'auto';
  forms: { code: string; name: string }[];
}

export function buildLevel({ id, formula, hydrogens, names }: LevelDefinition): Level {
  const codes = enumerateForms(formula);
  const unnamed = codes.filter((code) => !names[code]);
  const unknown = Object.keys(names).filter((code) => !codes.includes(code));
  if (codes.length === 0) throw new Error(`${id}: no valid structure has this formula`);
  if (unnamed.length > 0) throw new Error(`${id}: forms without a name:\n  ${unnamed.join('\n  ')}`);
  if (unknown.length > 0) throw new Error(`${id}: names for no real form:\n  ${unknown.join('\n  ')}`);
  return { id, formula, hydrogens, forms: codes.map((code) => ({ code, name: names[code]! })) };
}
