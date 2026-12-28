import { expect, it } from 'vitest';
import { canonicalCode } from '../chem/canonical.ts';
import { labelledStructures } from '../chem/enumerate.ts';
import { formulaAtoms, type Molecule } from '../chem/molecule.ts';
import { levels } from '../levels/index.ts';
import { formOnBoard } from './rules.ts';
import { mysteryLevels } from './store.ts';
import { crossings, openAngles, pull, spread, tidy, type Point } from './layout.ts';

const sizes = [{ width: 800, height: 560 }, { width: 480, height: 640 }, { width: 1250, height: 560 }];

/** One drawing per form, with its hydrogens as atoms: the busiest boards a level can show. */
const drawings = levels.flatMap(({ formula }) => {
  const byCode = new Map<string, Molecule>();
  for (const molecule of labelledStructures(formula)) byCode.set(canonicalCode(molecule), molecule);
  return [...byCode.values()];
});

const nearest = (points: Point[]) =>
  Math.min(...points.flatMap((p, i) => points.slice(i + 1).map((q) => Math.hypot(p.x - q.x, p.y - q.y))));

it('builds every form bond by bond without crossings or overlaps', () => {
  for (const size of sizes) {
    for (const { atoms, bonds } of drawings) {
      let points = spread({ atoms, bonds: [] }, size);
      for (let count = 1; count <= bonds.length; count++) {
        const partial = { atoms, bonds: bonds.slice(0, count) };
        points = tidy(partial, points, size, bonds[count - 1]!.b);
        expect(crossings(partial, points)).toBe(0);
      }
      // Discs have a radius of 25.
      expect(nearest(points)).toBeGreaterThan(54);
      for (const { x, y } of points) {
        expect(x).toBeGreaterThanOrEqual(50);
        expect(x).toBeLessThanOrEqual(size.width - 50);
        expect(y).toBeGreaterThanOrEqual(50);
        expect(y).toBeLessThanOrEqual(size.height - 50);
      }
    }
  }
});

it('fits the forms of a mystery on the lower board of a phone', () => {
  const size = { width: 480, height: 400 };
  for (const level of mysteryLevels) {
    for (const { code } of level.forms) {
      const molecule = formOnBoard(level, code);
      const points = tidy(molecule, spread({ ...molecule, bonds: [] }, size), size);
      expect(crossings(molecule, points)).toBe(0);
      expect(nearest(points)).toBeGreaterThan(54);
    }
  }
});

it('spreads loose atoms far enough apart to tap', () => {
  for (const size of sizes) {
    for (const { formula } of levels) {
      expect(nearest(spread({ atoms: formulaAtoms(formula), bonds: [] }, size))).toBeGreaterThan(80);
    }
  }
});

it('puts open bonds in the widest gaps', () => {
  expect(openAngles([], 4)).toHaveLength(4);
  const [only] = openAngles([0, Math.PI / 2], 1);
  expect(only).toBeCloseTo((5 * Math.PI) / 4);
});

it('drags bonded atoms along like beads on a string, and leaves the rest alone', () => {
  const size = sizes[0]!;
  const chain: Molecule = { atoms: ['C', 'C', 'C', 'C'], bonds: [{ a: 0, b: 1, order: 1 }, { a: 2, b: 1, order: 1 }] };
  const start = [{ x: 100, y: 300 }, { x: 190, y: 300 }, { x: 280, y: 300 }, { x: 600, y: 100 }];
  const far = pull(chain, start, 0, { x: 100, y: 500 }, size);
  expect(far[0]).toEqual({ x: 100, y: 500 });
  expect(Math.hypot(far[1]!.x - far[0]!.x, far[1]!.y - far[0]!.y)).toBeCloseTo(92);
  expect(Math.hypot(far[2]!.x - far[1]!.x, far[2]!.y - far[1]!.y)).toBeCloseTo(92);
  expect(far[3]).toEqual(start[3]);
  // Towards its neighbour the string is slack, so nothing else moves.
  expect(pull(chain, start, 0, { x: 170, y: 300 }, size).slice(1)).toEqual(start.slice(1));
});
