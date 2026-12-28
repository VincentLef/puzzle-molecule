import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { freeValences } from '../chem/molecule.ts';
import { openAngles, type Point } from '../game/layout.ts';
import { judge } from '../game/rules.ts';
import { useGame } from '../game/store.ts';
import { useTween } from './useTween.ts';

const NAMES = { H: 'Hydrogen', C: 'Carbon', N: 'Nitrogen', O: 'Oxygen', F: 'Fluorine', Cl: 'Chlorine', Br: 'Bromine' };
const LANDSCAPE = { width: 800, height: 560 };
const PORTRAIT = { width: 480, height: 640 };
const RADIUS = 25;
/** How close to an atom a finger may land, in board units. */
const REACH = 46;
/** Movement below this is a tap, not a drag. */
const TAP = 10;

interface Drag {
  atom: number;
  pointer: number;
  from: Point;
  to: Point;
}

/**
 * Drag from atom to atom to bond them, or drop on empty space to move the atom.
 * Tapping one atom and then another also bonds them. Tapping a bond cycles it.
 */
export function Board() {
  const { molecule, points: target, size, level, feedback, bond, tapBond, move, resize } = useGame();
  const points = useTween(target);
  const svg = useRef<SVGSVGElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    const query = matchMedia('(orientation: portrait)');
    const update = () => resize(query.matches ? PORTRAIT : LANDSCAPE);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, [resize]);

  useEffect(() => {
    setPicked(null);
    setDrag(null);
  }, [level]);

  const locate = (event: PointerEvent): Point => {
    const matrix = svg.current!.getScreenCTM()!.inverse();
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    return { x, y };
  };

  const atomNear = (spot: Point, except: number): number | null => {
    let best: number | null = null;
    let nearest = REACH;
    points.forEach((p, i) => {
      const distance = Math.hypot(p.x - spot.x, p.y - spot.y);
      if (i !== except && distance < nearest) {
        best = i;
        nearest = distance;
      }
    });
    return best;
  };

  const pick = (atom: number) => {
    if (picked === null) setPicked(atom);
    else {
      setPicked(null);
      bond(picked, atom);
    }
  };

  // Takes the spot from the event: after a quick swipe the last move may not have rendered yet.
  const release = ({ atom, from }: Drag, to: Point) => {
    setDrag(null);
    if (Math.hypot(to.x - from.x, to.y - from.y) < TAP) {
      pick(atom);
      return;
    }
    setPicked(null);
    const other = atomNear(to, atom);
    const home = points[atom]!;
    if (other !== null) bond(atom, other);
    // A drop back on the same atom is a change of mind.
    else if (Math.hypot(to.x - home.x, to.y - home.y) > REACH) move(atom, to);
  };

  const onKey = (action: () => void) => (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    action();
  };

  const free = freeValences(molecule);
  const complete = judge(level, molecule).kind === 'form';
  const hover = drag ? atomNear(drag.to, drag.atom) : null;

  return (
    <svg
      ref={svg}
      className="board"
      viewBox={`0 0 ${size.width} ${size.height}`}
      role="group"
      aria-label="Board"
      onPointerMove={(event) => {
        if (drag?.pointer === event.pointerId) setDrag({ ...drag, to: locate(event) });
      }}
      onPointerUp={(event) => {
        if (drag?.pointer === event.pointerId) release(drag, locate(event));
      }}
      onPointerCancel={() => setDrag(null)}
    >
      {molecule.bonds.map(({ a, b, order }, i) => {
        const p = points[a]!;
        const q = points[b]!;
        const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const nx = -(q.y - p.y) / length;
        const ny = (q.x - p.x) / length;
        const kind = ['', 'Single', 'Double', 'Triple'][order];
        return (
          <g
            key={`${a}-${b}`}
            className="bond"
            role="button"
            tabIndex={0}
            data-bond={`${a}-${b}`}
            aria-label={`${kind} bond, ${NAMES[molecule.atoms[a]!]} ${a + 1} to ${NAMES[molecule.atoms[b]!]} ${b + 1}`}
            onClick={() => tapBond(i)}
            onKeyDown={onKey(() => tapBond(i))}
          >
            <line className="bond-hit" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
            {Array.from({ length: order }, (_, k) => {
              const shift = (k - (order - 1) / 2) * 9;
              return (
                <line
                  key={k}
                  className="stroke"
                  x1={p.x + nx * shift}
                  y1={p.y + ny * shift}
                  x2={q.x + nx * shift}
                  y2={q.y + ny * shift}
                />
              );
            })}
          </g>
        );
      })}

      {drag && (
        <line
          className="stroke drawing"
          x1={points[drag.atom]!.x}
          y1={points[drag.atom]!.y}
          x2={hover === null ? drag.to.x : points[hover]!.x}
          y2={hover === null ? drag.to.y : points[hover]!.y}
        />
      )}

      {molecule.atoms.map((element, i) => {
        const p = points[i]!;
        const taken = molecule.bonds
          .filter(({ a, b }) => a === i || b === i)
          .map(({ a, b }) => {
            const other = points[a === i ? b : a]!;
            return Math.atan2(other.y - p.y, other.x - p.x);
          });
        const refused = feedback?.kind === 'refused' && feedback.atom === i;
        const state = picked === i || drag?.atom === i || hover === i ? ' active' : '';
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <g
              // A new key replays the shake each time a bond is refused.
              key={refused ? feedback.at : 0}
              className={`atom atom-${element}${state}${refused ? ' refused' : ''}`}
              role="button"
              tabIndex={0}
              data-atom={i}
              aria-pressed={picked === i}
              aria-label={`${NAMES[element]} ${i + 1}, ${free[i]} open`}
              onPointerDown={(event) => {
                if (drag || event.button !== 0) return;
                svg.current!.setPointerCapture(event.pointerId);
                const spot = locate(event);
                setDrag({ atom: i, pointer: event.pointerId, from: spot, to: spot });
              }}
              onKeyDown={onKey(() => pick(i))}
            >
              <circle className="atom-hit" r={RADIUS + 14} />
              {openAngles(taken, free[i]!).map((angle, k) => {
                const x = Math.cos(angle);
                const y = Math.sin(angle);
                // Once the skeleton is right, the open bonds become hydrogens.
                return complete ? (
                  <g key={k} className="filled">
                    <line className="stroke" x1={x * RADIUS} y1={y * RADIUS} x2={x * 34} y2={y * 34} />
                    <text x={x * 43} y={y * 43}>H</text>
                  </g>
                ) : (
                  <circle key={k} className="open" cx={x * (RADIUS + 9)} cy={y * (RADIUS + 9)} r={3.5} />
                );
              })}
              <circle className="disc" r={RADIUS} />
              <text className="symbol">{element}</text>
            </g>
          </g>
        );
      })}
    </svg>
  );
}
