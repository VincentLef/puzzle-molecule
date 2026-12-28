/**
 * Chalk drawings for the board. Each is drawn once on a canvas and then reused as an image,
 * because live SVG filters are too slow to follow a finger. Sizes are in board units.
 */
export type Colour = 'chalk' | 'accent' | 'wrong' | 'oxygen' | 'hydrogen';

/** Pixels per board unit: sharp on a phone with three pixels per point, or a large screen with two. */
const SCALE = 3;
/** The width of a line, and how far a circle strays from round. */
const WIDTH = 3.8;
const WOBBLE = 0.06;
/** How much of the board shows through lines and letters, from 0 to 1. */
const LINE_GRAIN = 0.4;
const LETTER_GRAIN = 0.3;
/** Side of the noise tile, in pixels. */
const TILE = 256;

/** Always the same numbers for the same drawing, so an atom looks the same on every visit. */
function randomFrom(key: string) {
  let seed = 7;
  for (const letter of key) seed = (seed * 31 + letter.charCodeAt(0)) % 2147483647;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** Smooth noise with `cells` bumps along each side, which repeats without a seam. */
function noise(cells: number, random: () => number): Float32Array {
  const grid = Array.from({ length: cells * cells }, random);
  const at = (x: number, y: number) => grid[(y % cells) * cells + (x % cells)]!;
  const tile = new Float32Array(TILE * TILE);
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const [u, v] = [(x / TILE) * cells, (y / TILE) * cells];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [a, b] = [u - i, v - j];
      tile[y * TILE + x] =
        (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    }
  }
  return tile;
}

let rough: Float32Array | null = null;
/** The roughness of the board: chalk stays on the high parts. */
function roughness(): Float32Array {
  if (rough) return rough;
  const random = randomFrom('board');
  const [fine, medium, coarse] = [noise(170, random), noise(96, random), noise(26, random)];
  return (rough = fine.map((value, i) => value * 0.45 + medium[i]! * 0.35 + coarse[i]! * 0.2));
}

function canvas(width: number, height: number): CanvasRenderingContext2D {
  const element = document.createElement('canvas');
  element.width = Math.ceil(width);
  element.height = Math.ceil(height);
  return element.getContext('2d', { willReadFrequently: true })!;
}

/** Blurs by shrinking and growing back, because Safari has no canvas filters. */
function blur(source: HTMLCanvasElement, by: number): HTMLCanvasElement {
  const small = canvas(source.width / by, source.height / by);
  small.imageSmoothingQuality = 'high';
  small.drawImage(source, 0, 0, small.canvas.width, small.canvas.height);
  const back = canvas(source.width, source.height);
  back.imageSmoothingQuality = 'high';
  back.drawImage(small.canvas, 0, 0, source.width, source.height);
  return back.canvas;
}

export type Draw = (context: CanvasRenderingContext2D, random: () => number) => void;

const drawings = new Map<string, string>();

/** Draws in plain colour, rubs it over the rough board and leaves a little dust around it. */
export function chalk(
  key: string,
  colour: Colour,
  width: number,
  height: number,
  grain: number,
  dust: number,
  draw: Draw,
  scale = SCALE,
): string {
  const name = `${key} ${colour}`;
  const known = drawings.get(name);
  if (known) return known;

  const random = randomFrom(name);
  const context = canvas(width * scale, height * scale);
  context.scale(scale, scale);
  context.fillStyle = context.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue(`--${colour}`);
  draw(context, random);

  const { width: w, height: h } = context.canvas;
  const loose = blur(blur(context.canvas, 10), 7);
  // Fades towards the edges of a line, where chalk holds less well.
  const solid = blur(context.canvas, 4).getContext('2d')!.getImageData(0, 0, w, h).data;
  const image = context.getImageData(0, 0, w, h);
  const board = roughness();
  const [left, top] = [Math.floor(random() * TILE), Math.floor(random() * TILE)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = (y * w + x) * 4 + 3;
      if (!image.data[alpha]) continue;
      const height = board[((y + top) % TILE) * TILE + ((x + left) % TILE)]!;
      const kept = (height - grain + (solid[alpha]! / 255 - 0.75) * 0.45) * 6 + 0.5;
      image.data[alpha]! *= Math.max(0, Math.min(1, kept));
    }
  }
  context.putImageData(image, 0, 0);
  context.resetTransform();
  context.globalCompositeOperation = 'destination-over';
  context.globalAlpha = dust;
  context.drawImage(loose, 0, 0);

  const url = context.canvas.toDataURL();
  drawings.set(name, url);
  return url;
}

function dab(context: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

/** Side of the square image of a circle or a letter, with the atom in the middle. */
export const ATOM_BOX = 72;

/** A circle drawn in one go, whose ends overlap. Each `variant` is drawn a little differently. */
export function circle(radius: number, colour: Colour, variant: number, bold = false): string {
  const width = bold ? WIDTH + 1.4 : WIDTH;
  return chalk(`circle ${radius} ${variant} ${bold}`, colour, ATOM_BOX, ATOM_BOX, LINE_GRAIN, 0.35, (context, random) => {
    const start = -1.9 + (random() - 0.5) * 1.1;
    const [p, q, r] = [random() * 6, random() * 6, random() * 6];
    const end = Math.PI * 2 + 0.8;
    for (let turn = 0; turn <= end; turn += 0.012) {
      const angle = start + turn;
      const done = turn / end;
      const uneven = 1 + WOBBLE * (0.55 * Math.sin(2 * angle + p) + 0.3 * Math.sin(3 * angle + q));
      // The end comes back a little outside the start.
      const out = (radius + (width - 2.5) / 4) * uneven + (done - 0.5) * 4.2;
      const pressure = 1 + 0.28 * Math.sin(2.3 * turn + r);
      const tip = Math.min(1, 0.55 + done * 9, 0.45 + (1 - done) * 7);
      dab(
        context,
        ATOM_BOX / 2 + out * Math.cos(angle),
        ATOM_BOX / 2 + out * Math.sin(angle),
        (width / 2) * pressure * tip,
      );
    }
  });
}

/** Height of the image of a line. */
export const LINE_BOX = 20;

/** A straight line across the whole width of its image. */
export function line(length: number, colour: Colour, variant: number): string {
  return chalk(`line ${length} ${variant}`, colour, length, LINE_BOX, LINE_GRAIN, 0.35, (context, random) => {
    const bend = random() * 6;
    for (let x = WIDTH / 2; x < length - WIDTH / 2; x += 0.4) {
      const y = LINE_BOX / 2 + Math.sin(x / 19 + bend) * 0.8;
      dab(context, x, y, (WIDTH / 2) * (1 + 0.18 * Math.sin(x / 11 + bend)));
    }
  });
}

/** Side of the square image of a dot. */
export const DOT_BOX = 16;

export function dot(colour: Colour): string {
  return chalk('dot', colour, DOT_BOX, DOT_BOX, LETTER_GRAIN, 0.2, (context) => {
    dab(context, DOT_BOX / 2, DOT_BOX / 2, 4);
  });
}

export const font = (size: number) => `400 ${size}px 'Caveat Brush', cursive`;

/** Letters can be drawn once this has settled. Before that they would come out in another font. */
export const lettering: Promise<unknown> = document.fonts.load(font(31)).catch(() => undefined);

export function letter(text: string, size: number, colour: Colour): string {
  return chalk(`letter ${text} ${size}`, colour, ATOM_BOX, ATOM_BOX, LETTER_GRAIN, 0.18, (context) => {
    context.font = font(size);
    context.textAlign = 'center';
    const { actualBoundingBoxAscent: above, actualBoundingBoxDescent: below } = context.measureText(text);
    const y = ATOM_BOX / 2 + (above - below) / 2;
    context.lineWidth = 0.9;
    context.lineJoin = 'round';
    context.strokeText(text, ATOM_BOX / 2, y);
    context.fillText(text, ATOM_BOX / 2, y);
  });
}
