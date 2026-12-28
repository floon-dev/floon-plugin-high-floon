// Tokio: bullet trains, the rails that light up for them, and `.await`.

import { mix, shade, type Color } from "../canvas";
import { tone } from "../figures";
import { RAILS } from "../rules/beat";
import { within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";

const NEON = [0xff4fa0, 0x4fe0ff, 0xffd24a] as const;

export const drawTrain: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const high = bottom - top;
  const nose = Math.round(high * 1.5);
  const neon = NEON[RAILS.indexOf(bar.y as (typeof RAILS)[number])] ?? NEON[0];
  canvas.figure(() => {
    for (let column = Math.max(0, left); column <= Math.min(canvas.width - 1, right); column++) {
      // It comes with its long nose first.
      const dx = column - left;
      const part = Math.min(1, (dx + 1) / nose);
      const roof = Math.round(top + high * 0.75 * (1 - Math.sqrt(part)));
      const door = part === 1 && within(dx - nose, 62) < 9;
      for (let row = roof; row <= bottom; row++) {
        const down = (row - top) / high;
        const pane = within(dx - nose - 11, 10);
        const window = down > 0.24 && down < 0.48 && part === 1 && (door ? within(dx - nose, 62) > 1 && within(dx - nose, 62) < 7 : pane < 7);
        const front = part < 1 && part > 0.42 && down < 0.42 && row > roof + 2;
        let color: Color = tone(0xf4f7fc, row < roof + 2 ? 0 : down > 0.8 ? -2.2 : down > 0.5 ? -0.7 : 0);
        if (down > 0.62 && down < 0.76) color = neon;
        if (down > 0.93) color = 0x4a4e66;
        if (door && within(dx - nose, 62) % 8 === 0) color = 0xaab4c8;
        if (window || front) color = front ? (row < roof + 4 ? 0x7fb4e0 : 0x24365c) : down < 0.3 ? 0x5f86b8 : 0x24365c;
        canvas.set(column, row, color);
      }
    }
  });
  // Its light, and the air behind it.
  for (let n = 0; n < 26; n++) for (let up = -Math.floor(n / 7); up <= Math.floor(n / 7); up++) canvas.set(left - n, bottom - Math.round(high * 0.32) + up, 0xfff3b0, 0.75 * (1 - n / 26));
  for (let n = 0; n < 50; n++) for (const row of [top + 1, y, bottom - 1]) canvas.set(right + n, row, 0xffffff, 0.5 * (1 - n / 50));
};

/** The rails all across, as long as a train comes on them. */
export function drawRails(view: View): void {
  const { canvas, flight, time } = view;
  const { still } = flight.special;
  for (const one of flight.course.hazards) {
    if (one.kind !== "bar" || one.is !== "train" || one.done || one.x + one.half < flight.x - 20) continue;
    const row = view.y(one.y - one.tall / 2) + 1;
    const neon = NEON[RAILS.indexOf(one.y as (typeof RAILS)[number])] ?? NEON[0];
    const lit = still > 0 ? 0.5 : Math.floor(time * 9) % 2 === 0 ? 1 : 0.45;
    for (let x = 0; x < canvas.width; x++) {
      canvas.set(x, row, neon, lit);
      if (within(x + Math.round(view.from * view.across), 6) < 2) canvas.set(x, row + 1, shade(neon, 0.6), lit);
    }
    // From where it comes.
    const middle = view.y(one.y);
    if (view.x(one.x - one.half) < canvas.width - 4) continue;
    for (let n = 0; n < 3; n++) for (let up = -4; up <= 4; up++) for (const dx of [0, 1]) canvas.set(canvas.width - 24 + n * 7 + Math.abs(up) + dx, middle + up, mix(neon, 0xffffff, 0.35), within(Math.floor(time * 10) + n, 3) === 0 ? 1 : 0.35);
  }
  if (still > 0) canvas.each((color) => mix(color, 0x7fd8ff, 0.16 * Math.min(1, still * 2)));
}

export const drawAwait: DrawBar = (view, bar, x, y) => {
  if (bar.passed) return;
  const { canvas, time } = view;
  const { top, bottom } = sidesOf(view, bar, x, y);
  const wide = Math.max(3, Math.round(3.4 * view.across));
  for (let row = top; row <= bottom; row++) {
    const side = Math.sqrt(Math.max(0, 1 - ((row - y) / ((bottom - top) / 2 + 0.5)) ** 2));
    for (const dir of [-1, 1]) for (const thick of [0, 1, 2]) canvas.set(x + dir * (Math.round(wide * side) - thick), row, thick === 0 ? 0xffffff : 0x9c7bff);
  }
  // A clock hangs in it, and it does not run.
  canvas.figure(() => {
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) if (dx * dx + dy * dy < 28) canvas.set(x + dx, y + dy, dx * dx + dy * dy > 17 ? 0x9c7bff : 0xfffdf6);
    for (const row of [-3, -2, -1, 0]) canvas.set(x, y + row, 0x35204a);
    if (Math.floor(time * 2) % 2 === 0) for (const dx of [1, 2]) canvas.set(x + dx, y, 0x35204a);
  });
  if (x > 4 && x + 5 < canvas.columns) canvas.text(x - 3, Math.max(1, Math.floor(top / 2) - 1), ".await", { color: 0xffffff, back: 0x5b3fc0, bold: true });
};
