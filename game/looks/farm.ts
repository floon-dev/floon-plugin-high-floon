// Localhost: barns with open gates, hay, and bales that hop along.

import { shade } from "../canvas";
import { chance, disc, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const RED = 0xb8442f;
const WHITE = 0xf6efe0;

export const drawBarn: DrawBar = (view, bar, x, y) => {
  const { canvas, scale } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const wide = right - left;
  const eaves = Math.round(top + (bottom - top) * 0.45);
  const foot = view.y(view.flight.course.ground(bar.x));
  // It is dark inside, and open at both ends.
  for (let column = left + 1; column < right; column++) canvas.column(column, bottom, foot, 0x2b1712, 0.42);
  for (let column = left - 2; column <= right + 2; column++) {
    const side = Math.abs(column - x) / (wide / 2 + 2);
    const roof = Math.round(top + (eaves - top) * Math.max(0, side < 0.55 ? side * 0.7 : side * 1.35 - 0.36));
    if (roof > eaves) continue;
    canvas.column(column, roof, eaves, 0x6e4334);
    canvas.set(column, roof, 0xa06a52);
  }
  for (let column = left; column <= right; column++) {
    canvas.column(column, eaves, bottom, shade(RED, (column - left) % 3 === 0 ? 0.82 : 1));
    canvas.set(column, eaves, WHITE);
    canvas.set(column, bottom, WHITE);
  }
  for (const column of [left, left + 1, right - 1, right]) canvas.column(column, eaves, foot, column === left || column === right ? WHITE : shade(RED, 0.75));
  // Its address, above the gate.
  const text = " 127.0.0.1 ";
  const row = Math.floor((eaves + bottom) / 4);
  if (wide > text.length + 2 && x - 5 >= 0 && x + 6 < canvas.columns) canvas.text(x - Math.floor(text.length / 2), row, text, { color: 0x5a2015, back: WHITE, bold: true });
  if (scale > 0.8) disc(canvas, x, Math.round((top + eaves) / 2) + 1, 1.4 * scale, WHITE, 0.9, 1);
};

export const drawBale: DrawBar = ({ canvas, scale, time, flight }, bar, x, y) => {
  const size = bar.half * scale * 1.1;
  disc(canvas, x, y, size, 0xb98a2c, 1, 1);
  disc(canvas, x, y, size - 1, 0xe9c35a, 1, 1);
  // It rolls: straw, wound up.
  for (let n = 0; n < 14; n++) {
    const angle = n * 0.75 - time * 5;
    const far = (n / 14) * (size - 1);
    canvas.set(Math.round(x + Math.cos(angle) * far * canvas.shape), Math.round(y + Math.sin(angle) * far), 0xa37424);
  }
  // Its shadow says where it comes down.
  const foot = Math.round(canvas.height - 1 - flight.course.ground(bar.x) * scale);
  for (let dx = -3; dx <= 3; dx++) canvas.set(x + dx, foot, 0x20301c, 0.4);
};

/** Hay all over the ground. */
export function drawHay(view: View): void {
  const { canvas, flight, from, across, y } = view;
  const px = Math.round(from * across);
  if (flight.course.hay.length === 0) return;
  for (let x = 0; x < canvas.width; x++) {
    const metre = (px + x) / across;
    if (!flight.course.isSoft(metre)) continue;
    const top = y(flight.course.ground(metre));
    const high = 1 + Math.floor(chance(px + x, 81) * 2.4);
    for (let row = -high; row < 3; row++) canvas.set(x, top + row, row === -high ? 0xffe59a : chance(px + x, 82 + row) < 0.5 ? 0xe9c35a : 0xc99a3a);
  }
}
