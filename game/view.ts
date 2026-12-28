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
  const { shape } = canvas;
  for (let dy = -Math.ceil(far); dy <= far; dy++) {
    for (let dx = -Math.ceil(far * shape); dx <= far * shape; dx++) {
      // `Math.hypot` takes several times as long.
      const at = Math.sqrt((dx / shape) ** 2 + dy * dy);
      if (at <= size) canvas.set(Math.round(x + dx), Math.round(y + dy), color, part);
      else if (at < far) canvas.set(Math.round(x + dx), Math.round(y + dy), color, part * 0.22 * (1 - (at - size) / (far - size)));
    }
  }
}

/** A cloud of a size, from its left and upper end on. */
interface Cloud {
  left: number;
  top: number;
  columns: number;
  rows: number;
  /** For each pixel: beside it, in it, or at its upper edge. */
  cells: Uint8Array;
}
const IN = 1;
const EDGE = 2;
/** Each cloud drifts by for many pictures. */
const clouds = new Map<string, Cloud>();
const MOST = 60;

function cloudOf(wide: number, tall: number): Cloud {
  const key = `${wide} ${tall}`;
  let cloud = clouds.get(key);
  if (!cloud) {
    if (clouds.size >= MOST) clouds.clear();
    clouds.set(key, (cloud = shapeCloud(wide, tall)));
  }
  return cloud;
}

function shapeCloud(wide: number, tall: number): Cloud {
  const inside = (dx: number, dy: number) => {
    if (dy > tall * 0.55) return false;
    const across = dx / wide;
    return (
      Math.hypot(across, dy / (tall * 0.75)) < 1 ||
      Math.hypot((across + 0.42) / 0.42, (dy + tall * 0.35) / (tall * 0.7)) < 1 ||
      Math.hypot((across - 0.18) / 0.46, (dy + tall * 0.5) / (tall * 0.85)) < 1
    );
  };
  const [left, top] = [-Math.ceil(wide), -Math.ceil(tall * 1.5)];
  const [columns, rows] = [Math.floor(wide) - left + 1, Math.floor(tall) - top + 1];
  const cells = new Uint8Array(columns * rows);
  for (let row = 0, at = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++, at++) {
      if (inside(left + column, top + row)) cells[at] = inside(left + column, top + row - 1) ? IN : EDGE;
    }
  }
  return { left, top, columns, rows, cells };
}

/** A cloud: flat below, round above. */
export function puffs(canvas: Canvas, x: number, y: number, wide: number, tall: number, color: (dx: number, dy: number, edge: boolean) => Color, part: number): void {
  const { left, top, columns, rows, cells } = cloudOf(wide, tall);
  for (let row = 0, at = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++, at++) {
      if (cells[at] === 0) continue;
      const dx = left + column;
      const dy = top + row;
      canvas.set(Math.round(x + dx), Math.round(y + dy), color(dx / wide, dy / tall, cells[at] === EDGE), part);
    }
  }
}

/** Twice as large, with its steps rounded (Scale2x). */
const smoothed = new Map<string, string[]>();
export function smooth(rows: readonly string[]): string[] {
  const key = rows.join("|"); let made = smoothed.get(key);
  if (made) return made;
  const at = (r: number, c: number) => rows[r]?.[c] ?? ".";
  made = [];
  rows.forEach((row, r) => {
    let up = "", low = "";
    for (let c = 0; c < row.length; c++) {
      const [p, a, b, l, d] = [at(r, c), at(r - 1, c), at(r, c + 1), at(r, c - 1), at(r + 1, c)];
      up += (l === a && l !== d && a !== b ? a : p) + (a === b && a !== l && b !== d ? b : p);
      low += (d === l && d !== b && l !== a ? l : p) + (b === d && b !== a && d !== l ? d : p);
    }
    made!.push(up, low);
  });
  smoothed.set(key, made);
  return made;
}
