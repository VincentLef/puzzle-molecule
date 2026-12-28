import * as OCL from 'openchemlib';
import { describe, expect, it } from 'vitest';
import { canonicalCode } from './canonical.ts';
import { enumerateForms, labelledStructures } from './enumerate.ts';
import { isComplete, type Formula, type Molecule } from './molecule.ts';

const ethanol: Molecule = {
  atoms: ['C', 'C', 'O', 'H', 'H', 'H', 'H', 'H', 'H'],
  bonds: [
    [0, 1], [1, 2], [0, 3], [0, 4], [0, 5], [1, 6], [1, 7], [2, 8],
  ].map(([a, b]) => ({ a: a!, b: b!, order: 1 })),
};

function shuffled({ atoms, bonds }: Molecule, seed: number): Molecule {
  let s = seed;
  const random = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const order = atoms.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return {
    atoms: order.map((old) => atoms[old]!),
    bonds: bonds
      .map(({ a, b, order: o }) => ({ a: order.indexOf(b), b: order.indexOf(a), order: o }))
      .reverse(),
  };
}

/** Structure code from OpenChemLib, a library that shares no code with ours. */
function libraryCode({ atoms, bonds }: Molecule): string {
  const molecule = new OCL.Molecule(atoms.length, bonds.length);
  for (const element of atoms) molecule.addAtom(OCL.Molecule.getAtomicNoFromLabel(element));
  for (const { a, b, order } of bonds) molecule.setBondOrder(molecule.addBond(a, b), order);
  return molecule.getIDCode();
}

describe('isComplete', () => {
  it('accepts a finished molecule', () => expect(isComplete(ethanol)).toBe(true));
  it('rejects an open valence', () =>
    expect(isComplete({ ...ethanol, bonds: ethanol.bonds.slice(1) })).toBe(false));
  it('rejects separate pieces', () =>
    expect(
      isComplete({
        atoms: ['H', 'H', 'H', 'H'],
        bonds: [{ a: 0, b: 1, order: 1 }, { a: 2, b: 3, order: 1 }],
      }),
    ).toBe(false));
  it('rejects an atom over its valence', () =>
    expect(isComplete({ atoms: ['H', 'O'], bonds: [{ a: 0, b: 1, order: 2 }] })).toBe(false));
});

describe('canonicalCode', () => {
  it('ignores atom order for every form, including symmetric rings', () => {
    for (const formula of [{ C: 2, H: 6, O: 1 }, { C: 4, H: 8 }, { C: 3, H: 6, O: 1 }, { C: 6, H: 14 }]) {
      const seen = new Set<string>();
      for (const molecule of labelledStructures(formula)) {
        const code = canonicalCode(molecule);
        if (seen.has(code)) continue;
        seen.add(code);
        for (let seed = 1; seed <= 10; seed++) {
          expect(canonicalCode(shuffled(molecule, seed))).toBe(code);
        }
      }
    }
  });
});

describe('enumerateForms', () => {
  const cases: [string, Formula, number][] = [
    ['H2', { H: 2 }, 1],
    ['H2O', { H: 2, O: 1 }, 1],
    ['CO2', { C: 1, O: 2 }, 1],
    ['C3H8', { C: 3, H: 8 }, 1],
    ['C2H6O', { C: 2, H: 6, O: 1 }, 2],
    ['C3H6', { C: 3, H: 6 }, 2],
    ['C4H10', { C: 4, H: 10 }, 2],
    ['C2H4O', { C: 2, H: 4, O: 1 }, 3],
    ['C5H12', { C: 5, H: 12 }, 3],
    ['C4H8', { C: 4, H: 8 }, 5],
    ['C6H14', { C: 6, H: 14 }, 5],
    ['C4H10O', { C: 4, H: 10, O: 1 }, 7],
    ['C3H6O', { C: 3, H: 6, O: 1 }, 9],
  ];

  it.each(cases)('%s matches the plan and OpenChemLib', (_, formula, count) => {
    expect(enumerateForms(formula)).toHaveLength(count);
    const library = new Set<string>();
    for (const molecule of labelledStructures(formula)) library.add(libraryCode(molecule));
    expect(library.size).toBe(count);
  });

  it('finds nothing for an impossible formula', () => expect(enumerateForms({ C: 1, H: 3 })).toEqual([]));
});
