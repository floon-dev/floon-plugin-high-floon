// Prod on Friday: the fire below, and racks that hang from above.

import { mix, type Color } from "../canvas";
import { tone } from "../figures";
import { chance, within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const HEAT: readonly Color[] = [0xfff3b0, 0xffd24a, 0xff9a2e, 0xf0561e, 0xb02a18, 0x6a1410];

/** Three steps from each to the next: fire is seen in bands. */
const HOT = HEAT.slice(1).flatMap((color, n) => [0, 1, 2].map((step) => mix(HEAT[n]!, color, step / 3)));

export const drawRack: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { left, right, bottom } = sidesOf(view, bar, x, y);
  // Loose cables, with sparks.
  for (const [dx, long, color] of [[-6, 12, 0xffb03c], [-1, 7, 0x4fc0ff], [5, 14, 0xff5f8f]] as const) {
    for (let n = 1; n <= long; n++) for (const thick of [0, 1]) canvas.set(x + dx + thick + Math.round(Math.sin(time * 3 + dx + n * 0.3) * 1.6), bottom + n, thick === 0 ? color : tone(color, -1.6));
    if (Math.floor(time * 13 + dx) % 5 === 0) for (const [a, b] of [[0, 0], [-1, 1], [1, 1], [0, 2], [0, 1]] as const) canvas.set(x + dx + a, bottom + long + 1 + b, 0xffffff);
  }
  canvas.figure(() => {
    for (let row = 0; row <= bottom; row++) {
      const unit = Math.floor((bottom - row) / 8);
      const line = (bottom - row) % 8;
      for (let column = left; column <= right; column++) {
        const side = Math.min(column - left, right - column);
        canvas.set(column, row, side < 2 ? (column < x ? 0x8089a8 : 0x4a5068) : line === 7 ? 0x6b7392 : line === 0 ? 0x171a26 : 0x2b3044);
      }
      if (line < 3 || line > 4) continue;
      // Each has its lights, and slots for its disks.
      for (let n = left + 4; n < right - 8; n += 3) for (const dx of [0, 1]) canvas.set(n + dx, row, 0x3f4766);
      const red = chance(unit, 7) < 0.35;
      for (const [n, dx] of [[0, 6], [1, 3]] as const) if (chance(unit * 7 + n, Math.floor(time * 5 + unit)) < 0.7) for (const wide of [0, 1]) canvas.set(right - dx + wide, row, red ? 0xff5a4a : 0x5dff9a);
    }
  });
};

export function drawBlaze(view: View): void {
  const { canvas, flight, scale, across, from, time } = view;
  const { fire } = flight.special;
  if (fire < -2) return;
  const px = Math.round(from * across);
  for (let x = 0; x < canvas.width; x++) {
    const metre = (px + x) / across;
    // Tongues, that lick up now and then.
    const wave = Math.sin(metre / 3.1 + time * 4.2) * 1.1 + Math.sin(metre / 1.3 - time * 6.7) * 0.8 + Math.sin(metre / 9 - time * 1.6) * 1.2;
    const licks = Math.max(0, Math.sin(metre / 5.7 + time * 3.1) - 0.62) * 5;
    const top = Math.round(canvas.height - 1 - (fire + wave * 0.6 - 1.4 + licks) * scale);
    for (let row = Math.max(0, top); row < canvas.height; row++) {
      const deep = (row - top) / (5.2 * scale) + 0.35 * Math.sin(metre / 2.3 + row * 0.35 + time * 5);
      const at = Math.min(HEAT.length - 1.001, Math.max(0, deep));
      canvas.set(x, row, HOT[Math.floor(at * 3)]!, row === top ? 0.7 : 0.95);
    }
  }
  for (let n = 0; n < 40; n++) {
    const up = within(time * (0.4 + chance(n, 98) * 0.5) + chance(n, 99), 1);
    for (const dx of [0, 1]) canvas.set(dx + Math.round(within(chance(n, 100) * canvas.width - from * across * 0.9, canvas.width)), Math.round(canvas.height - 1 - (fire + up * 24) * scale), 0xffc04a, 1 - up);
  }
}
