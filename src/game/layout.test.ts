import { expect, it } from 'vitest';
import { canonicalCode } from '../chem/canonical.ts';
import { labelledStructures } from '../chem/enumerate.ts';
import { formulaAtoms, type Molecule } from '../chem/molecule.ts';
import { levels } from '../levels/index.ts';
import { crossings, fitBoard, openAngles, pull, spread, tidy, type Point } from './layout.ts';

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

it('draws a busy board smaller, but never too small to grab', () => {
  const computer = { width: 620, height: 645 };
  const phone = { width: 371, height: 412 };
  for (const frame of [computer, phone]) {
    const few = fitBoard(frame, 8);
    const many = fitBoard(frame, 23);
    expect(few.zoom).toBe(1);
    expect(many.zoom).toBeGreaterThan(1.2);
    expect(many.size.width / few.size.width).toBeCloseTo(many.zoom, 1);
    // An atom is 50 units wide.
    expect((50 * frame.width) / many.size.width).toBeGreaterThan(29.9);
  }
  // Atoms on a very small phone are already as small as they should get.
  expect(fitBoard({ width: 240, height: 280 }, 24).zoom).toBe(1);
});
