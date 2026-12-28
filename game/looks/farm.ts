// Localhost: barns with open gates, hay, and bales that hop along.

import { tone } from "../figures";
import { chance, within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const RED = 0xb8442f;
const WHITE = 0xf6efe0;

export const drawBarn: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const wide = right - left;
  const eaves = Math.round(top + (bottom - top) * 0.45);
  const foot = view.y(view.flight.course.ground(bar.x));
  // It is dark inside, with light between the boards, and open at both ends.
  for (let column = left + 2; column < right - 1; column++) canvas.column(column, bottom, foot, within(column - left, 9) === 4 ? 0x6b4a3c : 0x2b1712, 0.46);
  canvas.figure(() => {
    for (const side of [left, right - 3]) for (let row = eaves; row <= foot; row++) for (let dx = 0; dx < 4; dx++) canvas.set(side + dx, row, dx === 0 ? 0xfffaf0 : dx === 3 ? 0xc9b8b4 : WHITE);
    for (let row = eaves; row <= bottom; row++) {
      for (let column = left; column <= right; column++) {
        const [dx, dy] = [column - left, row - eaves];
        const frame = dy < 3 || row > bottom - 3 || dx < 3 || dx > wide - 3;
        const seam = within(dx, 5) === 4;
        canvas.set(column, row, frame ? (dy === 2 || row === bottom ? 0xc9b8b4 : WHITE) : dy < 5 ? tone(RED, -1.6) : tone(RED, seam ? -1.2 : within(dx, 10) < 5 ? 0.3 : 0));
      }
    }
    // The roof: shingles, row over row, lit at the left.
    for (let column = left - 4; column <= right + 4; column++) {
      const side = Math.abs(column - x) / (wide / 2 + 4);
      const roof = Math.round(top + (eaves - top) * Math.max(0, side < 0.55 ? side * 0.7 : side * 1.35 - 0.36));
      for (let row = roof; row <= eaves; row++) {
        const line = Math.floor((row - top) / 3);
        const edge = row < roof + 2 || row === eaves;
        canvas.set(column, row, edge ? (row === eaves ? 0x4a2c2c : 0xb98068) : tone(0x7d4c3c, (within(column + line * 3, 6) === 0 || (row - top) % 3 === 2 ? -1.3 : 0) + (column < x ? 0.2 : -0.6)));
      }
    }
    // A window for the hay.
    const [cx, cy] = [x, Math.round((top + eaves) / 2) + 1];
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (dx * dx + dy * dy < 20) canvas.set(cx + dx, cy + dy, dx * dx + dy * dy > 11 ? WHITE : dx === 0 || dy === 0 ? WHITE : dy > 0 ? 0xe9c35a : 0x3a2226);
  });
  // Its address, above the gate.
  const text = " 127.0.0.1 ";
  if (wide > text.length + 2 && x - 5 >= 0 && x + 6 < canvas.columns) canvas.text(x - Math.floor(text.length / 2), Math.floor((eaves + bottom) / 4), text, { color: 0x5a2015, back: WHITE, bold: true });
};

export const drawBale: DrawBar = ({ canvas, scale, time, flight }, bar, x, y) => {
  const size = bar.half * scale * 1.1;
  // Its shadow says where it comes down.
  const foot = Math.round(canvas.height - 1 - flight.course.ground(bar.x) * scale);
  for (let dx = -8; dx <= 8; dx++) for (const row of [0, 1]) canvas.set(x + dx, foot + row, 0x20301c, 0.4);
  canvas.figure(() => {
    // It rolls: straw, wound up, and lit from above all the same.
    for (let dy = -Math.ceil(size); dy <= size; dy++) for (let dx = -Math.ceil(size); dx <= size; dx++) {
      const far = Math.sqrt(dx * dx + dy * dy);
      if (far > size) continue;
      const wound = within(far * 0.36 - Math.atan2(dy, dx) / (Math.PI * 2) - time * 0.8, 1) < 0.34;
      const lit = (-dx * 0.5 - dy * 0.86) / size;
      canvas.set(x + dx, y + dy, wound ? 0xb07a2c : tone(0xe9c35a, lit > 0.45 ? 1.1 : lit < -0.45 ? -1.2 : 0));
    }
  }, { line: 0x5a2f1c });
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
