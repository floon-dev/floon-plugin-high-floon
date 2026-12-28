// Null Island: turned gravity, portals, and where the world is missing.

import { mix, shade, type Color } from "../canvas";
import type { Portal } from "../course";
import { THICK } from "../hits";
import { PORTAL } from "../rules/flips";
import { HANGS } from "../space";
import { chance, within, type View } from "../view";

/** What hangs above where gravity is turned: the sea, and what floats down there. */
export function drawTurned(view: View): void {
  const { canvas, flight, across, from, time, y } = view;
  const { flips } = flight.course;
  const px = Math.round(from * across);
  for (const flip of flips) {
    const [first, last] = [view.x(flip.from), view.x(flip.to)];
    if (last < 0 || first > canvas.width) continue;
    const surface = y(HANGS);
    for (let x = Math.max(0, first); x < Math.min(canvas.width, last); x++) {
      const spot = px + x;
      canvas.column(x, surface, canvas.height, 0x8a4fff, 0.1);
      for (let row = 0; row <= surface; row++) canvas.set(x, row, shade(0x1a9fc0, 0.7 + 0.3 * (row / (surface + 1))));
      const wave = chance(Math.floor(spot / 3) + Math.floor(time * 2.4) * 7, 14);
      canvas.set(x, surface, wave < 0.5 ? 0xd8fffa : 0x6fdcec);
      // All that is loose falls up.
      const loose = chance(spot, 51);
      if (loose < 0.16) {
        const high = canvas.height * within(chance(spot, 52) - time * (0.18 + loose), 1);
        for (let n = 0; n < 3; n++) canvas.set(x, Math.round(high) + n, 0xe6d4ff, 0.75 - n * 0.22);
      }
    }
    drawGate(view, first, true);
    drawGate(view, last, false);
  }
}

/** Light from the ground to the top, with arrows for where one falls from here on. */
function drawGate({ canvas, time }: View, x: number, turns: boolean): void {
  if (x < -4 || x > canvas.width + 4) return;
  const color = turns ? 0xc06bff : 0x6bffc0;
  for (let row = 0; row < canvas.height; row++) {
    const step = within(row + (turns ? 1 : -1) * Math.floor(time * 26), 9);
    canvas.set(x, row, color, 0.85);
    for (const side of [-1, 1]) {
      canvas.set(x + side, row, color, 0.4);
      canvas.set(x + side * 2, row, 0xffffff, step === (turns ? 2 : 6) ? 0.9 : 0.12);
      if (step === (turns ? 3 : 5)) canvas.set(x + side * 3, row, 0xffffff, 0.9);
    }
    if (step === (turns ? 1 : 7)) canvas.set(x, row, 0xffffff);
  }
}

/** Where the world is missing, a well known pattern is seen. */
export function drawVoid({ canvas, across, scale, time }: View, x: number): void {
  const wide = Math.round(THICK.void * across);
  const size = Math.max(3, Math.round(3.2 * scale));
  const slips = Math.floor(time * 9);
  for (let row = 0; row < canvas.height; row++) {
    const slip = chance(Math.floor(row / 3), slips) < 0.12 ? Math.round((chance(row, slips) - 0.5) * 8) : 0;
    for (let dx = -wide; dx <= wide; dx++) canvas.set(x + dx + slip, row, (Math.floor((dx + wide) / size) + Math.floor(row / size)) % 2 === 0 ? 0xf000e0 : 0x0c000c);
  }
}

export function drawPortal(view: View, { x, y, to, used }: Portal): void {
  drawHole(view, x, y, 0x3fa8ff, used ? 0.3 : 1, true);
  drawHole(view, to.x, to.y, 0xff9a2e, used ? 0.6 : 1, false);
}

function drawHole({ canvas, x: across, y: up, scale, time }: View, x: number, y: number, color: Color, part: number, draws: boolean): void {
  const at = { x: across(x), y: up(y) };
  if (at.x < -14 || at.x > canvas.width + 14) return;
  const tall = (PORTAL + 0.6) * scale;
  const wide = tall * 0.42 * canvas.shape;
  canvas.figure(() => {
  for (let dy = -Math.ceil(tall); dy <= tall; dy++) {
    for (let dx = -Math.ceil(wide); dx <= wide; dx++) {
      const far = Math.sqrt((dx / wide) ** 2 + (dy / tall) ** 2);
      if (far > 1) continue;
      const turns = Math.sin(Math.atan2(dy / tall, dx / wide) * 3 + far * 9 - time * (draws ? 9 : -9));
      canvas.set(at.x + dx, at.y + dy, far > 0.78 ? mix(color, 0xffffff, 0.35 + 0.35 * turns) : mix(0x0a0a1e, color, 0.25 + 0.3 * turns * far));
    }
  }
  }, { part });
}
