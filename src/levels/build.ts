import { enumerateForms } from '../chem/enumerate.ts';
import type { Formula } from '../chem/molecule.ts';
import { oneBondAway, parseCode } from '../chem/structure.ts';
import { inEvery } from '../i18n/language.ts';
import type { FormText, LevelDefinition } from './definitions.ts';

export interface Level {
  id: string;
  formula: Formula;
  hydrogens: 'manual' | 'auto';
  forms: ({ code: string } & FormText)[];
  /** The discovery map: pairs of forms, by place in `forms`, that are one moved bond apart. */
  links: [number, number][];
}

export function buildLevel({ id, formula, hydrogens, forms }: LevelDefinition): Level {
  const codes = enumerateForms(formula);
  const incomplete = codes.filter((code) => !inEvery(forms[code]?.name) || !inEvery(forms[code]?.about));
  const unknown = Object.keys(forms).filter((code) => !codes.includes(code));
  if (codes.length === 0) throw new Error(`${id}: no valid structure has this formula`);
  if (incomplete.length > 0) {
    throw new Error(`${id}: forms without a name or explanation in every language:\n  ${incomplete.join('\n  ')}`);
  }
  if (unknown.length > 0) throw new Error(`${id}: text for no real form:\n  ${unknown.join('\n  ')}`);
  const near = codes.map((code) => oneBondAway(parseCode(code)).map((next) => codes.indexOf(next.code)));
  const links = near.flatMap((list, from) =>
    list.filter((to) => to > from).sort((x, y) => x - y).map((to): [number, number] => [from, to]),
  );
  codes.forEach((code, i) => {
    const { becomes } = forms[code]!;
    if (becomes && (hydrogens !== 'auto' || !near[i]!.includes(codes.indexOf(becomes)))) {
      throw new Error(`${id}: ${code} cannot turn into ${becomes} by moving one bond`);
    }
  });
  return { id, formula, hydrogens, forms: codes.map((code) => ({ code, ...forms[code]! })), links };
}
