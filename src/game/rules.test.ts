import { describe, expect, it } from 'vitest';
import type { Molecule } from '../chem/molecule.ts';
import { levels } from '../levels/index.ts';
import { connect, cycleBond, judge, startingMolecule } from './rules.ts';

const level = (id: string) => levels.find((l) => l.id === id)!;
const join = (start: Molecule, pairs: [number, number][]) =>
  pairs.reduce((molecule, [a, b]) => connect(molecule, a, b)!, start);

describe('connect', () => {
  const water = startingMolecule(level('h2o')); // H, H, O
  it('refuses a bond over the valence', () => {
    const hh = connect(water, 0, 1)!;
    expect(connect(hh, 0, 2)).toBeNull();
    expect(connect(hh, 0, 1)).toBeNull();
  });
  it('refuses a bond from an atom to itself', () => expect(connect(water, 2, 2)).toBeNull());
  it('stops at a triple bond', () => {
    const cc: Molecule = { atoms: ['C', 'C'], bonds: [{ a: 0, b: 1, order: 3 }] };
    expect(connect(cc, 1, 0)).toBeNull();
  });
});

it('cycles a bond through single, double, triple and none', () => {
  let molecule: Molecule = { atoms: ['C', 'C'], bonds: [{ a: 0, b: 1, order: 1 }] };
  const orders = [];
  for (let i = 0; i < 3; i++) {
    molecule = cycleBond(molecule, 0);
    orders.push(molecule.bonds[0]?.order ?? 0);
  }
  expect(orders).toEqual([2, 3, 0]);
});

describe('judge', () => {
  it('recognises both forms of C4H10 and fills the hydrogens in', () => {
    const { forms } = level('c4h10');
    const start = startingMolecule(level('c4h10'));
    const code = (name: string) => forms.find((form) => form.name.en === name)!.code;
    expect(start.atoms).toEqual(['C', 'C', 'C', 'C']);
    expect(judge(level('c4h10'), join(start, [[2, 0], [0, 3], [3, 1]]))).toEqual({ kind: 'form', code: code('Butane') });
    expect(judge(level('c4h10'), join(start, [[2, 0], [2, 3], [2, 1]]))).toEqual({ kind: 'form', code: code('Isobutane') });
  });
  it('reports too many bonds for the hydrogens', () => {
    const ring = join(startingMolecule(level('c4h10')), [[0, 1], [1, 2], [2, 3], [3, 0]]);
    expect(judge(level('c4h10'), ring)).toEqual({ kind: 'hydrogens', room: 8, needed: 10 });
  });
  it('reports a closed piece that leaves atoms out', () => {
    // C, C, H×6, O: one H2 and the rest closed into acetaldehyde.
    const split = join(startingMolecule(level('c2h6o')), [
      [2, 3], [0, 4], [0, 5], [0, 6], [0, 1], [1, 7], [1, 8], [1, 8],
    ]);
    expect(judge(level('c2h6o'), split)).toEqual({ kind: 'pieces' });
  });
});
