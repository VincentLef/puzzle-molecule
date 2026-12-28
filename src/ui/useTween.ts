import { useEffect, useRef, useState } from 'react';
import type { Point } from '../game/layout.ts';

const DURATION = 260;

/** Glides points to their new places. Jumps when the atoms change or motion is reduced. */
export function useTween(target: Point[]): Point[] {
  const [shown, setShown] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    const from = current.current;
    const show = (points: Point[]) => {
      current.current = points;
      setShown(points);
    };
    if (from === target) return;
    if (from.length !== target.length || matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
  }, [target]);

  // On the render where the level changes, the old points no longer fit the atoms.
  return shown.length === target.length ? shown : target;
}
