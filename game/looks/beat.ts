// Tokio: bullet trains, the rails that light up for them, and `.await`.

import { mix, shade } from "../canvas";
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
  for (let column = Math.max(0, left); column <= Math.min(canvas.width - 1, right); column++) {
    // It comes with its long nose first.
    const part = Math.min(1, (column - left + 1) / nose);
    const roof = Math.round(top + high * 0.75 * (1 - Math.sqrt(part)));
    for (let row = roof; row <= bottom; row++) {
      const down = (row - top) / high;
      const window = down > 0.24 && down < 0.48 && part === 1 && within(column - left, 6) < 4;
      canvas.set(column, row, down > 0.62 && down < 0.78 ? neon : window ? 0x1b2a4a : shade(0xf4f7fc, down > 0.85 ? 0.6 : 1 - 0.12 * down));
    }
  }
  // Its light, and the air behind it.
  for (let n = 0; n < 14; n++) canvas.set(left - n, bottom - Math.round(high * 0.35), 0xfff3b0, 0.8 * (1 - n / 14));
  for (let n = 0; n < 30; n++) for (const row of [top + 1, y, bottom - 1]) canvas.set(right + n, row, 0xffffff, 0.5 * (1 - n / 30));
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
    for (const dir of [-1, 1]) for (const thick of [0, 1]) canvas.set(x + dir * (Math.round(wide * side) - thick), row, thick === 0 ? 0xffffff : 0x9c7bff, 0.95);
  }
  // A clock hangs in it, and it does not run.
  canvas.column(x, y - 3, y, 0xffffff);
  for (const dx of [0, 1, 2]) canvas.set(x + dx, y, 0xffffff, Math.floor(time * 2) % 2 === 0 ? 1 : 0.5);
  if (x > 4 && x + 5 < canvas.columns) canvas.text(x - 3, Math.max(1, Math.floor(top / 2) - 1), ".await", { color: 0xffffff, back: 0x5b3fc0, bold: true });
};
