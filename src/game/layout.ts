import type { Molecule } from '../chem/molecule.ts';

export interface Point {
  x: number;
  y: number;
}
export interface Size {
  width: number;
  height: number;
}

const MARGIN = 52;
const BOND_LENGTH = 92;
const CLEARANCE = 104;

/** Loose atoms in rows that fill the board. Heavier atoms take the middle. */
export function spread({ atoms }: Molecule, { width, height }: Size): Point[] {
  const columns = Math.ceil(Math.sqrt((atoms.length * width) / height));
  const rows = Math.ceil(atoms.length / columns);
  const slots = atoms.map((_, i) => {
    const row = Math.floor(i / columns);
    const inRow = row === rows - 1 ? atoms.length - row * columns : columns;
    return {
      x: (width * ((i % columns) + 0.5)) / inRow,
      y: (height * (row + 0.5)) / rows,
    };
  });
  const fromCentre = (p: Point) => Math.hypot(p.x - width / 2, p.y - height / 2);
  slots.sort((p, q) => fromCentre(p) - fromCentre(q));
  const order = atoms
    .map((element, i) => ({ i, light: element === 'H' ? 1 : 0 }))
    .sort((p, q) => p.light - q.light || p.i - q.i);
  const points: Point[] = [];
  order.forEach(({ i }, slot) => (points[i] = slots[slot]!));
  return points;
}

/**
 * Draws the molecule neatly, starting from where the atoms are. If bonds end up
 * crossing, tries other starting places and keeps the drawing with the fewest crossings.
 * The anchor atom stays where it is, unless that would leave a crossing.
 */
export function tidy(molecule: Molecule, start: Point[], size: Size, anchor?: number): Point[] {
  let best = relax(molecule, start, size, anchor);
  let fewest = crossings(molecule, best);
  const linked = new Set(molecule.bonds.flatMap(({ a, b }) => [a, b]));
  for (let attempt = 1; attempt <= 12 && fewest > 0; attempt++) {
    // Bonded atoms restart on a circle, in a different order each time. Loose atoms stay put.
    const other = relax(
      molecule,
      start.map((p, i) => {
        if (!linked.has(i)) return p;
        const angle = i * attempt * 2.4;
        const radius = 40 + 12 * ((i * attempt) % 7);
        return {
          x: size.width / 2 + radius * Math.cos(angle),
          y: size.height / 2 + radius * Math.sin(angle),
        };
      }),
      size,
    );
    const count = crossings(molecule, other);
    if (count < fewest) {
      best = other;
      fewest = count;
    }
  }
  return best;
}

/**
 * Moves one atom while it is being dragged. Bonds act like string: atoms bonded
 * to it trail behind once the bond is taut, and everything else stays still. A
 * slack bond does not push, so an atom can be dragged onto its own neighbour.
 */
export function pull({ bonds }: Molecule, start: Point[], atom: number, to: Point, size: Size): Point[] {
  const points = start.map((p) => ({ ...p }));
  const held = points[atom]!;
  held.x = to.x;
  held.y = to.y;
  clamp(held, size);
  // Outwards from the held atom, so each atom follows the one nearer to the hand.
  const reached = new Set([atom]);
  for (const leader of reached) {
    for (const { a, b } of bonds) {
      const follower = a === leader ? b : b === leader ? a : leader;
      if (reached.has(follower)) continue;
      reached.add(follower);
      const p = points[leader]!;
      const q = points[follower]!;
      const distance = Math.hypot(q.x - p.x, q.y - p.y);
      if (distance <= BOND_LENGTH) continue;
      q.x = p.x + ((q.x - p.x) * BOND_LENGTH) / distance;
      q.y = p.y + ((q.y - p.y) * BOND_LENGTH) / distance;
    }
  }
  return points;
}

/** Pulls bonded atoms together and pushes the others apart. The anchor atom does not move. */
export function relax({ atoms, bonds }: Molecule, start: Point[], size: Size, anchor?: number): Point[] {
  const points = start.map((p) => ({ ...p }));
  const steps = 300;
  const between = bondDistances(atoms.length, bonds);
  for (let step = 0; step < steps; step++) {
    const strength = 0.5 * (1 - step / steps) + 0.05;
    for (let a = 0; a < atoms.length; a++) {
      for (let b = a + 1; b < atoms.length; b++) {
        const p = points[a]!;
        const q = points[b]!;
        const apart = between[a]![b]!;
        // A tiny offset separates atoms that sit exactly on top of each other.
        const dx = q.x - p.x || 0.01 * (b - a);
        const dy = q.y - p.y || 0.01;
        const distance = Math.hypot(dx, dy);
        // Atoms further along the chain want more room, which unfolds the drawing.
        const target =
          apart === 1 ? BOND_LENGTH : apart === Infinity ? CLEARANCE : BOND_LENGTH * (1 + 0.55 * (Math.min(apart, 4) - 1));
        if (apart !== 1 && distance >= target) continue;
        const shift = ((distance - target) / distance) * strength * (apart === 1 ? 0.5 : 0.3 / Math.min(apart, 4));
        p.x += dx * shift;
        p.y += dy * shift;
        q.x -= dx * shift;
        q.y -= dy * shift;
      }
    }
    if (anchor !== undefined) points[anchor] = { ...start[anchor]! };
    for (const p of points) clamp(p, size);
  }
  return points;
}

/** Number of bonds between every two atoms, Infinity when they are not connected. */
function bondDistances(count: number, bonds: Molecule['bonds']): number[][] {
  const table = Array.from({ length: count }, (_, i) =>
    Array.from({ length: count }, (_, j) => (i === j ? 0 : Infinity)),
  );
  for (const { a, b } of bonds) table[a]![b] = table[b]![a] = 1;
  for (let k = 0; k < count; k++) {
    for (let i = 0; i < count; i++) {
      for (let j = 0; j < count; j++) {
        table[i]![j] = Math.min(table[i]![j]!, table[i]![k]! + table[k]![j]!);
      }
    }
  }
  return table;
}

/** How many pairs of bonds cross each other. */
export function crossings({ bonds }: Molecule, points: Point[]): number {
  const side = (p: Point, q: Point, r: Point) =>
    Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  let count = 0;
  bonds.forEach((first, i) => {
    for (const second of bonds.slice(i + 1)) {
      if ([first.a, first.b].some((atom) => atom === second.a || atom === second.b)) continue;
      const [p, q, r, s] = [first.a, first.b, second.a, second.b].map((atom) => points[atom]!) as [Point, Point, Point, Point];
      if (side(p, q, r) !== side(p, q, s) && side(r, s, p) !== side(r, s, q)) count++;
    }
  });
  return count;
}

export function clamp(p: Point, { width, height }: Size): void {
  p.x = Math.min(width - MARGIN, Math.max(MARGIN, p.x));
  p.y = Math.min(height - MARGIN, Math.max(MARGIN, p.y));
}

/** Directions for the open bonds of an atom, placed in the widest gaps around it. */
export function openAngles(taken: number[], count: number): number[] {
  const TURN = 2 * Math.PI;
  if (taken.length === 0) {
    return Array.from({ length: count }, (_, i) => -Math.PI / 2 + (i * TURN) / count);
  }
  const sorted = taken.map((angle) => ((angle % TURN) + TURN) % TURN).sort((x, y) => x - y);
  const gaps = sorted.map((from, i) => ({
    from,
    width: (sorted[i + 1] ?? sorted[0]! + TURN) - from,
    dots: 0,
  }));
  for (let i = 0; i < count; i++) {
    gaps.reduce((best, gap) =>
      gap.width / (gap.dots + 1) > best.width / (best.dots + 1) ? gap : best,
    ).dots++;
  }
  return gaps.flatMap(({ from, width, dots }) =>
    Array.from({ length: dots }, (_, i) => from + (width * (i + 1)) / (dots + 1)),
  );
}
