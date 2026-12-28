// Frozen Backlog: icicles, snowmen, and the fires that melt the ice.

import type { Fire, Hazard } from "../course";
import { WARM } from "../rules/ice";
import { disc, within, type View } from "../view";

export function drawIcicle(view: View, one: Hazard & { kind: "icicle" }, x: number, y: number): void {
  const { canvas, scale, flight, time } = view;
  const loose = one.falls === 0 && (one.x - flight.x) / flight.speed < one.sooner + 0.7;
  const at = x + (loose ? Math.round(Math.sin(time * 55)) : 0);
  const long = Math.max(5, Math.round(6 * scale));
  for (let row = 0; row < long; row++) {
    const wide = Math.round((1 - row / long) * 2);
    for (let dx = -wide; dx <= wide; dx++) canvas.set(at + dx, y - (long >> 1) + row, dx < 0 ? 0xffffff : dx === 0 ? 0xd8f3ff : 0x8fd0f0);
  }
  if (loose && Math.floor(time * 12) % 2 === 0) canvas.set(at, y + (long >> 1) + 2, 0xff6b5b);
}

export const SNOWMAN = ["..kkk..", "..kkk..", ".kkkkk.", "..www..", ".wkwoo.", "..www..", "b.rrr.b", ".bwwwb.", ".wwkww.", "wwwwwww", "wwwkwww", ".wwwww."];

export function drawFire(view: View, { x, y, high, used }: Fire): void {
  const { canvas, across, scale, time } = view;
  const at = { x: view.x(x), y: view.y(y) };
  const wide = Math.round(WARM * across);
  if (at.x + wide < 0 || at.x - wide > canvas.width) return;
  const top = view.y(high);
  // Warm air: it shimmers up to where it still helps.
  for (let dx = -wide; dx <= wide; dx++) {
    const side = 1 - Math.abs(dx) / (wide + 1);
    for (let row = Math.max(0, top); row < at.y; row++) {
      const waves = Math.sin((row + time * 22) * 0.45 + Math.sin(dx * 0.6) * 2);
      const part = (0.12 + (waves > 0.4 ? 0.34 : 0)) * side * (used ? 0.35 : 1);
      canvas.set(at.x + dx, row, waves > 0.4 ? 0xffc46b : 0xff8a3c, part);
    }
    if (!used && within(dx + Math.floor(time * 8), 4) < 2) canvas.set(at.x + dx, top, 0xffe0a0, 0.85);
  }
  const flames = Math.max(3, Math.round(5 * scale));
  for (let dx = -3; dx <= 3; dx++) {
    const tall = Math.round(flames * (1 - Math.abs(dx) / 4) * (0.7 + 0.3 * Math.sin(time * 13 + dx * 2.1)));
    for (let row = 0; row < tall; row++) canvas.set(at.x + dx, at.y - 1 - row, row < tall * 0.35 ? 0xfff3b0 : row < tall * 0.7 ? 0xffb03c : 0xff6a2a);
  }
  for (let dx = -4; dx <= 4; dx++) canvas.set(at.x + dx, at.y, dx % 2 === 0 ? 0x6b4226 : 0x8a5a34);
}

/** A ball of snow. */
export function drawSnowball({ canvas, scale }: View, x: number, y: number): void {
  disc(canvas, x, y, 2.1 * scale, 0x4f8fbd, 1, 1);
  disc(canvas, x, y, 1.5 * scale, 0xffffff, 1, 1);
}
