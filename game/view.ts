// What the camera sees, for all that draws.

import type { Canvas, Color } from "./canvas";
import type { Flight } from "./flight";
import type { Light } from "./light";

export interface View {
  canvas: Canvas;
  /** Pixels for each metre, up and across. */
  scale: number;
  across: number;
  /** The metre at the left edge, and how many are seen. */
  from: number;
  wide: number;
  light: Light;
  time: number;
  flight: Flight;
  /** Seconds since the last step of the flight: it is shown where it is by now. */
  rest: number;
  /** For what stands still: all of it moves by the same pixels. */
  x: (metres: number) => number;
  /** For what goes along with the balloon, at a speed. */
  near: (metres: number, speed: number) => number;
  y: (metres: number) => number;
}

/** A number from 0 to 1 that is always the same for `n`. */
export function chance(n: number, kind = 0): number {
  const mixed = Math.sin(n * 127.1 + kind * 311.7) * 43758.5453;
  return mixed - Math.floor(mixed);
}

/** `value` within 0 and `size`, from either side. */
export function within(value: number, size: number): number {
  return ((value % size) + size) % size;
}

/** A round thing, with light around it. */
export function disc(canvas: Canvas, x: number, y: number, size: number, color: Color, part: number, halo: number): void {
  const far = size * halo;
  for (let dy = -Math.ceil(far); dy <= far; dy++) {
    for (let dx = -Math.ceil(far * canvas.shape); dx <= far * canvas.shape; dx++) {
      const at = Math.hypot(dx / canvas.shape, dy);
      if (at <= size) canvas.set(Math.round(x + dx), Math.round(y + dy), color, part);
      else if (at < far) canvas.set(Math.round(x + dx), Math.round(y + dy), color, part * 0.22 * (1 - (at - size) / (far - size)));
    }
  }
}

/** A cloud: flat below, round above. */
export function puffs(canvas: Canvas, x: number, y: number, wide: number, tall: number, color: (dx: number, dy: number, edge: boolean) => Color, part: number): void {
  const inside = (dx: number, dy: number) => {
    if (dy > tall * 0.55) return false;
    const across = dx / wide;
    return (
      Math.hypot(across, dy / (tall * 0.75)) < 1 ||
      Math.hypot((across + 0.42) / 0.42, (dy + tall * 0.35) / (tall * 0.7)) < 1 ||
      Math.hypot((across - 0.18) / 0.46, (dy + tall * 0.5) / (tall * 0.85)) < 1
    );
  };
  for (let dy = -Math.ceil(tall * 1.5); dy <= tall; dy++) {
    for (let dx = -Math.ceil(wide); dx <= wide; dx++) {
      if (inside(dx, dy)) canvas.set(Math.round(x + dx), Math.round(y + dy), color(dx / wide, dy / tall, !inside(dx, dy - 1)), part);
    }
  }
}

export function sprite(canvas: Canvas, x: number, y: number, rows: readonly string[], colors: { readonly [sign: string]: Color }): void {
  for (let down = 0; down < rows.length; down++) {
    const row = rows[down]!;
    for (let across = 0; across < row.length; across++) {
      const color = colors[row[across]!];
      if (color !== undefined) canvas.set(x + across, y + down, color);
    }
  }
}
