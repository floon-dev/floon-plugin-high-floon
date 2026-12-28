// Prod on Friday: the fire below, and racks that hang from above.

import { mix, type Color } from "../canvas";
import { chance, within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const HEAT: readonly Color[] = [0xfff3b0, 0xffd24a, 0xff9a2e, 0xf0561e, 0xb02a18, 0x6a1410];

export const drawRack: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { left, right, bottom } = sidesOf(view, bar, x, y);
  for (let row = 0; row <= bottom; row++) {
    const unit = Math.floor((bottom - row) / 4);
    const line = (bottom - row) % 4;
    for (let column = left; column <= right; column++) {
      const frame = column === left || column === right || line === 3;
      canvas.set(column, row, frame ? 0x4a5068 : 0x20242f);
    }
    if (line === 1) for (let n = 0; n < right - left - 3; n += 2) if (chance(unit * 7 + n, Math.floor(time * 5 + unit)) < 0.6) canvas.set(left + 2 + n, row, chance(unit, n) < 0.35 ? 0xff4a3c : 0x5dff9a);
  }
  // Loose cables, with sparks.
  for (const [dx, long] of [[-2, 5], [0, 3], [2, 6]] as const) {
    for (let n = 1; n <= long; n++) canvas.set(x + dx + Math.round(Math.sin(time * 3 + dx + n * 0.6) * 0.8), bottom + n, 0xd8a03c);
    if (Math.floor(time * 13 + dx) % 5 === 0) canvas.set(x + dx, bottom + long + 1, 0xffffff);
  }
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
      canvas.set(x, row, mix(HEAT[Math.floor(at)]!, HEAT[Math.floor(at) + 1]!, at % 1), row === top ? 0.7 : 0.95);
    }
  }
  for (let n = 0; n < 40; n++) {
    const up = within(time * (0.4 + chance(n, 98) * 0.5) + chance(n, 99), 1);
    canvas.set(Math.round(within(chance(n, 100) * canvas.width - from * across * 0.9, canvas.width)), Math.round(canvas.height - 1 - (fire + up * 24) * scale), 0xffc04a, 1 - up);
  }
}
