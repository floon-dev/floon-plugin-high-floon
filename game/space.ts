// The measures of the sky, in metres: it is 64 high, on every screen.

export const SKY = 64;
/** How far the balloon reaches from the middle of its envelope. */
export const UP = 4.2;
export const DOWN = 8.6;
/** Where the middle of the envelope can be. */
export const HIGHEST = SKY - UP - 1;
/** Where the sea hangs while gravity is turned. */
export const HANGS = SKY - 3;

export function clamp(value: number, least: number, most: number): number {
  return Math.min(most, Math.max(least, value));
}

/** Some places from `far` before `x` to `far` after it. */
export function around(x: number, far: number): number[] {
  return [x - far, x - far / 2, x, x + far / 2, x + far];
}
