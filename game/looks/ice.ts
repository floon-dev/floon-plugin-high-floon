// Frozen Backlog: icicles, snowmen, and the fires that melt the ice.

import type { Fire, Hazard } from "../course";
import { WARM } from "../rules/ice";
import { art, moonlit, once, place, type Art } from "../art";
import { tone } from "../figures";
import { within, type View } from "../view";

export function drawIcicle(view: View, one: Hazard & { kind: "icicle" }, x: number, y: number): void {
  const { canvas, scale, flight, time } = view;
  const loose = one.falls === 0 && (one.x - flight.x) / flight.speed < one.sooner + 0.7;
  const at = x + (loose ? Math.round(Math.sin(time * 55)) : 0);
  const long = Math.max(5, Math.round(6 * scale));
  for (let row = 0; row < long; row++) {
    const wide = (1 - row / long) ** 0.8 * 3.4 * (scale > 1.4 ? 1 : 0.7);
    for (let dx = -Math.round(wide); dx <= wide; dx++) canvas.set(at + dx, y - (long >> 1) + row, dx < -wide * 0.3 ? 0xffffff : dx < wide * 0.35 ? 0xcdeefc : 0x7fc2e8);
  }
  if (loose && Math.floor(time * 12) % 2 === 0) for (const dx of [0, 1]) for (const dy of [0, 1]) canvas.set(at + dx, y + (long >> 1) + 3 + dy, 0xff6b5b);
}

/** Larger than those at home, and in a bad mood. */
const SNOWMAN = (): Art => once("snowman", () => art(25, 25, (pen) => {
  pen.oval(12.5, 19, 7.4, 6.2, 0xf6faff).oval(12.5, 9.4, 4.8, 4.6, 0xf6faff);
  pen.line(5, 16, 1, 11, 0x7a4b2a, 1).line(1, 11, 0, 9, 0x7a4b2a).line(1, 11, 3, 9, 0x7a4b2a).line(19, 16, 23, 11, 0x7a4b2a).line(23, 11, 24, 9, 0x7a4b2a).line(23, 11, 21, 9, 0x7a4b2a);
  pen.box(9, 0, 7, 5, 0x3f3a50).box(6, 5, 13, 2, 0x3f3a50).box(9, 3, 7, 1, 0xe0443f, true).box(8, 13, 9, 2, 0xe0443f, true).box(14, 14, 2, 5, 0xc23340, true);
  pen.line(8, 8, 10, 9, 0x15121f).line(15, 8, 13, 9, 0x15121f).box(9, 9, 2, 2, 0x15121f, true).box(13, 9, 2, 2, 0x15121f, true).line(6, 11, 11, 11, 0xff8a2e).line(8, 10, 11, 10, 0xffb05a).box(12, 17, 2, 1, 0x15121f, true).box(12, 21, 2, 1, 0x15121f, true);
}));

/** With its foot at a pixel. */
export function drawSnowman({ canvas, light }: View, x: number, foot: number): void {
  place(canvas, SNOWMAN(), x - 12, foot - 24, moonlit(light.night));
}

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
      const waves = Math.sin((row + time * 44) * 0.22 + Math.sin(dx * 0.3) * 2);
      const part = (0.12 + (waves > 0.4 ? 0.34 : 0)) * side * (used ? 0.35 : 1);
      canvas.set(at.x + dx, row, waves > 0.4 ? 0xffc46b : 0xff8a3c, part);
    }
    if (!used && within(dx + Math.floor(time * 16), 8) < 4) for (const row of [0, 1]) canvas.set(at.x + dx, top + row, 0xffe0a0, 0.85);
  }
  const flames = Math.max(6, Math.round(5 * scale));
  canvas.figure(() => {
    for (let dx = -5; dx <= 5; dx++) {
      const tall = Math.round(flames * (1 - (Math.abs(dx) / 6) ** 1.4) * (0.72 + 0.28 * Math.sin(time * 13 + dx * 1.3)));
      const inner = 1 - Math.abs(dx) / 6;
      for (let row = 0; row < tall; row++) canvas.set(at.x + dx, at.y - 3 - row, row < tall * 0.45 * inner ? 0xfffbe0 : row < tall * 0.85 * inner ? 0xffd24a : row < tall * 0.86 ? 0xff932e : 0xf2553a);
    }
    for (let dx = -8; dx <= 8; dx++) for (let row = 0; row < 3; row++) if (Math.abs(dx) < 8 || row === 1) canvas.set(at.x + dx, at.y - 2 + row, tone(within(dx, 5) === 0 ? 0xd8a868 : 0x8a5a38, row === 0 ? 0.8 : row === 2 ? -1.4 : 0));
  }, { line: 0x4a1c24 });
}

/** A ball of snow. */
export function drawSnowball({ canvas, scale }: View, x: number, y: number): void {
  const size = 2.1 * scale;
  for (let dy = -Math.ceil(size); dy <= size; dy++) for (let dx = -Math.ceil(size); dx <= size; dx++) {
    if (dx * dx + dy * dy > size * size) continue;
    canvas.set(x + dx, y + dy, dx + dy * 1.4 > size * 0.7 ? 0x9fc4e4 : dx + dy > 0 ? 0xdcecfa : 0xffffff);
  }
}
