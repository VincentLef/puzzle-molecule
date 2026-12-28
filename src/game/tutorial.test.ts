import { describe, expect, it } from 'vitest';
import type { Molecule } from '../chem/molecule.ts';
import { lessons } from '../levels/tutorial.ts';
import { connect, cycleBond, judge, startingMolecule } from './rules.ts';
import { instruction, nextMove } from './tutorial.ts';

const [first, second] = lessons as [(typeof lessons)[0], (typeof lessons)[0]];

/** Follows the hand to the end, from any board. Gives the forms found and every line said. */
function follow(level: typeof first, start: Molecule) {
  let molecule = start;
  const found: string[] = [];
  const said: string[] = [];
  for (let step = 0; step < 30; step++) {
    const verdict = judge(level, molecule);
    if (verdict.kind === 'form' && !found.includes(verdict.code)) found.push(verdict.code);
    said.push(instruction(level, molecule, found, null, step > 0, 'en'));
    const move = nextMove(level, molecule, found);
    if (!move) return { found, said };
    molecule =
      move.kind === 'drag'
        ? connect(molecule, move.a, move.b)!
        : cycleBond(molecule, molecule.bonds.findIndex(({ a, b }) => a === move.a && b === move.b));
  }
  throw new Error('The hand never reaches the end');
}

describe('the hand', () => {
  it('teaches dragging first, then double bonds', () => {
    const { found, said } = follow(first, startingMolecule(first));
    expect(found).toHaveLength(1);
    expect(said).toHaveLength(5);
    expect(said[0]).toMatch(/^Drag an oxygen/);
    expect(said[2]).toMatch(/double bond/);
  });
  it('leads to both forms, taking the first one apart', () => {
    const { found, said } = follow(second, startingMolecule(second));
    expect(found).toHaveLength(2);
    expect(said.some((line) => /one more molecule/.test(line))).toBe(true);
    expect(said.at(-1)).toMatch(/found every form/);
  });
  it('finds a way on from every possible drawing', () => {
    for (const level of lessons) {
      const seen = new Map<string, Molecule>();
      const visit = (molecule: Molecule) => {
        const key = JSON.stringify(molecule.bonds);
        if (seen.has(key)) return;
        seen.set(key, molecule);
        for (const [a, b] of [[0, 1], [0, 2], [1, 2]] as const) {
          const next = connect(molecule, a, b);
          if (next) visit(next);
        }
      };
      visit(startingMolecule(level));
      expect(seen.size).toBeGreaterThan(10);
      for (const molecule of seen.values()) expect(follow(level, molecule).found).toHaveLength(level.forms.length);
    }
  });
});
