import { expect, it } from 'vitest';
import { canonicalCode } from '../chem/canonical.ts';
import { labelledStructures } from '../chem/enumerate.ts';
import { formulaAtoms, type Molecule } from '../chem/molecule.ts';
import { levels } from '../levels/index.ts';
import { crossings, openAngles, spread, tidy, type Point } from './layout.ts';

const sizes = [{ width: 800, height: 560 }, { width: 480, height: 640 }];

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
        points = tidy(partial, points, size);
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
