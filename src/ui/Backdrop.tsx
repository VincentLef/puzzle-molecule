import { memo, Suspense, use } from 'react';
import { chalk, font, lettering, type Draw } from './chalk.ts';

const GRAIN = 0.44;

/** One pass of a felt eraser: fine streaks that fade at both ends. */
const wipe = (variant: number) =>
  chalk(`wipe ${variant}`, 'chalk', 480, 190, 0.45, 0.6, (context, random) => {
    const [height, bend] = [100, 30 + random() * 40];
    context.lineCap = 'butt';
    for (let row = 0; row <= height; row += 1.6) {
      const across = Math.abs(row / height - 0.5) * 2;
      const strength = Math.min(1, (1 - across) * 9 + 0.25) * (0.2 + random() * random() * 1.3 + across ** 6 * 0.7);
      context.lineWidth = 0.8 + random() * 1.6;
      const [left, right] = [random() * 40, 480 - random() * 70];
      const y = (t: number) => 25 + row + bend * Math.sin(Math.PI * t);
      for (let step = 0; step < 14; step++) {
        const fade = Math.min(1, (step + 0.5) / 3.5, (13.5 - step) / 6);
        context.globalAlpha = Math.min(1, 0.08 * strength * fade);
        context.beginPath();
        context.moveTo(left + ((right - left) * step) / 14, y(step / 14));
        context.lineTo(left + ((right - left) * (step + 1.04)) / 14, y((step + 1.04) / 14));
        context.stroke();
      }
    }
  }, 1.5);

/** The used blackboard behind a level. */
export const Backdrop = memo(function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      {[1, 2, 3].map((variant) => <img key={variant} src={wipe(variant)} alt="" />)}
    </div>
  );
});

/** Writes text with its numbers lowered, as in H2O. */
function write(context: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, lower = true) {
  for (const part of text.split(/(\d+)/)) {
    const low = lower && /^\d/.test(part);
    context.font = font(low ? size * 0.62 : size);
    context.fillText(part, x, low ? y + size * 0.2 : y);
    x += context.measureText(part).width;
  }
}

function stroke(context: CanvasRenderingContext2D, points: [number, number][]) {
  context.beginPath();
  for (const [x, y] of points) context.lineTo(x, y);
  context.stroke();
}

const around = (x: number, y: number, radius: number, angle: number): [number, number] => [
  x + radius * Math.cos(angle),
  y + radius * Math.sin(angle),
];

interface Note {
  name: string;
  size: [width: number, height: number];
  /** Where its middle goes, as parts of the board: on a wide board, and on a tall one. */
  wide: [x: number, y: number];
  tall: [x: number, y: number];
  draw: Draw;
}

const NOTES: Note[] = [
  {
    name: 'valences',
    size: [90, 116],
    wide: [0.08, 0.27],
    tall: [0.13, 0.78],
    draw: (context) => {
      ['C = 4', 'N = 3', 'O = 2'].forEach((text, i) => write(context, text, 10 + i * 3, 32 + i * 34, 27, false));
    },
  },
  {
    name: 'water',
    size: [130, 60],
    wide: [0.87, 0.11],
    tall: [0.17, 0.09],
    draw: (context) => {
      stroke(context, [[8, 32], [28, 30], [48, 32]]);
      stroke(context, [[38, 25], [48, 32], [38, 39]]);
      write(context, 'H2O', 60, 42, 36);
    },
  },
  {
    name: 'ammonia',
    size: [110, 104],
    wide: [0.92, 0.5],
    tall: [0.82, 0.1],
    draw: (context) => {
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = font(23);
      context.fillText('N', 55, 56);
      for (const angle of [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6]) {
        stroke(context, [around(55, 56, 12, angle), around(55, 56, 29, angle)]);
        context.fillText('H', ...around(55, 56, 40, angle));
      }
    },
  },
  {
    name: 'benzene',
    size: [84, 84],
    wide: [0.08, 0.85],
    tall: [0.87, 0.71],
    draw: (context) => {
      const corner = (radius: number, k: number) => around(42, 42, radius, (k * Math.PI) / 3 - Math.PI / 2);
      for (let k = 0; k < 6; k++) {
        stroke(context, [corner(35, k), corner(35, k + 1)]);
        if (k % 2) stroke(context, [corner(27, k + 0.08), corner(27, k + 0.92)]);
      }
    },
  },
  {
    name: 'methane',
    size: [116, 76],
    wide: [0.89, 0.89],
    tall: [0.82, 0.91],
    draw: (context) => {
      write(context, 'CH4', 32, 48, 34);
      context.beginPath();
      context.ellipse(58, 38, 50, 29, -0.08, 0, Math.PI * 2 + 0.3);
      context.stroke();
    },
  },
];

function Sketches({ width, height }: { width: number; height: number }) {
  use(lettering);
  return NOTES.map(({ name, size: [w, h], wide, tall, draw }) => {
    const [x, y] = height > width ? tall : wide;
    const href = chalk(name, 'chalk', w, h, GRAIN, 0, (context, random) => {
      context.lineWidth = 2.4;
      context.lineCap = context.lineJoin = 'round';
      draw(context, random);
    });
    return <image key={name} href={href} x={x * width - w / 2} y={y * height - h / 2} width={w} height={h} />;
  });
}

/** Faint notes near the edges of the board. They are inside its drawing, so they keep their place when it is resized. */
export const Notes = memo(function Notes({ width, height }: { width: number; height: number }) {
  return (
    <g className="mark notes" aria-hidden="true">
      <Suspense>
        <Sketches width={width} height={height} />
      </Suspense>
    </g>
  );
});
