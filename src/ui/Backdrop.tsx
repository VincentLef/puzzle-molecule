import { memo, Suspense, use, type CSSProperties } from 'react';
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

/** Writes text, by default with its numbers lowered as in H2O, and gives the place where it ends. */
function write(context: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, lower = true) {
  for (const part of text.split(/(\d+)/)) {
    const low = lower && /^\d/.test(part);
    context.font = font(low ? size * 0.62 : size);
    context.fillText(part, x, low ? y + size * 0.2 : y);
    x += context.measureText(part).width;
  }
  return x;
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
  /** Where its middle goes, as parts of the board or the screen: when that is wide, and when it is tall. */
  wide: [x: number, y: number];
  tall?: [x: number, y: number];
  /** Needs the empty sides of a very wide screen. */
  roomy?: boolean;
  draw: Draw;
}

/** On the board. */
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

/** Around the board. They keep to things that are not in any level, and to places the screens leave empty. */
const MARGIN_NOTES: Note[] = [
  {
    name: 'mole',
    size: [170, 60],
    wide: [0.47, 0.065],
    tall: [0.76, 0.045],
    draw: (context) => {
      const end = write(context, '6.02 × 10', 8, 44, 32, false);
      write(context, '23', end + 1, 30, 20, false);
    },
  },
  {
    name: 'flask',
    size: [90, 110],
    wide: [0.93, 0.8],
    tall: [0.925, 0.95],
    draw: (context) => {
      stroke(context, [[36, 10], [36, 42], [12, 92], [16, 100], [74, 100], [78, 92], [54, 42], [54, 10]]);
      stroke(context, [[30, 10], [60, 10]]);
      stroke(context, [[23, 70], [35, 67], [50, 72], [67, 69]]);
      for (const [x, y, radius] of [[38, 84, 4], [54, 88, 3], [47, 58, 3]] as const) {
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.stroke();
      }
    },
  },
  {
    name: 'orbits',
    size: [110, 100],
    wide: [0.08, 0.92],
    tall: [0.08, 0.955],
    draw: (context) => {
      for (const turn of [0, Math.PI / 3, -Math.PI / 3]) {
        context.beginPath();
        context.ellipse(55, 50, 44, 15, turn, 0, Math.PI * 2 + 0.2);
        context.stroke();
      }
      context.beginPath();
      context.arc(55, 50, 5, 0, Math.PI * 2);
      context.fill();
    },
  },
  {
    name: 'salt',
    size: [150, 60],
    wide: [0.25, 0.93],
    draw: (context) => {
      const sodium = write(context, 'Na', 8, 44, 34, false);
      const plus = write(context, '+', sodium + 1, 28, 24, false);
      const chlorine = write(context, '+ Cl', plus + 8, 44, 34, false);
      write(context, '–', chlorine + 2, 28, 24, false);
    },
  },
  {
    name: 'gases',
    size: [150, 56],
    wide: [0.76, 0.93],
    draw: (context) => {
      write(context, 'He  Ne  Ar', 8, 38, 32, false);
    },
  },
  {
    name: 'acidity',
    size: [90, 50],
    wide: [0.8, 0.58],
    draw: (context) => {
      write(context, 'pH = 7', 8, 34, 28, false);
    },
  },
  {
    name: 'gas law',
    size: [150, 60],
    wide: [0.085, 0.34],
    roomy: true,
    draw: (context) => {
      write(context, 'PV = nRT', 8, 42, 34, false);
    },
  },
];

function sketch({ name, size: [width, height], draw }: Note): string {
  return chalk(name, 'chalk', width, height, GRAIN, 0, (context, random) => {
    context.lineWidth = 2.4;
    context.lineCap = context.lineJoin = 'round';
    draw(context, random);
  });
}

function Sketches({ width, height }: { width: number; height: number }) {
  use(lettering);
  return NOTES.map((note) => {
    const [w, h] = note.size;
    const [x, y] = (height > width && note.tall) || note.wide;
    return (
      <image key={note.name} href={sketch(note)} x={x * width - w / 2} y={y * height - h / 2} width={w} height={h} />
    );
  });
}

/** Faint notes near the edges of the board. They are inside its drawing, so they keep their place when it is resized. */
export const Notes = memo(function Notes({ width, height, zoom }: { width: number; height: number; zoom: number }) {
  return (
    // The notes stay the same size when a busy board makes its atoms smaller.
    <g className="mark notes" aria-hidden="true" transform={`scale(${zoom})`}>
      <Suspense>
        <Sketches width={width / zoom} height={height / zoom} />
      </Suspense>
    </g>
  );
});

const share = (part: number) => `${part * 100}%`;

function MarginSketches() {
  use(lettering);
  return MARGIN_NOTES.map((note) => {
    const [x, y] = note.wide;
    const [tallX, tallY] = note.tall ?? note.wide;
    const place = { '--x': share(x), '--y': share(y), '--tall-x': share(tallX), '--tall-y': share(tallY) };
    return (
      <img
        key={note.name}
        className={`note-sketch${note.tall ? '' : ' wide-only'}${note.roomy ? ' roomy' : ''}`}
        src={sketch(note)}
        width={note.size[0]}
        style={place as CSSProperties}
        alt=""
      />
    );
  });
}

/** The used blackboard behind a level: eraser marks on the whole screen, and notes around the board. */
export const Backdrop = memo(function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      {[1, 2, 3].map((variant) => <img key={variant} className="wipe" src={wipe(variant)} alt="" />)}
      <Suspense>
        <MarginSketches />
      </Suspense>
    </div>
  );
});
