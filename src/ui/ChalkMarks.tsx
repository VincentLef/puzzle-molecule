import { use } from 'react';
import type { Point } from '../game/layout.ts';
import { ATOM_BOX, circle, dot, DOT_BOX, letter, lettering, line, LINE_BOX, type Colour } from './chalk.ts';

/** Bonds are drawn at this length and stretched to fit, which the grain hides. */
const BOND = 120;
const VARIANTS = 3;

const middle = (box: number) => ({ x: -box / 2, y: -box / 2, width: box, height: box });

export function ChalkCircle({ radius, colour, variant, bold }: { radius: number; colour: Colour; variant: number; bold: boolean }) {
  return <image className="mark" href={circle(radius, colour, variant % VARIANTS, bold)} {...middle(ATOM_BOX)} />;
}

export function ChalkLetter({ text, size, colour, at }: { text: string; size: number; colour: Colour; at?: Point }) {
  use(lettering);
  return (
    <image
      className="mark"
      href={letter(text, size, colour)}
      transform={at && `translate(${at.x} ${at.y})`}
      {...middle(ATOM_BOX)}
    />
  );
}

export function ChalkDot({ at, colour }: { at: Point; colour: Colour }) {
  return <image className="mark" href={dot(colour)} transform={`translate(${at.x} ${at.y})`} {...middle(DOT_BOX)} />;
}

export function ChalkLine({ from, to, colour = 'chalk', variant = 0, length = BOND }: { from: Point; to: Point; colour?: Colour; variant?: number; length?: number }) {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const turn = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <image
      className="mark"
      href={line(length, colour, variant % VARIANTS)}
      transform={`translate(${from.x} ${from.y}) rotate(${turn}) scale(${Math.hypot(dx, dy) / length} 1)`}
      y={-LINE_BOX / 2}
      width={length}
      height={LINE_BOX}
      preserveAspectRatio="none"
    />
  );
}
