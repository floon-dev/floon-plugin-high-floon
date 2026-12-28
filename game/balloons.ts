// The balloons to fly, and how one is drawn. Stars collected in all flights
// open more of them.

import { mix, shade, type Canvas, type Color } from "./canvas";
import { BASKET, FIRE, FLAMES, stamp, tone } from "./figures";

/** `Math.hypot` takes several times as long. */
const length = (a: number, b: number) => Math.sqrt(a * a + b * b);

export interface Balloon {
  name: string;
  /** How many stars open it. */
  stars: number;
  /** The color `across` (from -1 to 1) and `down` (from -1 at the top to 1.4) the envelope. */
  color: (across: number, down: number, time: number) => Color;
}

/** The panel of cloth at `across`: more of them towards the sides, as it is round. */
function panel(across: number, down: number, count: number): number {
  const wide = Math.sqrt(Math.max(0.02, 1 - Math.min(0.98, down * down * (down < 0 ? 1 : 0.5))));
  return Math.floor((Math.asin(Math.max(-1, Math.min(1, across / wide))) / Math.PI + 0.5) * count);
}

function stripes(count: number, ...colors: Color[]): Balloon["color"] {
  return (across, down) => colors[Math.min(count - 1, panel(across, down, count)) % colors.length]!;
}

export const BALLOONS: readonly Balloon[] = [
  { name: "Floon", stars: 0, color: stripes(5, 0xf2555a, 0xffd9a0) },
  { name: "Sky blue", stars: 60, color: stripes(5, 0x3b7de0, 0xf4f7ff) },
  {
    name: "Bumblebee", stars: 180,
    color: (_, down) => (Math.floor((down + 1) * 2.4) % 2 === 0 ? 0xffcb2e : 0x3a2d1c),
  },
  {
    name: "Watermelon", stars: 400,
    color: (across, down) => {
      if (down > 0.95) return 0xe9f5c9;
      return panel(across, down, 6) % 2 === 0 ? 0x2f9e4f : 0x8fdc6a;
    },
  },
  {
    name: "Checkmate", stars: 700,
    color: (across, down) => ((panel(across, down, 5) + Math.floor((down + 1) * 2.5)) % 2 === 0 ? 0xf5f2ea : 0x3b3f55),
  },
  {
    name: "Strawberry", stars: 1100,
    color: (across, down) => {
      if (down < -0.62) return 0x4fae4a;
      const seed = (Math.floor((across + 1) * 4.5) + Math.floor((down + 1) * 4.5) * 2) % 4 === 0;
      return seed ? 0xffe08a : 0xe8344e;
    },
  },
  {
    name: "Rainbow", stars: 1700,
    color: (_, down) => [0xf0484e, 0xff9a3c, 0xffe14d, 0x4fc46a, 0x3f8ff0, 0x9a5fe0][Math.min(5, Math.floor((down + 1) * 2.6))]!,
  },
  { name: "Moon", stars: 2600, color: (across, down) => (length(across - 0.3, down + 0.2) < 0.34 || length(across + 0.4, down - 0.4) < 0.26 ? 0xb9bed0 : 0xe8ebf4) },
  {
    name: "Disco", stars: 4000,
    color: (across, down, time) => {
      const tile = panel(across, down, 7) * 3 + Math.floor((down + 1) * 4) * 5 + Math.floor(time * 5);
      return [0xff5fa8, 0x67d8ff, 0xfff07a, 0xb48cff, 0xffffff][tile % 5]!;
    },
  },
];

/** Those that so many stars open, and the next one. */
export function openAt(stars: number): Balloon[] {
  return BALLOONS.filter((one) => one.stars <= stars);
}
export function nextAt(stars: number): Balloon | undefined {
  return BALLOONS.find((one) => one.stars > stars);
}

interface Pose {
  /** Pixels for each metre. */
  scale: number;
  time: number;
  /** How far the basket swings, in metres. */
  swing?: number;
  /** From 0 to 1: how much the burner glows. */
  fire?: number;
  night?: number;
  /** Not all of it: as it blinks, or far away. */
  part?: number;
  /** How many patches it has. */
  patches?: number;
  /** Stretched by the wind. */
  lean?: number;
  /** 1 as it stands, -1 upside down, and between them while it turns. */
  turn?: number;
  /** From 0 to 1: how much ice is on it. */
  frost?: number;
}

/** Draws a balloon with the middle of its envelope at a pixel. */
export function drawBalloon(canvas: Canvas, x: number, y: number, balloon: Balloon, pose: Pose): void {
  if (canvas.fine) return drawBalloon(canvas.fine, Math.round(x * 2), Math.round(y * 2), balloon, { ...pose, scale: pose.scale * 2 });
  const { scale, time, swing = 0, fire = 0, night = 0, part = 1, lean = 0, turn = 1 } = pose;
  const size = 4.2 * scale;
  const bottom = Math.round(5.7 * scale);
  const hang = Math.round(x + swing * scale - lean * scale);
  const at = (down: number) => Math.round(y + down * turn);
  const small = size < 7;
  // So high that its lower line is at the edge of a cell too.
  let ropes = small ? Math.max(2, Math.round(1.3 * scale)) : 1;
  while (size >= 7 && (Math.round(size) + bottom + ropes + BASKET.rows.length + 2) % 4 !== 0) ropes++;
  const rope = mix(0x5a3a3c, 0x1a1430, night * 0.5);
  for (let row = 0; row <= ropes; row++) {
    for (const side of [-1, 1]) canvas.set(Math.round(x + (hang - x) * (row / ropes)) + side * (small ? 1 : row > ropes / 2 ? 4 : 3), at(bottom + row), rope, part);
  }
  const envelope = () => {
    // The frame of the burner, from the cloth down to the basket.
    if (!small) for (let row = 1; row <= ropes; row++) for (let dx = 0; dx < 8; dx++) canvas.set(((hang - 5) & ~1) + 2 + dx, at(bottom + row), dx < 2 ? 0x9a6a4a : dx > 5 ? 0x4c2c36 : 0x6b3f40);
    drawEnvelope(canvas, x, at, size, bottom, balloon, pose);
    if (small) for (let dx = -2; dx <= 2; dx++) for (let dy = 1; dy <= 3; dy++) canvas.set(hang + dx, at(bottom + ropes + dy), dy === 1 ? 0xe0a860 : 0x8f5c36, part);
    else stamp(canvas, ((hang - 5) & ~1) + 1, at(bottom + ropes + 1), BASKET.rows, BASKET.inks, (color) => shade(color, 1 - night * 0.35));
  };
  const moved = small ? (envelope(), 0) : canvas.figure(envelope, { part });
  if (fire > 0.15 && !small) {
    const flame = FLAMES[Math.min(2, Math.floor(fire * 2 + (Math.sin(time * 47) > 0 ? 0.9 : 0)))]!;
    stamp(canvas, hang - 2, at(bottom + ropes) - flame.length + 1 + moved, flame, FIRE, undefined, part);
  }
}

function drawEnvelope(canvas: Canvas, x: number, at: (down: number) => number, size: number, bottom: number, { color }: Balloon, { scale, time, swing = 0, fire = 0, night = 0, patches = 0, lean = 0, frost = 0 }: Pose): void {
  for (let row = -Math.round(size); row <= bottom; row++) {
    const down = row / size;
    // Round above, and narrower towards the mouth below.
    const half = row <= 0 ? Math.sqrt(Math.max(0, 1 - (row / (size + 0.35)) ** 2)) : 0.26 + 0.74 * (1 - (row / (bottom + 0.6)) ** 2.3);
    const wide = Math.round(half * size * canvas.shape);
    const shift = (swing * 0.25 - lean * down * 0.5) * scale * (row / size);
    for (let column = -wide; column <= wide; column++) {
      const across = column / ((size + 0.2) * canvas.shape);
      let cloth = color(across, down, time);
      if (patches > 0 && length(across - 0.35, down - 0.1) < 0.3) cloth = 0xd8b48a;
      if (patches > 1 && length(across + 0.45, down + 0.35) < 0.28) cloth = 0x9fb4c8;
      // Round, in four steps: the sun is up on the left.
      const turned = across * 0.8 + down * 0.5;
      let step = turned > 0.62 ? -2 : turned > 0.22 ? -1 : turned < -0.62 ? 1 : 0;
      if (length(across + 0.42, (down + 0.48) * 0.8) < 0.17) step = 2.4;
      if (row >= bottom - 1) step = -2.4;
      cloth = shade(tone(cloth, step), 1 - night * 0.3);
      // Lit from within by its fire.
      const glow = fire * (0.35 + 0.6 * night) * (length(across * 1.3, down - 1.25) < 0.75 ? 0.55 : 0);
      if (frost > 0 && frost * 1.5 - (down + 1) * 0.45 > Math.abs(Math.sin(column * 12.9 + row * 7.3))) cloth = mix(cloth, 0xe8f7ff, 0.8);
      canvas.set(Math.round(x + column + shift), at(row), mix(cloth, 0xffd27a, glow));
    }
  }
}
