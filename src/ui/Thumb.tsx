import type { Bond, Element } from '../chem/molecule.ts';
import { moleculeOf, parseCode } from '../chem/structure.ts';
import { spread, tidy, type Point } from '../game/layout.ts';

const SIZE = { width: 480, height: 480 };

interface Drawing {
  points: Point[];
  atoms: Element[];
  bonds: Bond[];
  viewBox: string;
}
const drawings = new Map<string, Drawing>();

/** A small drawing lies on its side, because the frames for it are wider than they are high. */
function draw(code: string): Drawing {
  const heavy = parseCode(code);
  // Water without its hydrogens would be a lone O.
  const { atoms, bonds } = heavy.atoms.length > 1 ? heavy : moleculeOf(code);
  const placed = tidy({ atoms, bonds }, spread({ atoms, bonds }, SIZE), SIZE);
  let longest = { length: 0, angle: 0 };
  for (const p of placed) {
    for (const q of placed) {
      const length = Math.hypot(q.x - p.x, q.y - p.y);
      if (length > longest.length) longest = { length, angle: Math.atan2(q.y - p.y, q.x - p.x) };
    }
  }
  const [cos, sin] = [Math.cos(-longest.angle), Math.sin(-longest.angle)];
  const points = placed.map(({ x, y }) => ({ x: x * cos - y * sin, y: x * sin + y * cos }));
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const [left, top] = [Math.min(...xs) - 30, Math.min(...ys) - 30];
  return {
    points,
    bonds,
    atoms,
    viewBox: `${left} ${top} ${Math.max(...xs) + 30 - left} ${Math.max(...ys) + 30 - top}`,
  };
}

/** A small, fixed drawing of a structure, without its hydrogens unless it has a single other atom. Its name should stand next to it. */
export function Thumb({ code }: { code: string }) {
  let drawing = drawings.get(code);
  if (!drawing) drawings.set(code, (drawing = draw(code)));
  const { points, atoms, bonds, viewBox } = drawing;
  return (
    <svg className="thumb" viewBox={viewBox} aria-hidden="true">
      {bonds.flatMap(({ a, b, order }) => {
        const p = points[a]!;
        const q = points[b]!;
        const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        return Array.from({ length: order }, (_, k) => {
          const shift = ((k - (order - 1) / 2) * 10) / length;
          const dx = -(q.y - p.y) * shift;
          const dy = (q.x - p.x) * shift;
          return <line key={`${a}-${b}-${k}`} x1={p.x + dx} y1={p.y + dy} x2={q.x + dx} y2={q.y + dy} />;
        });
      })}
      {points.map(({ x, y }, i) => (
        <text key={i} x={x} y={y} className={`atom-${atoms[i]}`}>
          {atoms[i]}
        </text>
      ))}
    </svg>
  );
}
