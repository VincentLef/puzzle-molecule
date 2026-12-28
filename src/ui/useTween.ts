import { useEffect, useReducer, useRef } from 'react';
import type { Point } from '../game/layout.ts';

const DURATION = 260;

/**
 * Glides points to their new places. While `live` is given, during a drag, it is
 * shown as is, with no delay, and the next glide starts from there.
 */
export function useTween(target: Point[], live: Point[] | null): Point[] {
  const shown = useRef(target);
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  if (live) shown.current = live;
  // The old points do not fit when the level changes the atoms.
  else if (shown.current.length !== target.length) shown.current = target;

  const dragging = live !== null;
  useEffect(() => {
    const from = shown.current;
    if (dragging || from === target) return;
    const show = (points: Point[]) => {
      shown.current = points;
      redraw();
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      show(target);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - start) / DURATION));
      const eased = 1 - (1 - t) ** 3;
      show(
        t === 1
          ? target
          : target.map((to, i) => ({
              x: from[i]!.x + (to.x - from[i]!.x) * eased,
              y: from[i]!.y + (to.y - from[i]!.y) * eased,
            })),
      );
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, dragging]);

  return shown.current;
}
