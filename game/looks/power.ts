// LANdon: a town without light, Tower Bridge, chimneys and umbrellas.

import { shade } from "../canvas";
import { flashAt } from "../rules/power";
import { chance, disc, within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";
import { shine, shinesOf } from "./shines";

const DARK = 0x05070f;
const STONE = 0xb9a98a;

export const drawChimney: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { left, right, top } = sidesOf(view, bar, x, y);
  for (let column = left; column <= right; column++) {
    for (let row = top; row < canvas.height; row++) {
      const brick = (row - top) % 3 === 2 || within(column + (Math.floor((row - top) / 3) % 2) * 2, 4) === 0;
      canvas.set(column, row, shade(0x9a4f3c, row - top < 3 ? 1.35 : brick ? 0.7 : column > x ? 0.85 : 1.05));
    }
  }
  for (let n = 0; n < 7; n++) {
    const up = within(time * 0.5 + n / 7, 1);
    disc(canvas, Math.round(x + up * 11 + Math.sin(n * 2 + time) * 2), Math.round(top - 2 - up * 12), 1.2 + up * 2.4, 0x9aa3ad, 0.5 * (1 - up), 1);
  }
};

export const drawUmbrella: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const wide = (right - left) / 2;
  const high = Math.round((bottom - top) * 0.55);
  const sways = Math.round(Math.sin(time * 2 + bar.x) * 1.2);
  for (let column = left; column <= right; column++) {
    const side = (column - x) / wide;
    const from = top + Math.round((1 - Math.sqrt(Math.max(0, 1 - side * side))) * high);
    const ribs = within(column - left, Math.max(3, Math.round(wide / 2.5)));
    for (let row = from; row <= top + high - (ribs === 1 ? 1 : 0); row++) canvas.set(column + sways, row, shade(0x2a2f45, ribs === 0 ? 1.7 : column < x ? 1.35 : 1));
  }
  canvas.set(x + sways, top - 1, 0xc9b06a);
  canvas.column(x + sways, top + high, bottom, 0xc9b06a);
  canvas.set(x + sways + 1, bottom, 0xc9b06a);
};

/** One of the towers, and the half of the way that moves. */
export const drawBridge: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top } = sidesOf(view, bar, x, y);
  for (let column = left; column <= right; column++) {
    for (let row = top; row < canvas.height; row++) canvas.set(column, row, shade(STONE, column === left || column === right ? 0.7 : (row - top) % 7 === 5 ? 0.8 : within(row - top, 7) < 3 && column === x ? 0.45 : 1));
    canvas.set(column, top, 0x4a90b8);
    canvas.set(column, top + 1, 0x4a90b8);
  }
  // Two spikes, as a tower of it has.
  for (const side of [left, right]) for (let up = 1; up <= 3; up++) canvas.set(side, top - up + 1, 0x4a90b8);
};

export const drawWalkway: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  for (let row = 0; row <= bottom; row++) {
    for (let column = left; column <= right; column++) canvas.set(column, row, row > bottom - 2 ? 0x4a90b8 : row >= top ? shade(STONE, within(column - left, 3) === 1 && within(row, 4) < 2 ? 0.5 : 0.95) : within(column + row, 4) < 1 || column === left || column === right ? 0x3f78a0 : shade(STONE, 0.75));
  }
};

export function drawBlackout(view: View): void {
  const { canvas, flight, time } = view;
  const { dark } = flight.special;
  if (dark < 0.02) return;
  const flash = flashAt(flight.time);
  const shines = shinesOf(canvas);
  shines.fill(1 - dark * 0.95 * (1 - flash));
  shine(view, { x: flight.x, y: flight.middle, far: 13, strong: 0.9 }, 1.2);
  for (const flare of flight.flares) shine(view, { ...flare, far: 9, strong: 0.7 });
  for (const one of flight.course.hazards) if (one.kind === "shot" && !one.done) shine(view, { x: one.x, y: one.y, far: 7, strong: 1.1 });
  canvas.lit(shines, DARK);
  for (const one of flight.course.hazards) {
    if (one.kind !== "bug" || one.done || one.thrown) continue;
    for (const dx of [-3, -1]) canvas.set(view.x(one.x) + dx, view.y(one.y) - 1, 0xff4a3c);
  }
  if (flash < 0.55) return;
  // Where the light comes from.
  const kind = Math.floor(flight.time / 2.1);
  let at = canvas.width * (0.35 + 0.6 * chance(kind, 96));
  for (let row = 0; row < canvas.height * 0.55; row++) {
    if (row % 3 === 0) at += (chance(row, kind + 97) - 0.5) * 7;
    for (const dx of [0, 1]) canvas.set(Math.round(at) + dx, row, dx === 0 ? 0xffffff : 0xcbd8ff, dark * (flash - 0.3) * (Math.floor(time * 30) % 2 === 0 ? 1 : 0.7));
  }
}
