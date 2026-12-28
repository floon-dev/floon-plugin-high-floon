// Light in the dark, or a view in the fog: how much of each pixel is seen.

import type { Canvas } from "../canvas";
import type { View } from "../view";

/** Something that shines in the dark. */
interface Lamp {
  x: number;
  y: number;
  /** In metres, and how strong. */
  far: number;
  strong: number;
}
let shines = new Float32Array(0);

/** One number for each pixel, from 0 to 1, to begin with. */
export function shinesOf({ width, height }: Canvas): Float32Array {
  if (shines.length !== width * height) shines = new Float32Array(width * height);
  return shines;
}

/** Light around a place; `ahead` is how much farther it reaches to the right. */
export function shine({ canvas, x: across, y: up, scale }: View, { x, y, far, strong }: Lamp, ahead = 1): void {
  const { width, height, shape } = canvas;
  const at = { x: across(x), y: up(y) };
  const [tall, wide] = [far * scale, far * scale * shape];
  const last = Math.min(width - 1, Math.ceil(at.x + wide * ahead));
  for (let row = Math.max(0, Math.floor(at.y - tall)); row <= Math.min(height - 1, at.y + tall); row++) {
    const dy = ((row - at.y) / tall) ** 2;
    for (let column = Math.max(0, Math.floor(at.x - wide)); column <= last; column++) {
      const dx = (column - at.x) / (column > at.x ? wide * ahead : wide);
      const part = 1 - dx * dx - dy;
      if (part <= 0) continue;
      const spot = row * width + column;
      shines[spot] = Math.min(1, shines[spot]! + part * strong);
    }
  }
}
