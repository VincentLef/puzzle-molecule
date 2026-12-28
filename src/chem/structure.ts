import { canonicalCode } from './canonical.ts';
import {
  MAX_BOND_ORDER,
  countPieces,
  fillHydrogens,
  freeValences,
  type Bond,
  type Element,
  type Molecule,
} from './molecule.ts';

const ORDERS = ['', '-', '=', '#'];

/** A structure read back from its code. `hydrogens` counts the hydrogens on each atom. */
export interface Structure {
  atoms: Element[];
  hydrogens: number[];
  bonds: Bond[];
}

export function parseCode(code: string): Structure {
  const [names = '', links = ''] = code.split('|');
  const atoms: Element[] = [];
  const hydrogens: number[] = [];
  for (const name of names.split('.')) {
    const [, element, h] = /^(Cl|Br|[A-Z])(H\d*)?$/.exec(name)!;
    atoms.push(element as Element);
    hydrogens.push(h ? Number(h.slice(1) || 1) : 0);
  }
  const bonds = links
    .split(',')
    .filter(Boolean)
    .map((link) => {
      const [, a, symbol, b] = /^(\d+)([-=#])(\d+)$/.exec(link)!;
      return { a: Number(a), b: Number(b), order: ORDERS.indexOf(symbol!) };
    });
  return { atoms, hydrogens, bonds };
}

/** The structure as a molecule, with every hydrogen as an atom of its own. */
export function moleculeOf(code: string): Molecule {
  const { atoms, bonds } = parseCode(code);
  return fillHydrogens({ atoms, bonds });
}

/**
 * Every complete structure reached by moving one bond: one bond is cut, or made
 * weaker by one, and another is added. The hydrogens are left out of the molecule
 * and move wherever there is room. Atoms keep their place in the list.
 */
export function oneBondAway({ atoms, bonds }: Molecule): { code: string; molecule: Molecule }[] {
  const from = canonicalCode(fillHydrogens({ atoms, bonds }));
  const reached = new Map<string, Molecule>();
  const change = (list: Bond[], a: number, b: number, by: number): Bond[] => {
    const same = (bond: Bond) => (bond.a === a && bond.b === b) || (bond.a === b && bond.b === a);
    if (!list.some(same)) return [...list, { a, b, order: by }];
    return list
      .map((bond) => (same(bond) ? { ...bond, order: bond.order + by } : bond))
      .filter(({ order }) => order > 0);
  };
  for (const cut of bonds) {
    const rest = change(bonds, cut.a, cut.b, -1);
    const free = freeValences({ atoms, bonds: rest });
    for (let a = 0; a < atoms.length; a++) {
      for (let b = a + 1; b < atoms.length; b++) {
        if (free[a]! < 1 || free[b]! < 1) continue;
        const molecule = { atoms, bonds: change(rest, a, b, 1) };
        if (molecule.bonds.some(({ order }) => order > MAX_BOND_ORDER) || countPieces(molecule) > 1) continue;
        const code = canonicalCode(fillHydrogens(molecule));
        if (code !== from && !reached.has(code)) reached.set(code, molecule);
      }
    }
  }
  return [...reached].map(([code, molecule]) => ({ code, molecule }));
}

/** The separate molecules on the board, each with its own atoms. */
export function pieces({ atoms, bonds }: Molecule): Molecule[] {
  const seen = new Set<number>();
  return atoms.flatMap((_, first) => {
    if (seen.has(first)) return [];
    const members = new Set([first]);
    for (const atom of members) {
      for (const { a, b } of bonds) {
        if (a === atom) members.add(b);
        if (b === atom) members.add(a);
      }
    }
    members.forEach((atom) => seen.add(atom));
    const list = [...members];
    return [
      {
        atoms: list.map((atom) => atoms[atom]!),
        bonds: bonds
          .filter(({ a }) => members.has(a))
          .map(({ a, b, order }) => ({ a: list.indexOf(a), b: list.indexOf(b), order })),
      },
    ];
  });
}

/** Several molecules side by side as one list of atoms. */
export function together(molecules: Molecule[]): Molecule {
  const all: Molecule = { atoms: [], bonds: [] };
  for (const { atoms, bonds } of molecules) {
    const offset = all.atoms.length;
    all.atoms.push(...atoms);
    all.bonds.push(...bonds.map(({ a, b, order }) => ({ a: a + offset, b: b + offset, order })));
  }
  return all;
}

/**
 * The fewest cuts that turn one set of atoms into another, trying every way to
 * match their atoms. A double bond takes two cuts. Meant for up to about ten atoms.
 */
export function fewestCuts(start: Molecule, goal: Molecule): number {
  const table = ({ atoms, bonds }: Molecule) => {
    const orders = atoms.map(() => atoms.map(() => 0));
    for (const { a, b, order } of bonds) orders[a]![b] = orders[b]![a] = order;
    return orders;
  };
  const before = table(start);
  const after = table(goal);
  const match: number[] = [];
  let best = Infinity;
  const place = (atom: number, cuts: number) => {
    if (cuts >= best) return;
    if (atom === start.atoms.length) {
      best = cuts;
      return;
    }
    goal.atoms.forEach((element, to) => {
      if (element !== start.atoms[atom] || match.slice(0, atom).includes(to)) return;
      match[atom] = to;
      let more = 0;
      for (let other = 0; other < atom; other++) {
        more += Math.max(0, before[atom]![other]! - after[to]![match[other]!]!);
      }
      place(atom + 1, cuts + more);
    });
  };
  place(0, 0);
  return best;
}
