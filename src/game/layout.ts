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
/** Closer than this, between centres, two atoms are drawn over each other. */
const TOUCHING = 52;
/** The board is never narrower or lower than this, in board units. */
const MIN_WIDTH = 480;
const MIN_HEIGHT = 560;
/** Room for each atom, in square board units. A board with less is too busy. */
const ROOM = 30000;
/** A busy board shows at most this many units per pixel, which leaves atoms 30 pixels wide to grab. */
const MOST_UNITS = 50 / 30;

/**
 * The board for a frame of this many pixels, in the shape of the frame. A busy board gets
 * more units, so everything on it is drawn smaller: atoms, bonds and the distance at which
 * they link. `zoom` says how many times smaller than on a board with few atoms.
 */
export function fitBoard({ width, height }: Size, atoms: number): { size: Size; zoom: number } {
  const usual = Math.max(MIN_WIDTH / width, MIN_HEIGHT / height);
  const roomy = Math.min(Math.sqrt((atoms * ROOM) / (width * height)), MOST_UNITS);
  const units = Math.max(usual, roomy);
  return { size: { width: Math.round(width * units), height: Math.round(height * units) }, zoom: units / usual };
}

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

/** Lays out a new board, which also keeps atoms off each other. Slower than tidy. */
export const arrange = (molecule: Molecule, size: Size): Point[] =>
  untangle(molecule, spread(molecule, size), size, { attempts: 150, apart: true });

/**
 * Draws the molecule neatly, starting from where the atoms are. If bonds end up
 * crossing, tries other starting places and keeps the drawing with the fewest crossings.
 * The anchor atom stays where it is, unless that would leave a crossing.
 */
export const tidy = (molecule: Molecule, start: Point[], size: Size, anchor?: number): Point[] =>
  untangle(molecule, start, size, { attempts: 24, apart: false, anchor });

function untangle(
  molecule: Molecule,
  start: Point[],
  size: Size,
  { attempts, apart, anchor }: { attempts: number; apart: boolean; anchor?: number },
): Point[] {
  const rings = ringsOf(molecule);
  // An atom inside a ring hides the ring's bonds, which is as bad as a crossing.
  const faults = (points: Point[]) =>
    10 * (crossings(molecule, points) + enclosed(molecule, points, rings)) + (apart ? overlaps(points) : 0);
  let best = relax(molecule, start, size, anchor);
  let fewest = faults(best);
  const linked = new Set(molecule.bonds.flatMap(({ a, b }) => [a, b]));
  const groups = molecules(molecule).filter((group) => group.some((atom) => linked.has(atom)));
  for (let attempt = 1; attempt <= attempts && fewest > 0; attempt++) {
    // Each molecule restarts around a place of its own, in a different order each time.
    const seed = start.map((p) => p);
    groups.forEach((group, g) => {
      // Side by side, then one above the other, then along either diagonal.
      const along = (g + 0.5) / groups.length;
      const [x, y] = [[along, 0.5], [0.5, along], [along, along], [along, 1 - along]][attempt % 4]!;
      const centre = { x: size.width * x!, y: size.height * y! };
      group.forEach((atom, i) => {
        const angle = (i + 1) * attempt * 2.4;
        const radius = 40 + 12 * ((i * attempt) % 7);
        seed[atom] = { x: centre.x + radius * Math.cos(angle), y: centre.y + radius * Math.sin(angle) };
      });
      // A ring is laid out as a ring first: springs alone leave it crumpled.
      for (const ring of rings.filter((list) => list.every((atom) => group.includes(atom)))) {
        const radius = BOND_LENGTH / (2 * Math.sin(Math.PI / ring.length));
        const turn = attempt * 0.7;
        ring.forEach((atom, i) => {
          const angle = turn + (i * 2 * Math.PI) / ring.length;
          seed[atom] = { x: centre.x + radius * Math.cos(angle), y: centre.y + radius * Math.sin(angle) };
        });
        outward(molecule, ring, centre, seed);
      }
    });
    for (const p of seed) clamp(p, size);
    const other = relax(molecule, seed, size);
    const count = faults(other);
    if (count < fewest) {
      best = other;
      fewest = count;
    }
  }
  return best;
}

/**
 * Places whatever hangs off a ring outside it, each atom straight out from the ring's
 * centre, so that nothing lands on the ring's own bonds.
 */
function outward({ atoms, bonds }: Molecule, ring: number[], centre: Point, seed: Point[]): void {
  const near = atoms.map((): number[] => []);
  for (const { a, b } of bonds) {
    near[a]!.push(b);
    near[b]!.push(a);
  }
  const placed = new Set(ring);
  let shell = ring.map((atom) => ({ atom, from: seed[atom]! }));
  while (shell.length > 0) {
    const next: { atom: number; from: Point }[] = [];
    for (const { atom, from } of shell) {
      const waiting = near[atom]!.filter((other) => !placed.has(other));
      const away = Math.atan2(from.y - centre.y, from.x - centre.x);
      waiting.forEach((other, i) => {
        placed.add(other);
        // Several neighbours fan out around the direction away from the ring.
        const angle = away + (i - (waiting.length - 1) / 2) * 0.9;
        const at = { x: from.x + BOND_LENGTH * Math.cos(angle), y: from.y + BOND_LENGTH * Math.sin(angle) };
        seed[other] = at;
        next.push({ atom: other, from: at });
      });
    }
    shell = next;
  }
}

/** How many pairs of atoms are drawn over each other. */
export function overlaps(points: Point[]): number {
  let count = 0;
  points.forEach((p, i) => {
    for (const q of points.slice(i + 1)) if (Math.hypot(p.x - q.x, p.y - q.y) < TOUCHING) count++;
  });
  return count;
}

/** How many atoms sit inside a ring, where they cover its bonds. */
export function enclosed({ atoms, bonds }: Molecule, points: Point[], rings = ringsOf({ atoms, bonds })): number {
  let count = 0;
  for (const ring of rings) {
    const corners = ring.map((atom) => points[atom]!);
    atoms.forEach((_, atom) => {
      if (ring.includes(atom)) return;
      const { x, y } = points[atom]!;
      let within = false;
      corners.forEach((p, i) => {
        const q = corners[(i + 1) % corners.length]!;
        if (p.y > y !== q.y > y && x < p.x + ((y - p.y) * (q.x - p.x)) / (q.y - p.y)) within = !within;
      });
      if (within) count++;
    });
  }
  return count;
}

/** The atoms of each separate molecule on the board, by their place in `atoms`. */
export function molecules({ atoms, bonds }: Molecule): number[][] {
  const group = atoms.map((_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i]!)));
  for (const { a, b } of bonds) group[root(a)] = root(b);
  const members = new Map<number, number[]>();
  atoms.forEach((_, i) => {
    const key = root(i);
    members.set(key, [...(members.get(key) ?? []), i]);
  });
  return [...members.values()];
}

/** The smallest ring through each bond that lies on one, each ring once, in order around it. */
export function ringsOf({ atoms, bonds }: Molecule): number[][] {
  const near = atoms.map((): number[] => []);
  for (const { a, b } of bonds) {
    near[a]!.push(b);
    near[b]!.push(a);
  }
  const found = new Map<string, number[]>();
  for (const { a, b } of bonds) {
    // The shortest way back from b to a without this bond closes the smallest ring through it.
    const from = new Map([[b, [b]]]);
    const queue = [b];
    for (const atom of queue) {
      if (atom === a) break;
      for (const next of near[atom]!) {
        if (from.has(next) || (atom === b && next === a)) continue;
        from.set(next, [...from.get(atom)!, next]);
        queue.push(next);
      }
    }
    const ring = from.get(a);
    if (!ring || ring.length < 3) continue;
    const key = [...ring].sort((x, y) => x - y).join();
    if (!found.has(key)) found.set(key, ring);
  }
  return [...found.values()];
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
