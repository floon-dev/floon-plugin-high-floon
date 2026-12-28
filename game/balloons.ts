// The balloons to fly, and how one is drawn. Stars collected in all flights
// open more of them.

import { mix, shade, type Canvas, type Color } from "./canvas";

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
  { name: "Moon", stars: 2600, color: (across, down) => (Math.hypot(across - 0.3, down + 0.2) < 0.34 || Math.hypot(across + 0.4, down - 0.4) < 0.26 ? 0xb9bed0 : 0xe8ebf4) },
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
export function drawBalloon(canvas: Canvas, x: number, y: number, { color }: Balloon, pose: Pose): void {
  const { scale, time, swing = 0, fire = 0, night = 0, part = 1, patches = 0, lean = 0, turn = 1, frost = 0 } = pose;
  const size = 4.2 * scale;
  const tall = 5.7 * scale;
  const bottom = Math.round(tall);
  const at = (down: number) => Math.round(y + down * turn);
  for (let row = -Math.round(size); row <= bottom; row++) {
    const down = row / size;
    // Round above, and narrower towards the mouth below.
    const half = row <= 0 ? Math.sqrt(Math.max(0, 1 - (row / (size + 0.35)) ** 2)) : (1 - (row / (tall + 0.6)) ** 2) ** 0.75;
    const wide = half * size * canvas.shape;
    const shift = (swing * 0.25 - lean * down * 0.5) * scale * (row / size);
    for (let column = -Math.round(wide); column <= Math.round(wide); column++) {
      const across = column / ((size + 0.2) * canvas.shape);
      let cloth = color(across, down, time);
      if (patches > 0 && Math.hypot(across - 0.35, down - 0.1) < 0.3) cloth = 0xd8b48a;
      if (patches > 1 && Math.hypot(across + 0.45, down + 0.35) < 0.28) cloth = 0x9fb4c8;
      // The sun is up on the left.
      const sun = 1.1 - 0.42 * Math.max(0, across * 0.75 + down * 0.45 + 0.15) + 0.16 * Math.max(0, -across - down);
      const dark = 1 - night * 0.42;
      cloth = shade(cloth, sun * dark);
      // Lit from within by its fire.
      const glow = fire * Math.max(0, 0.3 + 0.7 * night) * Math.max(0, 1 - Math.hypot(across, (down - 1.2) * 0.7));
      // Ice comes from above and from the edges.
      if (frost > 0 && frost * 1.5 - (down + 1) * 0.45 > Math.abs(Math.sin(column * 12.9 + row * 7.3))) cloth = mix(cloth, 0xe8f7ff, 0.8);
      canvas.set(Math.round(x + column + shift), at(row), mix(cloth, 0xffd27a, glow), part);
    }
  }
  const basket = Math.max(1, Math.round(1.1 * scale * canvas.shape));
  const ropes = Math.max(1, Math.round(1.1 * scale));
  const hang = Math.round(x + swing * scale - lean * scale);
  for (let row = 1; row <= ropes; row++) {
    const middle = Math.round(x + (hang - x) * (row / ropes));
    canvas.set(middle - basket, at(bottom + row), 0x4a3a2c, 0.8 * part);
    canvas.set(middle + basket, at(bottom + row), 0x4a3a2c, 0.8 * part);
  }
  if (fire > 0.05) {
    const flicker = Math.sin(time * 47) > 0 ? 1 : 0;
    canvas.set(hang, at(bottom + 1), 0xffe9a0, part);
    canvas.set(hang, at(bottom), mix(0xffb03c, 0xfff3b0, flicker), fire * part);
    canvas.set(hang, at(bottom - 1), 0xff9a2e, fire * 0.8 * part);
    if (flicker) canvas.set(hang, at(bottom - 2), 0xff8a2e, fire * 0.5 * part);
  }
  const deep = Math.max(2, Math.round(1.7 * scale));
  for (let row = 1; row <= deep; row++) {
    for (let column = -basket; column <= basket; column++) {
      const straw = row === 1 ? 0xd9a05b : (row + column) % 2 === 0 ? 0xa8703a : 0x8f5c2e;
      canvas.set(hang + column, at(bottom + ropes + row), shade(straw, 1 - night * 0.35), part);
    }
  }
  if (frost < 0.35) return;
  for (let column = -basket; column <= basket; column += 2) {
    for (let row = 1; row <= Math.round(frost * 3); row++) canvas.set(hang + column, at(bottom + ropes + deep + row), 0xdff4ff, 0.9 * part);
  }
}
