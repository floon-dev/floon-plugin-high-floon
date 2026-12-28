// San Francache: fog, what stands in it, and the lamps on that.

import { mix } from "../canvas";
import { tone } from "../figures";
import { HOLE } from "../rules/fog";
import { SKY } from "../space";
import { disc, within, type View } from "../view";
import { sidesOf, type DrawBar } from "./bars";
import { shine, shinesOf } from "./shines";

const ORANGE = 0xd1492e;

export const drawPylon: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top } = sidesOf(view, bar, x, y);
  const foot = canvas.height - 1;
  for (const side of [-1, 1]) for (let n = 0; n < 44; n++) for (const thick of [0, 1]) canvas.set(x + side * (4 + n * 2) , top + 3 + thick + Math.round((n * n) / 52), ORANGE, 0.75 - n * 0.016);
  // Two legs with beams and crosses between them, as at the bridge.
  canvas.figure(() => {
    const thick = Math.max(3, Math.round((right - left) / 5));
    const [a, b] = [left - 1, right + 1 - thick];
    for (let row = top; row <= foot; row++) {
      const along = within(row - top, 26);
      const beam = along < 4;
      for (let column = a + thick; column < b; column++) {
        const part = (along - 4) / 22;
        const at = (column - a - thick) / (b - a - thick);
        if (beam) canvas.set(column, row, tone(ORANGE, along === 0 ? 0.9 : along === 3 ? -1.6 : -0.4));
        else if (Math.abs(at - part) < 0.12 || Math.abs(1 - at - part) < 0.12) canvas.set(column, row, tone(ORANGE, -1.2));
      }
      for (const leg of [a, b]) for (let dx = 0; dx < thick; dx++) canvas.set(leg + dx, row, tone(ORANGE, dx === 0 ? 1.1 : dx === thick - 1 ? -1.5 : row % 6 === 0 ? -0.6 : 0));
    }
    for (const leg of [a, b]) for (let dx = -1; dx <= thick; dx++) for (const row of [top - 2, top - 1]) canvas.set(leg + dx, row, tone(ORANGE, row === top - 2 ? 1 : -0.6));
  });
};

export const drawCablecar: DrawBar = (view, bar, x, y) => {
  const { canvas } = view;
  const { left, right, top, bottom } = sidesOf(view, bar, x, y);
  const cable = view.y(SKY - 1);
  for (let dx = -60; dx <= 60; dx++) canvas.set(x + dx, cable + Math.round((60 - Math.abs(dx)) / 20), 0x3b4250, 0.8);
  for (const dx of [0, 1]) canvas.column(x + dx, cable + 3, top, 0x3b4250);
  // As large as what one flies into.
  const [wide, tall] = [right - left + 1, bottom - top + 1];
  canvas.figure(() => {
    for (let row = 0; row < tall; row++) {
      const down = row / tall;
      const inset = down < 0.1 ? 4 : down < 0.2 ? 2 : 0;
      for (let column = inset; column < wide - inset; column++) {
        const pane = within(column - 3, 8);
        const window = down > 0.32 && down < 0.62 && pane < 5 && column > 2 && column < wide - 3;
        const step = column < 2 ? 0.9 : column > wide - 3 ? -1.5 : 0;
        const color = down < 0.2 ? 0xa33527 : down < 0.28 ? 0xf0ca6a : window ? (pane + row - Math.floor(tall * 0.32) < 4 ? 0xfffbe6 : 0xffe3a0) : down < 0.66 ? 0x8a3a2c : down < 0.72 ? 0xf0ca6a : down > 0.9 ? 0x4a2a2c : 0xb0402f;
        canvas.set(left + column, top + row, window ? color : tone(color, step));
      }
    }
  });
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
