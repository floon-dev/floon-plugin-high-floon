// San Francache: fog, what stands in it, and the lamps on that.

import { mix, shade } from "../canvas";
import { HOLE } from "../rules/fog";
import { SKY } from "../space";
import { disc, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";
import { shine, shinesOf } from "./shines";

const ORANGE = 0xd1492e;

export const drawPylon: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top } = sidesOf(view, bar, x, y);
  // Two legs with beams between them, as at the bridge.
  for (let row = top; row < canvas.height; row++) {
    const beam = (row - top) % 9 < 2;
    for (let column = left - 1; column <= right + 1; column++) {
      const leg = column <= left || column >= right;
      if (leg || beam) canvas.set(column, row, shade(ORANGE, column <= left ? 1.15 : beam && !leg ? 0.8 : 0.9));
    }
  }
  for (const side of [-1, 1]) for (let n = 0; n < 22; n++) canvas.set(x + side * (2 + n * 2), top + Math.round((n * n) / 26), ORANGE, 0.7 - n * 0.03);
};

const CAR = ["..rrrrrrrrr..", ".rrrrrrrrrrr.", "yyyyyyyyyyyyy", "bwwbwwbwwbwwb", "bwwbwwbwwbwwb", "bbbbbbbbbbbbb", "byybyybyybyyb", "bbbbbbbbbbbbb"];
const CLOTH: { readonly [sign: string]: number } = { r: 0xa33527, y: 0xe9c25a, b: 0x7a2e22, w: 0xffeec2 };

export const drawCablecar: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const cable = view.y(SKY - 1);
  for (let dx = -40; dx <= 40; dx++) canvas.set(x + dx, cable + Math.round((40 - Math.abs(dx)) / 14), 0x3b4250, 0.7);
  canvas.column(x, cable + 2, top, 0x3b4250);
  // As large as what one flies into.
  for (let row = top; row <= bottom; row++) {
    const line = CAR[Math.min(CAR.length - 1, Math.floor(((row - top) / (bottom - top + 1)) * CAR.length))]!;
    for (let column = left; column <= right; column++) {
      const color = CLOTH[line[Math.min(line.length - 1, Math.floor(((column - left) / (right - left + 1)) * line.length))]!];
      if (color !== undefined) canvas.set(column, row, color);
    }
  }
};

export function drawFog(view: View): void {
  const { canvas, flight, light, time, across, from } = view;
  const { fog, holes } = flight.special;
  if (fog < 0.02) return;
  const { width, height } = canvas;
  const shines = shinesOf(canvas);
  for (let row = 0, at = 0; row < height; row++) {
    // Thinner above; and it drifts.
    const thick = fog * (0.86 + 0.13 * Math.min(1, (row / height) * 1.6));
    for (let x = 0; x < width; x++, at++) {
      const metre = from + x / across;
      shines[at] = 1 - thick + 0.05 * fog * Math.sin(metre / 9 + row / 7 + time * 0.8) * Math.sin(metre / 23 - row / 11);
    }
  }
  shine(view, { x: flight.x, y: flight.middle, far: 15, strong: 1.1 }, 1.5);
  for (const { x, y, left } of holes) shine(view, { x, y, far: HOLE.wide, strong: 1.5 * Math.min(1, left / 0.9) });
  canvas.lit(shines, mix(0xc9d3da, light.low, 0.35));
  for (const one of flight.course.hazards) {
    if (one.kind !== "bar" || one.done) continue;
    const top = view.y(one.y + one.tall / 2) - 1;
    const lamps = one.is === "pylon" ? [[0, top]] : one.is === "cablecar" ? [[-one.half * across, view.y(one.y)], [one.half * across, view.y(one.y)]] : [];
    const lit = Math.sin(time * 5 + one.x) > -0.2;
    for (const [dx, y] of lamps) {
      const x = view.x(one.x) + Math.round(dx!);
      if (x < -9 || x > width + 9) continue;
      disc(canvas, x, y!, 1.3, one.is === "pylon" ? 0xff3b2e : 0xffd24a, lit ? 1 : 0.4, lit ? 5 : 2);
    }
  }
}
