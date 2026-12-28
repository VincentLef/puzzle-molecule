import type { CSSProperties } from 'react';
import type { Point } from '../game/layout.ts';
import type { Move } from '../game/tutorial.ts';

/** Where the shown drag stops, between the atoms' centres: near enough to bond. */
const STOP = 78;

/** A hand that acts out a move, again and again. */
export function Hand({ move, from, to }: { move: Move; from: Point; to: Point }) {
  const tap = move.kind === 'tap';
  const at = tap ? { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 } : from;
  const distance = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const way = Math.max(0, 1 - STOP / distance);
  const style = { '--dx': `${(to.x - from.x) * way}px`, '--dy': `${(to.y - from.y) * way}px` } as CSSProperties;
  return (
    <g transform={`translate(${at.x} ${at.y})`} aria-hidden="true">
      {/* A new key starts the movement again when the move changes. */}
      <g key={`${move.kind}-${move.a}-${move.b}`} className={`hand ${move.kind}`} style={style}>
        {tap && <circle className="press" />}
        <g className="finger">
          <path d="M -5 6 C -6 -2 6 -2 6 6 L 7 26 C 9 22 16 23 16 28 C 19 25 25 26 25 31 C 29 29 33 31 33 36 L 32 50 C 31 60 26 66 16 66 L 8 66 C 1 66 -3 62 -7 55 L -16 41 C -19 36 -12 32 -8 37 L -4 42 Z" />
        </g>
      </g>
    </g>
  );
}
