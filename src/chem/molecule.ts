/** Usual neutral valences. Molecules that break this model (CO, O3, nitro…) are out of scope. */
export const VALENCE = { H: 1, C: 4, N: 3, O: 2, F: 1, Cl: 1, Br: 1 } as const;
export type Element = keyof typeof VALENCE;
export type Formula = Partial<Record<Element, number>>;

/** A bond between two atoms, given by their index in `Molecule.atoms`. */
export interface Bond {
  a: number;
  b: number;
  order: number;
}

export interface Molecule {
  atoms: Element[];
  bonds: Bond[];
}

export const MAX_BOND_ORDER = 3;

/** Bonds each atom can still make. Negative means the atom is over its valence. */
export function freeValences({ atoms, bonds }: Molecule): number[] {
  const free = atoms.map((element) => VALENCE[element] as number);
  for (const { a, b, order } of bonds) {
    free[a]! -= order;
    free[b]! -= order;
  }
  return free;
}

/** Number of separate pieces. */
export function countPieces({ atoms, bonds }: Molecule): number {
  const parent = atoms.map((_, i) => i);
  const root = (i: number): number => (parent[i] === i ? i : root(parent[i]!));
  let pieces = atoms.length;
  for (const { a, b } of bonds) {
    const ra = root(a);
    const rb = root(b);
    if (ra !== rb) {
      parent[ra] = rb;
      pieces--;
    }
  }
  return pieces;
}

/** Every atom has its exact valence and everything is in one piece. */
export function isComplete(molecule: Molecule): boolean {
  return (
    molecule.atoms.length > 0 &&
    freeValences(molecule).every((free) => free === 0) &&
    countPieces(molecule) === 1
  );
}

/** Adds the hydrogens that fill every open valence. */
export function fillHydrogens(molecule: Molecule): Molecule {
  const atoms = [...molecule.atoms];
  const bonds = [...molecule.bonds];
  freeValences(molecule).forEach((free, i) => {
    for (let k = 0; k < free; k++) {
      bonds.push({ a: i, b: atoms.length, order: 1 });
      atoms.push('H');
    }
  });
  return { atoms, bonds };
}

/** Formula with carbon first, then hydrogen, then the rest alphabetically. Ammonia is written NH3. */
export function formulaParts(formula: Formula): [Element, number][] {
  const rank = (e: Element) => (e === 'C' || (e === 'N' && !formula.C) ? 0 : e === 'H' ? 1 : 2);
  return (Object.entries(formula) as [Element, number][])
    .filter(([, count]) => count > 0)
    .sort(([x], [y]) => rank(x) - rank(y) || x.localeCompare(y));
}

export function formulaAtoms(formula: Formula): Element[] {
  return formulaParts(formula).flatMap(([element, count]) => Array<Element>(count).fill(element));
}
