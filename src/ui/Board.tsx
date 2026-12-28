import { Suspense, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { freeValences, type Element } from '../chem/molecule.ts';
import { openAngles, pull, type Point } from '../game/layout.ts';
import { connect, judge, settled } from '../game/rules.ts';
import { useGame } from '../game/store.ts';
import type { Move } from '../game/tutorial.ts';
import type { Colour } from './chalk.ts';
import { ChalkCircle, ChalkDot, ChalkLetter, ChalkLine } from './ChalkMarks.tsx';
import { Notes } from './Backdrop.tsx';
import { Hand } from './Hand.tsx';
import { useTween } from './useTween.ts';

const NAMES = { H: 'Hydrogen', C: 'Carbon', N: 'Nitrogen', O: 'Oxygen', F: 'Fluorine', Cl: 'Chlorine', Br: 'Bromine' };
const COLOURS: Record<Element, Colour> = {
  H: 'hydrogen', C: 'chalk', N: 'accent', O: 'oxygen', F: 'chalk', Cl: 'chalk', Br: 'chalk',
};
/** The board is never narrower or lower than this, in board units. */
const MIN_WIDTH = 480;
const MIN_HEIGHT = 560;
const RADIUS = 25;
/** Where a bond meets the circle of an atom, from its centre. */
const RIM = RADIUS - 1;
/** Dropping an atom this close to another bonds them, between centres, in board units. */
const REACH = 100;
/**
 * A drop right on top of an atom. Needed to strengthen an existing bond, because
 * bonded atoms already rest within REACH, and to be told that a bond is refused.
 */
const REACH_ONTO = 46;
/** A bonded neighbour this close is meant even when another atom could take the bond. */
const REACH_NEIGHBOUR = 24;
/** A tap this close to a bond, outside every atom's circle, is on the bond. Half of .bond-hit in style.css. */
const BOND_REACH = 17;
/** Movement below this is a tap, not a drag. */
const TAP = 10;

interface Drag {
  atom: number;
  pointer: number;
  /** Where the pointer went down. */
  start: Point;
  /** From the pointer to the middle of the atom, so the atom does not jump when grabbed. */
  grip: Point;
  /** Every atom, right now. */
  points: Point[];
}

/**
 * Atoms follow the pointer. Drop one next to another to bond them, or anywhere to move it.
 * Tapping one atom and then another also bonds them. Tapping a bond cycles it,
 * or cuts it in a reaction. In the tutorial a hand shows the move in `guide`.
 */
export function Board({ guide = null }: { guide?: Move | null }) {
  const { molecule, points: target, size, mode, level, feedback, bond, tapBond, drop, resize } = useGame();
  const svg = useRef<SVGSVGElement>(null);
  const [drag, showDrag] = useState<Drag | null>(null);
  // Several pointer events can arrive before React draws, so handlers read the latest drag here.
  const latest = useRef<Drag | null>(null);
  const setDrag = (next: Drag | null) => {
    latest.current = next;
    showDrag(next);
  };
  /** Where a pointer went down on a bond. */
  const pressed = useRef<{ pointer: number; start: Point } | null>(null);
  const points = useTween(target, drag?.points ?? null);
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    // The board takes the shape of its frame, so an atom can be dragged right up to every edge.
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      if (!width || !height) return;
      const scale = Math.max(MIN_WIDTH / width, MIN_HEIGHT / height);
      resize({ width: Math.round(width * scale), height: Math.round(height * scale) });
    });
    observer.observe(svg.current!);
    return () => observer.disconnect();
  }, [resize]);

  useEffect(() => {
    setPicked(null);
    setDrag(null);
  }, [molecule.atoms]);

  const locate = (event: PointerEvent): Point => {
    const matrix = svg.current!.getScreenCTM()!.inverse();
    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    return { x, y };
  };

  /**
   * The atom a drop would act on now: the nearest one that can take the bond, where
   * a new neighbour comes before one the atom is already bonded to and only passes over,
   * or else an atom right under the held one, whose refusal is worth showing.
   */
  const partner = ({ atom, points: now }: Drag): number | null => {
    const held = now[atom]!;
    const near = now
      .map((p, i) => ({ i, distance: Math.hypot(p.x - held.x, p.y - held.y) }))
      .filter(({ i, distance }) => i !== atom && distance < REACH)
      .sort((p, q) => p.distance - q.distance);
    const bonded = (i: number) =>
      molecule.bonds.some(({ a, b }) => (a === atom && b === i) || (a === i && b === atom));
    const able = near.filter(
      ({ i, distance }) => distance < (bonded(i) ? REACH_ONTO : REACH) && connect(molecule, atom, i),
    );
    const best = able.find(({ i, distance }) => !bonded(i) || distance < REACH_NEIGHBOUR) ?? able[0];
    return (best ?? near.find(({ distance }) => distance < REACH_ONTO))?.i ?? null;
  };

  const pick = (atom: number) => {
    if (picked === null) setPicked(atom);
    else {
      setPicked(null);
      bond(picked, atom);
    }
  };

  /** The bond of an atom under a point outside its circle, where the atom's touch area covers the bond. */
  const bondUnder = (atom: number, { x, y }: Point): number => {
    const p = points[atom]!;
    if (Math.hypot(x - p.x, y - p.y) <= RADIUS) return -1;
    const off = molecule.bonds.map(({ a, b }) => {
      if (a !== atom && b !== atom) return Infinity;
      const q = points[a === atom ? b : a]!;
      const [dx, dy] = [q.x - p.x, q.y - p.y];
      const along = ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1);
      return along < 0 || along > 1 ? Infinity : Math.hypot(x - p.x - along * dx, y - p.y - along * dy);
    });
    const least = Math.min(...off);
    return least <= BOND_REACH ? off.indexOf(least) : -1;
  };

  const follow = (held: Drag, event: PointerEvent): Drag => {
    const { x, y } = locate(event);
    const to = { x: x + held.grip.x, y: y + held.grip.y };
    return { ...held, points: pull(molecule, held.points, held.atom, to, size) };
  };

  const release = (held: Drag, event: PointerEvent) => {
    const end = locate(event);
    setDrag(null);
    if (Math.hypot(end.x - held.start.x, end.y - held.start.y) < TAP) {
      const under = bondUnder(held.atom, held.start);
      if (under === -1) pick(held.atom);
      else {
        setPicked(null);
        tapBond(under);
      }
      return;
    }
    setPicked(null);
    const last = follow(held, event);
    const other = partner(last);
    // A refused bond still leaves the atom where it was dropped.
    if (other === null || !connect(molecule, held.atom, other)) drop(held.atom, last.points);
    if (other !== null) bond(held.atom, other, last.points);
  };

  const onKey = (action: () => void) => (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    action();
  };

  const free = freeValences(molecule);
  const complete = mode === 'find' && judge(level, molecule).kind === 'form';
  // An unstable form shakes before it changes.
  const trembling = mode === 'find' && complete && settled(level, molecule) !== null;
  const failed = feedback?.kind === 'failed';
  const near = drag && partner(drag);
  const hover = drag && near !== null && connect(molecule, drag.atom, near) ? near : null;

  return (
    <svg
      ref={svg}
      className={`board${trembling ? ' trembling' : ''}${failed ? ' failed' : ''}`}
      viewBox={`0 0 ${size.width} ${size.height}`}
      role="group"
      aria-label="Board"
      onPointerMove={(event) => {
        const held = latest.current;
        if (held?.pointer === event.pointerId) setDrag(follow(held, event));
      }}
      onPointerUp={(event) => {
        const held = latest.current;
        if (held?.pointer === event.pointerId) release(held, event);
      }}
      onPointerCancel={() => setDrag(null)}
    >
      <Notes {...size} />
      {molecule.bonds.map(({ a, b, order }, i) => {
        const p = points[a]!;
        const q = points[b]!;
        const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
        const nx = -(q.y - p.y) / length;
        const ny = (q.x - p.x) / length;
        // Atoms let the board through, so a bond stops at their circles.
        const [start, end] = [RIM / length, 1 - RIM / length];
        const kind = ['', 'Single', 'Double', 'Triple'][order];
        return (
          <g
            key={`${a}-${b}`}
            className="bond"
            role="button"
            tabIndex={0}
            data-bond={`${a}-${b}`}
            aria-label={`${kind} bond, ${NAMES[molecule.atoms[a]!]} ${a + 1} to ${NAMES[molecule.atoms[b]!]} ${b + 1}`}
            // Not a click: a phone's browser drops the click of a tap that soon follows a quick drag.
            onPointerDown={(event) => {
              pressed.current = event.button === 0 ? { pointer: event.pointerId, start: locate(event) } : null;
            }}
            onPointerUp={(event) => {
              const press = pressed.current;
              pressed.current = null;
              if (press?.pointer !== event.pointerId) return;
              const end = locate(event);
              if (Math.hypot(end.x - press.start.x, end.y - press.start.y) < TAP) tapBond(i);
            }}
            // A click without a pointer comes from a screen reader.
            onClick={(event) => {
              if (event.detail === 0) tapBond(i);
            }}
            onKeyDown={onKey(() => tapBond(i))}
          >
            <line className="bond-hit" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />
            {start < end && Array.from({ length: order }, (_, k) => {
              const shift = (k - (order - 1) / 2) * 9;
              const from = { x: p.x + (q.x - p.x) * start + nx * shift, y: p.y + (q.y - p.y) * start + ny * shift };
              const to = { x: p.x + (q.x - p.x) * end + nx * shift, y: p.y + (q.y - p.y) * end + ny * shift };
              return (
                <g key={k}>
                  <ChalkLine from={from} to={to} variant={i + k} />
                  <line className="stroke" x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
                </g>
              );
            })}
          </g>
        );
      })}

      {drag && hover !== null && (
        <line
          className="stroke drawing"
          x1={points[drag.atom]!.x}
          y1={points[drag.atom]!.y}
          x2={points[hover]!.x}
          y2={points[hover]!.y}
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
        const active = picked === i || drag?.atom === i || hover === i;
        const colour = refused ? 'wrong' : COLOURS[element];
        const size = element === 'H' ? 27 : 31;
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <g
              // A new key replays the shake each time a bond is refused.
              key={refused ? feedback.at : 0}
              className={`atom atom-${element}${refused ? ' refused' : ''}`}
              role="button"
              tabIndex={0}
              data-atom={i}
              aria-pressed={picked === i}
              aria-label={`${NAMES[element]} ${i + 1}, ${free[i]} open`}
              onPointerDown={(event) => {
                if (latest.current || event.button !== 0) return;
                svg.current!.setPointerCapture(event.pointerId);
                const start = locate(event);
                const grip = { x: p.x - start.x, y: p.y - start.y };
                setDrag({ atom: i, pointer: event.pointerId, start, grip, points });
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
                    <ChalkLine
                      from={{ x: x * RADIUS, y: y * RADIUS }}
                      to={{ x: x * 36, y: y * 36 }}
                      colour="hydrogen"
                      length={12}
                    />
                    <Suspense>
                      <ChalkLetter text="H" size={20} colour="hydrogen" at={{ x: x * 45, y: y * 45 }} />
                    </Suspense>
                  </g>
                ) : (
                  <ChalkDot key={k} at={{ x: x * (RADIUS + 11.5), y: y * (RADIUS + 11.5) }} colour={colour} />
                );
              })}
              <circle className="disc" r={RADIUS} />
              <ChalkCircle radius={RADIUS} colour={active ? 'accent' : colour} variant={i} bold={active} />
              <Suspense fallback={<text className="symbol">{element}</text>}>
                <ChalkLetter text={element} size={size} colour={colour} />
              </Suspense>
            </g>
          </g>
        );
      })}

      {guide && !drag && points === target && <Hand move={guide} from={points[guide.a]!} to={points[guide.b]!} />}
      {failed && (
        <>
          <rect className="smear" width={size.width} height={size.height} />
          <rect className="eraser" x={-45} y={-70} width={90} height={140} rx={12} />
        </>
      )}
    </svg>
  );
}
