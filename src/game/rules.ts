import { canonicalCode } from '../chem/canonical.ts';
import {
  MAX_BOND_ORDER,
  countPieces,
  fillHydrogens,
  formulaAtoms,
  freeValences,
  isComplete,
  type Molecule,
} from '../chem/molecule.ts';
import type { Level } from '../levels/build.ts';

/** The interaction rules of the board. Pure functions, so they are easy to change and test. */

export function startingMolecule({ formula, hydrogens }: Level): Molecule {
  const atoms = formulaAtoms(hydrogens === 'auto' ? { ...formula, H: 0 } : formula);
  return { atoms, bonds: [] };
}

/** Bonds two atoms, or strengthens their bond by one. Null when valence forbids it. */
export function connect(molecule: Molecule, a: number, b: number): Molecule | null {
  if (a === b) return null;
  const free = freeValences(molecule);
  if (free[a]! < 1 || free[b]! < 1) return null;
  const index = findBond(molecule, a, b);
  if (index === -1) {
    return { ...molecule, bonds: [...molecule.bonds, { a, b, order: 1 }] };
  }
  const order = molecule.bonds[index]!.order + 1;
  return order > MAX_BOND_ORDER ? null : withOrder(molecule, index, order);
}

/** Single, double, triple, then none. Skips straight to none when valence allows no more. */
export function cycleBond(molecule: Molecule, index: number): Molecule {
  const { a, b } = molecule.bonds[index]!;
  return (
    connect(molecule, a, b) ?? {
      ...molecule,
      bonds: molecule.bonds.filter((_, i) => i !== index),
    }
  );
}

export type Verdict =
  | { kind: 'open'; bondsLeft: number }
  | { kind: 'pieces' }
  /** Auto-hydrogen levels: open bonds do not match the hydrogens to place. */
  | { kind: 'hydrogens'; room: number; needed: number }
  | { kind: 'form'; code: string };

/** Says how far the board is from a finished structure. */
export function judge(level: Level, molecule: Molecule): Verdict {
  let candidate = molecule;
  if (level.hydrogens === 'auto') {
    const room = freeValences(molecule).reduce((sum, free) => sum + free, 0);
    const needed = level.formula.H ?? 0;
    if (room !== needed) return { kind: 'hydrogens', room, needed };
    candidate = fillHydrogens(molecule);
  }
  if (isComplete(candidate)) return { kind: 'form', code: canonicalCode(candidate) };
  const open = freeValences(candidate).reduce((sum, free) => sum + free, 0);
  if (open === 0 && countPieces(candidate) > 1) return { kind: 'pieces' };
  return { kind: 'open', bondsLeft: Math.ceil(open / 2) };
}

function findBond({ bonds }: Molecule, a: number, b: number): number {
  return bonds.findIndex((bond) => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a));
}

function withOrder(molecule: Molecule, index: number, order: number): Molecule {
  return {
    ...molecule,
    bonds: molecule.bonds.map((bond, i) => (i === index ? { ...bond, order } : bond)),
  };
}
