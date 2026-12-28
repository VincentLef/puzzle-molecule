import { canonicalCode } from './canonical.ts';
import {
  MAX_BOND_ORDER,
  VALENCE,
  countPieces,
  fillHydrogens,
  formulaAtoms,
  type Bond,
  type Formula,
  type Molecule,
} from './molecule.ts';

/**
 * Every labelled way to connect the atoms of a formula. The same structure comes
 * up many times, once per numbering of its atoms. Meant for development: the
 * number of cases explodes beyond about seven non-hydrogen atoms.
 */
export function* labelledStructures(formula: Formula): Generator<Molecule> {
  const atoms = formulaAtoms({ ...formula, H: 0 });
  const hydrogens = formula.H ?? 0;
  if (atoms.length === 0) {
    if (hydrogens === 2) yield { atoms: ['H', 'H'], bonds: [{ a: 0, b: 1, order: 1 }] };
    return;
  }

  // Valences not used by hydrogens must pair up into bonds between the other atoms.
  const spare = atoms.reduce((sum, element) => sum + VALENCE[element], 0) - hydrogens;
  if (spare < 0 || spare % 2 !== 0) return;

  const pairs = atoms.flatMap((_, a) => atoms.slice(a + 1).map((_, k) => ({ a, b: a + 1 + k })));
  const free = atoms.map((element) => VALENCE[element] as number);
  const bonds: Bond[] = [];

  function* place(index: number, left: number): Generator<Molecule> {
    if (left === 0) {
      const skeleton = { atoms, bonds: bonds.map((bond) => ({ ...bond })) };
      if (countPieces(skeleton) === 1) yield fillHydrogens(skeleton);
      return;
    }
    const pair = pairs[index];
    if (!pair) return;
    const { a, b } = pair;
    yield* place(index + 1, left);
    const most = Math.min(MAX_BOND_ORDER, left, free[a]!, free[b]!);
    for (let order = 1; order <= most; order++) {
      free[a]! -= order;
      free[b]! -= order;
      bonds.push({ a, b, order });
      yield* place(index + 1, left - order);
      bonds.pop();
      free[a]! += order;
      free[b]! += order;
    }
  }

  yield* place(0, spare / 2);
}

/** Codes of every distinct structure of a formula, sorted. */
export function enumerateForms(formula: Formula): string[] {
  const codes = new Set<string>();
  for (const molecule of labelledStructures(formula)) codes.add(canonicalCode(molecule));
  return [...codes].sort();
}
