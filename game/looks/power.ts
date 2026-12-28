// LANdon: a town without light, Tower Bridge, chimneys and umbrellas.

import { tone } from "../figures";
import { flashAt } from "../rules/power";
import { chance, disc, within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";
import { shine, shinesOf } from "./shines";

const DARK = 0x05070f;
const STONE = 0xcbb78e;

const BRICK = 0xb05a44;
const BLUE = 0x4a98c4;

export const drawChimney: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { left, right, top } = sidesOf(view, bar, x, y);
  for (let n = 0; n < 7; n++) {
    const up = within(time * 0.5 + n / 7, 1);
    disc(canvas, Math.round(x + up * 22 + Math.sin(n * 2 + time) * 4), Math.round(top - 4 - up * 24), 2.4 + up * 4.8, 0xc3c9d4, 0.55 * (1 - up), 1);
  }
  canvas.figure(() => {
    for (let row = top; row < canvas.height; row++) {
      const rim = row < top + 5;
      const line = Math.floor((row - top - 5) / 4);
      for (let column = left - (rim ? 2 : 0); column <= right + (rim ? 2 : 0); column++) {
        const joint = !rim && ((row - top - 5) % 4 === 3 || within(column + (line % 2) * 4, 8) === 0);
        const side = column < left + 2 ? 0.8 : column > right - 3 ? -1.4 : 0;
        canvas.set(column, row, rim ? tone(0xd9a084, row === top ? 1 : row === top + 4 ? -1.8 : side) : tone(BRICK, joint ? -1.8 : side + (chance(line * 5 + Math.floor((column + (line % 2) * 4) / 8), 62) < 0.25 ? -0.6 : 0)));
      }
    }
  });
};

export const drawUmbrella: DrawBar = (view, bar, x, y) => {
  const { canvas, time } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const wide = (right - left) / 2;
  const high = Math.round((bottom - top) * 0.55);
  const at = x + Math.round(Math.sin(time * 2 + bar.x) * 2.4);
  const cloth = UMBRELLAS[Math.floor(within(bar.x, UMBRELLAS.length))]!;
  canvas.figure(() => {
    for (let row = top - 3; row < top; row++) canvas.set(at, row, 0xe9c87a);
    for (let row = top + high - 2; row <= bottom; row++) for (const dx of [0, 1]) canvas.set(at + dx, row, dx === 0 ? 0xe9c87a : 0xa8824a);
    for (let dx = 0; dx <= 5; dx++) for (const row of [0, 1]) canvas.set(at + dx, bottom + row, 0xc99a4a);
    for (const row of [1, 2, 3]) canvas.set(at + 5, bottom - row, 0xc99a4a);
    const ribs = 5;
    for (let column = -Math.round(wide); column <= wide; column++) {
      const side = column / wide;
      const from = top + Math.round((1 - Math.sqrt(Math.max(0, 1 - side * side))) * high);
      // Its lower edge hangs between the ribs.
      const field = within(((side + 1) / 2) * ribs, 1);
      const to = top + high + 1 - Math.round(Math.sin(field * Math.PI) * 3);
      for (let row = from; row <= to; row++) canvas.set(at + column, row, tone(cloth, field < 0.09 ? -1.8 : Math.floor(((side + 1) / 2) * ribs) % 2 === 1 ? 0.7 : side > 0.4 ? -1.1 : 0));
    }
  });
};
/** Mostly black, as it is there. */
const UMBRELLAS = [0x4a5270, 0x4a5270, 0xb8404a, 0x4a5270] as const;

/** Old stone, block by block, with narrow windows that are lit. */
function stone(canvas: View["canvas"], left: number, right: number, from: number, to: number): void {
  const middle = Math.round((left + right) / 2);
  for (let row = from; row <= to; row++) {
    const along = within(to - row, 18);
    const line = Math.floor((to - row) / 4);
    for (let column = left; column <= right; column++) {
      const window = Math.abs(column - middle) < 3 && along > 4 && along < 14 - Math.abs(column - middle);
      const band = along === 0 || along === 1;
      const joint = within(to - row, 4) === 3 || within(column + (line % 2) * 4, 8) === 0;
      canvas.set(column, row, window ? (column === middle ? 0x6b5a4a : 0xffdf90) : band ? tone(STONE, along === 1 ? 1.2 : -1.4) : tone(STONE, (column < left + 2 ? 0.8 : column > right - 3 ? -1.5 : 0) + (joint ? -0.8 : 0)));
    }
  }
}

/** One of the towers, and the half of the way that moves. */
export const drawBridge: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top } = sidesOf(view, bar, x, y);
  canvas.figure(() => {
    stone(canvas, left, right, top + 4, canvas.height - 1);
    for (let column = left - 2; column <= right + 2; column++) for (let row = top; row < top + 4; row++) canvas.set(column, row, tone(BLUE, row === top ? 1.2 : row === top + 3 ? -1.6 : 0));
    // Two spikes, as a tower of it has.
    for (const side of [left + 1, right - 1]) for (let up = 0; up < 10; up++) for (let dx = -Math.floor((10 - up) / 4); dx <= Math.floor((10 - up) / 4); dx++) canvas.set(side + dx, top - 1 - up, tone(BLUE, dx < 0 ? 0.9 : dx > 0 ? -1.4 : 0));
  });
};

export const drawWalkway: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, bottom } = sidesOf(view, bar, x, y);
  canvas.figure(() => {
    stone(canvas, left, right, 0, bottom - 4);
    for (let column = left - 2; column <= right + 2; column++) for (let row = bottom - 4; row <= bottom; row++) canvas.set(column, row, tone(BLUE, row === bottom - 4 ? 1.2 : row === bottom ? -1.6 : within(column, 6) < 2 ? -1 : 0));
  });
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
    for (const dx of [-6, -5]) for (const dy of [0, 1]) canvas.set(view.x(one.x) + dx, view.y(one.y) + dy, 0xff4a3c);
  }
  if (flash < 0.55) return;
  // Where the light comes from.
  const kind = Math.floor(flight.time / 2.1);
  let at = canvas.width * (0.35 + 0.6 * chance(kind, 96));
  for (let row = 0; row < canvas.height * 0.55; row++) {
    if (row % 3 === 0) at += (chance(row, kind + 97) - 0.5) * 7;
    for (const dx of [0, 1, 2]) canvas.set(Math.round(at) + dx, row, dx < 2 ? 0xffffff : 0xcbd8ff, dark * (flash - 0.3) * (Math.floor(time * 30) % 2 === 0 ? 1 : 0.7));
  }
}
